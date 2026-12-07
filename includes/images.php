<?php
/**
 * Where the rendered Kaliedo images are stored, and how they are found.
 *
 * The images are drawn in the browser: the block editor draws them when a post is
 * saved (packages/kaliedo-blocks/src/kaliedo/render) and sends them to the REST API
 * (rest.php). The server only stores and serves them, so it needs no image library.
 *
 * @package wp-kaliedo
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Identifies the drawing code in the block editor. Files drawn by an older version are
 * never reused, so bump this whenever a change to the drawing code changes the picture.
 * New images then come from saving a post, or from the settings page.
 */
const WP_KALIEDO_RENDER_VERSION = 1;

/**
 * Widths of the files in the srcset. Keep in step with IMAGE_WIDTHS in render/draw.ts.
 *
 * @return int[] Widths in pixels, ascending.
 */
function wp_kaliedo_image_widths() {
	return array( 480, 960, 1440 );
}

/**
 * Gets the height of a drawn image. Radial images are square, the others 16:9.
 * Keep in step with getImageHeight() in render/draw.ts.
 *
 * @param array $attrs Block attributes.
 * @param int   $width Width in pixels.
 * @return int Height in pixels.
 */
function wp_kaliedo_image_height( $attrs, $width ) {
	return 'radial' === $attrs['pattern'] ? $width : (int) round( $width * 9 / 16 );
}

/**
 * Lists the block attributes that change the picture. A test checks every attribute
 * in block.json against this list, so a new one cannot be forgotten.
 *
 * @return string[] Attribute names.
 */
function wp_kaliedo_picture_attr_names() {
	return array( 'backdrop', 'mediaId', 'pattern', 'mirrored', 'ripple', 'focalPoint', 'diamondSize', 'tint1', 'tint2', 'tint3', 'tint4' );
}

/**
 * Picks the block attributes that change the picture, in a fixed order, so the same
 * picture always gives the same hash whoever sends the attributes.
 *
 * @param array $attrs Block attributes.
 * @return array The attributes that are used to draw.
 */
function wp_kaliedo_picture_attrs( $attrs ) {
	$picture = array();

	foreach ( wp_kaliedo_picture_attr_names() as $name ) {
		if ( isset( $attrs[ $name ] ) ) {
			$picture[ $name ] = $attrs[ $name ];
		}
	}

	if ( isset( $picture['focalPoint'] ) ) {
		$picture['focalPoint'] = array(
			'x' => (float) $picture['focalPoint']['x'],
			'y' => (float) $picture['focalPoint']['y'],
		);
	}

	return $picture;
}

/**
 * Gets the attributes of a parsed Kaliedo block, with the defaults of block.json filled in.
 *
 * @param array $block Parsed block.
 * @return array|null Attributes, or null if the block type is not registered.
 */
function wp_kaliedo_get_block_attrs( $block ) {
	$block_type = WP_Block_Type_Registry::get_instance()->get_registered( 'wp-kaliedo/kaliedo' );

	return $block_type ? $block_type->prepare_attributes_for_render( $block['attrs'] ) : null;
}

/**
 * Gets the folder that holds the files drawn from an image of the media library, or
 * from the built-in patterns.
 *
 * @param int|string $name Attachment ID, or "patterns".
 * @return string Path of the folder.
 */
function wp_kaliedo_get_directory( $name ) {
	$upload = wp_upload_dir();

	return $upload['basedir'] . '/wp-kaliedo/' . $name;
}

/**
 * Works out where the files of a block are. Each image of the media library has its
 * own folder, so the files go with it when the image is deleted. Blocks with a
 * built-in pattern share the "patterns" folder, and identical ones share files.
 *
 * Everything that changes the picture is in the hash, so old files are never reused.
 *
 * @param array  $attrs     Block attributes, with defaults filled in.
 * @param string $extension File type: "webp", or "jpg" for browsers that cannot make WebP.
 * @return array|null The hash, and the paths and URLs by width. Null if the block uses an image that is not in the media library.
 */
function wp_kaliedo_get_target( $attrs, $extension ) {
	$picture = wp_kaliedo_picture_attrs( $attrs );

	if ( 'image' === $attrs['backdrop'] ) {
		$file = empty( $attrs['mediaId'] ) ? false : get_attached_file( $attrs['mediaId'] );

		if ( ! $file || ! is_readable( $file ) ) {
			return null;
		}

		$folder = (int) $attrs['mediaId'];
		$source = array( $file, filemtime( $file ) );
	} else {
		// A pattern block can still hold the image it had before.
		unset( $picture['mediaId'] );
		$folder = 'patterns';
		$source = array();
	}

	$upload = wp_upload_dir();
	$dir    = wp_kaliedo_get_directory( $folder );
	$url    = $upload['baseurl'] . '/wp-kaliedo/' . $folder;
	$hash   = md5( wp_json_encode( array( WP_KALIEDO_RENDER_VERSION, $source, $picture ) ) );
	$target = array(
		'hash'  => $hash,
		'paths' => array(),
		'urls'  => array(),
	);

	foreach ( wp_kaliedo_image_widths() as $width ) {
		$target['paths'][ $width ] = "$dir/$hash-$width.$extension";
		$target['urls'][ $width ]  = "$url/$hash-$width.$extension";
	}

	return $target;
}

/**
 * Returns the files for a block if the editor has drawn them.
 *
 * @param array $attrs Block attributes, with defaults filled in.
 * @return array|null Widths mapped to URLs, plus "height". Null if there are no files, and the CSS stays.
 */
function wp_kaliedo_get_images( $attrs ) {
	foreach ( array( 'webp', 'jpg' ) as $extension ) {
		$target = wp_kaliedo_get_target( $attrs, $extension );

		if ( $target && count( array_filter( $target['paths'], 'file_exists' ) ) === count( $target['paths'] ) ) {
			// The + keeps the widths as keys, which array_merge() would renumber.
			return $target['urls'] + array( 'height' => wp_kaliedo_image_height( $attrs, max( wp_kaliedo_image_widths() ) ) );
		}
	}

	return null;
}

/**
 * Saves the images drawn by the editor.
 *
 * Every file is written under a temporary name and then renamed, so a visitor never
 * gets half a file. The largest image goes last, so the set is complete when it exists.
 *
 * @param array  $attrs     Block attributes, with defaults filled in.
 * @param string $extension File type of the images.
 * @param array  $images    Image data by width.
 * @return bool Whether all files were written. False too if the block has no image to draw.
 */
function wp_kaliedo_save_images( $attrs, $extension, $images ) {
	$target = wp_kaliedo_get_target( $attrs, $extension );

	if ( ! $target || ! wp_mkdir_p( dirname( reset( $target['paths'] ) ) ) ) {
		return false;
	}

	foreach ( $target['paths'] as $width => $path ) {
		$data  = $images[ $width ];
		$saved = wp_kaliedo_save_atomically(
			$path,
			static function ( $temp_path ) use ( $data ) {
				return false !== file_put_contents( $temp_path, $data ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_file_put_contents -- Writes a file in uploads.
			}
		);

		if ( ! $saved ) {
			return false;
		}
	}

	return true;
}

/**
 * Writes a file under a temporary name, then renames it to its final name.
 *
 * @param string   $path  Final path.
 * @param callable $write Receives the temporary path and returns whether it wrote the file.
 * @return bool Whether the file is in place.
 */
function wp_kaliedo_save_atomically( $path, $write ) {
	$temp_path = "$path.tmp";

	if ( $write( $temp_path ) ) {
		return rename( $temp_path, $path ); // phpcs:ignore WordPress.WP.AlternativeFunctions.rename_rename -- A rename inside uploads is atomic, which the WP_Filesystem methods do not promise.
	}

	wp_delete_file( $temp_path );
	return false;
}

/**
 * Deletes the drawn files of an image when it is deleted from the media library.
 *
 * @param int $id Attachment ID.
 */
function wp_kaliedo_delete_drawn_files( $id ) {
	$dir = wp_kaliedo_get_directory( (int) $id );

	foreach ( glob( "$dir/*" ) as $file ) {
		wp_delete_file( $file );
	}

	if ( is_dir( $dir ) ) {
		rmdir( $dir ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_rmdir -- Removes the empty folder in uploads that this plugin made.
	}
}
add_action( 'delete_attachment', 'wp_kaliedo_delete_drawn_files' );
