<?php
/**
 * Draws the Kaliedo effect into image files (WebP, or JPEG without WebP support) with GD.
 *
 * This is a close approximation of style.scss, not a pixel copy: it draws the
 * facets or stripes, the tints, the diamond lines, the saturation and contrast,
 * and a displacement for the rippled glass. It leaves out the faint glass
 * lights, the sharpening and the glints of the SVG filter.
 *
 * @package wp-kaliedo
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Width in pixels of the image that the CSS sizes (diamond size, ripple) are
 * written for. Other sizes scale from it.
 */
const WP_KALIEDO_REFERENCE_SIZE = 1440;

/**
 * Widths of the files in the srcset. The last one is drawn, the others are scaled down from it.
 *
 * @return int[] Widths in pixels, ascending.
 */
function wp_kaliedo_image_widths() {
	return array( 480, 960, 1440 );
}

/**
 * Name of the cron event that draws the files of a block.
 */
const WP_KALIEDO_DRAW_HOOK = 'wp_kaliedo_draw_image';

/**
 * Largest source image, in pixels, that is loaded into GD as it is. GD needs about
 * 4 bytes per pixel, so this stays well below the memory limit for images.
 */
const WP_KALIEDO_MAX_SOURCE_PIXELS = 16000000;

/**
 * Lists the block attributes that change the picture. A test checks every attribute
 * in block.json against this list, so a new one cannot be forgotten.
 *
 * @return string[] Attribute names.
 */
function wp_kaliedo_picture_attr_names() {
	return array( 'mediaId', 'pattern', 'mirrored', 'ripple', 'focalPoint', 'diamondSize', 'tint1', 'tint2', 'tint3', 'tint4' );
}

/**
 * Picks the block attributes that change the picture.
 *
 * @param array $attrs Block attributes.
 * @return array The attributes that are used to draw.
 */
function wp_kaliedo_picture_attrs( $attrs ) {
	return array_intersect_key( $attrs, array_flip( wp_kaliedo_picture_attr_names() ) );
}

/**
 * Identifies this version of the renderer, so that files drawn by an older one are
 * never reused. It is a hash of this file, so it changes with every edit and nobody
 * has to remember to bump a number.
 *
 * @return string Hash.
 */
function wp_kaliedo_renderer_version() {
	static $version = null;

	if ( null === $version ) {
		$version = md5_file( __FILE__ );
	}

	return $version;
}

/**
 * Gets the file type to draw: WebP, which is smaller, or JPEG if GD cannot write WebP.
 *
 * @return string "webp" or "jpg".
 */
function wp_kaliedo_image_extension() {
	return function_exists( 'imagewebp' ) ? 'webp' : 'jpg';
}

/**
 * Works out where the files of a block are. Each image of the media library has its
 * own folder, so the files go with it when the image is deleted.
 *
 * Everything that changes the picture is in the hash, so old files are never reused.
 *
 * @param array $attrs Block attributes, with defaults filled in.
 * @return array|null The hash, and the paths and URLs by width. Null without an image from the media library.
 */
function wp_kaliedo_get_target( $attrs ) {
	$file = empty( $attrs['mediaId'] ) ? false : get_attached_file( $attrs['mediaId'] );

	if ( ! $file || ! is_readable( $file ) ) {
		return null;
	}

	$upload    = wp_upload_dir();
	$dir       = wp_kaliedo_get_directory( $attrs['mediaId'] );
	$url       = $upload['baseurl'] . '/wp-kaliedo/' . (int) $attrs['mediaId'];
	$extension = wp_kaliedo_image_extension();
	$hash      = md5( wp_json_encode( array( wp_kaliedo_renderer_version(), $file, filemtime( $file ), wp_kaliedo_picture_attrs( $attrs ) ) ) );
	$target    = array(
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
 * Gets the folder that holds the files drawn from an image of the media library.
 *
 * @param int $id Attachment ID.
 * @return string Path of the folder.
 */
function wp_kaliedo_get_directory( $id ) {
	$upload = wp_upload_dir();

	return $upload['basedir'] . '/wp-kaliedo/' . (int) $id;
}

/**
 * Deletes the drawn files of an image when it is deleted from the media library.
 *
 * @param int $id Attachment ID.
 */
function wp_kaliedo_delete_drawn_files( $id ) {
	$dir = wp_kaliedo_get_directory( $id );

	foreach ( glob( "$dir/*" ) as $file ) {
		wp_delete_file( $file );
	}

	if ( is_dir( $dir ) ) {
		rmdir( $dir ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_rmdir -- Removes the empty folder in uploads that this plugin made.
	}
}
add_action( 'delete_attachment', 'wp_kaliedo_delete_drawn_files' );

/**
 * Returns the files for a block if they have been drawn.
 *
 * Drawing takes seconds, so it never happens while a visitor waits. If the files
 * are missing, a cron event draws them and the caller keeps using CSS until then.
 * A transient makes sure the event is queued once, and that a failed draw is not
 * tried again for an hour.
 *
 * Only blocks that use an image are drawn. The built-in patterns are CSS gradients
 * that the renderer does not know, so they always stay CSS.
 *
 * @param array $attrs Block attributes, with defaults filled in.
 * @return array|null Widths mapped to URLs, plus "height". Null if the files are not ready.
 */
function wp_kaliedo_get_images( $attrs ) {
	$target = function_exists( 'imagecreatetruecolor' ) && 'image' === $attrs['backdrop'] ? wp_kaliedo_get_target( $attrs ) : null;

	if ( ! $target ) {
		return null;
	}

	if ( count( array_filter( $target['paths'], 'file_exists' ) ) < count( $target['paths'] ) ) {
		$state = 'wp_kaliedo_' . $target['hash'];
		if ( false === get_transient( $state ) ) {
			set_transient( $state, 'queued', 5 * MINUTE_IN_SECONDS );
			wp_schedule_single_event( time(), WP_KALIEDO_DRAW_HOOK, array( wp_kaliedo_picture_attrs( $attrs ) ) );
		}
		return null;
	}

	// The + keeps the widths as keys, which array_merge() would renumber.
	return $target['urls'] + array( 'height' => wp_kaliedo_image_height( $attrs, max( wp_kaliedo_image_widths() ) ) );
}

/**
 * Cron callback: draws the files of a block.
 *
 * @param array $attrs Attributes from wp_kaliedo_picture_attrs().
 */
function wp_kaliedo_run_draw_job( $attrs ) {
	$target = wp_kaliedo_get_target( $attrs );

	if ( ! $target ) {
		return;
	}

	// Marked as failed up front, so a crash (such as running out of memory) is not repeated every few minutes.
	$state = 'wp_kaliedo_' . $target['hash'];
	set_transient( $state, 'failed', HOUR_IN_SECONDS );

	// Drawing can take longer than the usual limit on slow servers. Hosts that forbid this keep their limit.
	if ( function_exists( 'set_time_limit' ) ) {
		set_time_limit( 300 ); // phpcs:ignore Squiz.PHP.DiscouragedFunctions.Discouraged -- Drawing runs in the background and can be slow.
	}

	$source = wp_kaliedo_get_source_file( $attrs['mediaId'] );
	if ( $source && wp_kaliedo_draw_files( $source, $attrs, $target ) ) {
		delete_transient( $state );
	}
}
add_action( WP_KALIEDO_DRAW_HOOK, 'wp_kaliedo_run_draw_job' );

/**
 * Finds a file of the image that GD can load. Very large images are skipped for a resized copy.
 *
 * @param int $id Attachment ID.
 * @return string|null Path of the file, or null if there is no usable one.
 */
function wp_kaliedo_get_source_file( $id ) {
	$file = get_attached_file( $id );
	$info = $file ? wp_getimagesize( $file ) : false;

	if ( ! $info || ! in_array( $info['mime'], array( 'image/jpeg', 'image/png', 'image/gif', 'image/webp' ), true ) ) {
		return null;
	}

	if ( $info[0] * $info[1] > WP_KALIEDO_MAX_SOURCE_PIXELS ) {
		$width   = max( wp_kaliedo_image_widths() );
		$resized = image_get_intermediate_size( $id, array( $width, $width ) );
		$file    = $resized ? path_join( dirname( $file ), $resized['file'] ) : null;
	}

	return $file && is_readable( $file ) ? $file : null;
}

/**
 * Gets the height of a drawn image. Radial images are square, the others 16:9.
 *
 * @param array $attrs Block attributes.
 * @param int   $width Width in pixels.
 * @return int Height in pixels.
 */
function wp_kaliedo_image_height( $attrs, $width ) {
	return 'radial' === $attrs['pattern'] ? $width : (int) round( $width * 9 / 16 );
}

/**
 * Draws the largest image and saves it and its smaller copies.
 *
 * Every file is written under a temporary name and then renamed, so a visitor never
 * gets half a file. The largest image goes last, so the set is complete when it exists.
 *
 * @param string $file   Path of the source image.
 * @param array  $attrs  Block attributes.
 * @param array  $target From wp_kaliedo_get_target().
 * @return bool Whether all files were written.
 */
function wp_kaliedo_draw_files( $file, $attrs, $target ) {
	wp_raise_memory_limit( 'image' );

	$data   = file_get_contents( $file ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- Reads a local file, not a URL.
	$source = $data ? imagecreatefromstring( $data ) : false;

	if ( ! $source || ! wp_mkdir_p( dirname( reset( $target['paths'] ) ) ) ) {
		return false;
	}

	$width = max( array_keys( $target['paths'] ) );
	$large = wp_kaliedo_draw( $source, $attrs, $width );
	$saved = true;

	foreach ( $target['paths'] as $path_width => $path ) {
		$image = $path_width === $width ? $large : imagescale( $large, $path_width, -1, IMG_BICUBIC );
		$saved = $saved && $image && wp_kaliedo_save_atomically(
			$path,
			static function ( $temp_path ) use ( $image ) {
				return 'webp' === wp_kaliedo_image_extension() ? imagewebp( $image, $temp_path, 80 ) : imagejpeg( $image, $temp_path, 82 );
			}
		);
	}

	return $saved;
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
 * Draws the effect.
 *
 * @param GdImage $source Source image.
 * @param array   $attrs  Block attributes.
 * @param int     $width  Width in pixels.
 * @return GdImage The kaleidoscope.
 */
function wp_kaliedo_draw( $source, $attrs, $width ) {
	$height = wp_kaliedo_image_height( $attrs, $width );
	$cover  = wp_kaliedo_cover( $source, $width, $height, $attrs['focalPoint'] );
	$tints  = wp_kaliedo_get_tints( $attrs );
	$image  = imagecreatetruecolor( $width, $height );
	$ripple = $attrs['ripple'] ? wp_kaliedo_make_ripple( $width, $height ) : null;

	if ( 'radial' === $attrs['pattern'] ) {
		wp_kaliedo_paint_radial( $image, $cover, $tints, $ripple, $attrs['diamondSize'] );
	} else {
		wp_kaliedo_paint_stripes( $image, $cover, $tints, $ripple, $attrs );
	}

	return $image;
}

/**
 * Scales and crops the source to fill a box, like background-size: cover.
 *
 * @param GdImage $source Source image.
 * @param int     $width  Box width in pixels.
 * @param int     $height Box height in pixels.
 * @param array   $focal  Focal point, with "x" and "y" from 0 to 1.
 * @return GdImage The covered box.
 */
function wp_kaliedo_cover( $source, $width, $height, $focal ) {
	$source_width  = imagesx( $source );
	$source_height = imagesy( $source );
	$scale         = max( $width / $source_width, $height / $source_height );
	$crop_width    = $width / $scale;
	$crop_height   = $height / $scale;
	$cover         = imagecreatetruecolor( $width, $height );

	imagecopyresampled(
		$cover,
		$source,
		0,
		0,
		(int) round( ( $source_width - $crop_width ) * $focal['x'] ),
		(int) round( ( $source_height - $crop_height ) * $focal['y'] ),
		$width,
		$height,
		(int) round( $crop_width ),
		(int) round( $crop_height )
	);

	return $cover;
}

/**
 * Reads the four tint colors, using the defaults of style.scss for unset ones.
 *
 * @param array $attrs Block attributes.
 * @return array[] Four colors, each as red, green and blue from 0 to 1.
 */
function wp_kaliedo_get_tints( $attrs ) {
	$defaults = array( '#e52218', '#ff6a00', '#ffd42a', '#100604' );
	$tints    = array();

	foreach ( $defaults as $index => $default ) {
		$color = sanitize_hex_color( isset( $attrs[ 'tint' . ( $index + 1 ) ] ) ? $attrs[ 'tint' . ( $index + 1 ) ] : '' );
		$hex   = ltrim( $color ? $color : $default, '#' );
		$hex   = 3 === strlen( $hex ) ? preg_replace( '/./', '$0$0', $hex ) : $hex;

		$tints[] = array(
			hexdec( substr( $hex, 0, 2 ) ) / 255,
			hexdec( substr( $hex, 2, 2 ) ) / 255,
			hexdec( substr( $hex, 4, 2 ) ) / 255,
		);
	}

	return $tints;
}

/**
 * Builds the random values behind the ripple. They depend only on the size, so
 * the files of one block always match.
 *
 * @param int $width  Image width in pixels.
 * @param int $height Image height in pixels.
 * @return array Cell sizes, strength and two grids of values from 0 to 1.
 */
function wp_kaliedo_make_ripple( $width, $height ) {
	$scale  = $width / WP_KALIEDO_REFERENCE_SIZE;
	$ripple = array(
		// Same proportions as baseFrequency="0.035 0.055" in the SVG filter.
		'cell_x'   => max( 2, 28.6 * $scale ),
		'cell_y'   => max( 2, 18.2 * $scale ),
		// The "scale" of the SVG filter.
		'strength' => 7 * $scale,
		'grid_x'   => array(),
		'grid_y'   => array(),
	);

	$columns = (int) ceil( $width / $ripple['cell_x'] ) + 2;
	$rows    = (int) ceil( $height / $ripple['cell_y'] ) + 2;

	for ( $column = 0; $column < $columns; $column++ ) {
		for ( $row = 0; $row < $rows; $row++ ) {
			$ripple['grid_x'][ $column ][ $row ] = wp_kaliedo_hash( $column * 127.1 + $row * 311.7 + 8 );
			$ripple['grid_y'][ $column ][ $row ] = wp_kaliedo_hash( $column * 269.5 + $row * 183.3 + 8 );
		}
	}

	return $ripple;
}

/**
 * Turns a number into a repeatable pseudo-random value.
 *
 * @param float $value Any number.
 * @return float A value from 0 up to 1.
 */
function wp_kaliedo_hash( $value ) {
	$value = sin( $value ) * 43758.5453;
	return $value - floor( $value );
}

/**
 * Gets how far the rippled glass moves the image at a point.
 *
 * @param array     $ripple From wp_kaliedo_make_ripple().
 * @param int|float $x      Horizontal position in pixels.
 * @param int|float $y      Vertical position in pixels.
 * @return float[] Horizontal and vertical offset in pixels.
 */
function wp_kaliedo_ripple_offset( $ripple, $x, $y ) {
	$grid_x  = $x / $ripple['cell_x'];
	$grid_y  = $y / $ripple['cell_y'];
	$column  = (int) $grid_x;
	$row     = (int) $grid_y;
	$blend_x = $grid_x - $column;
	$blend_y = $grid_y - $row;

	// Smoothstep, so the cells blend without visible edges.
	$blend_x *= $blend_x * ( 3 - 2 * $blend_x );
	$blend_y *= $blend_y * ( 3 - 2 * $blend_y );

	$offsets = array();
	foreach ( array( 'grid_x', 'grid_y' ) as $name ) {
		$grid      = $ripple[ $name ];
		$top       = $grid[ $column ][ $row ] + ( $grid[ $column + 1 ][ $row ] - $grid[ $column ][ $row ] ) * $blend_x;
		$bottom    = $grid[ $column ][ $row + 1 ] + ( $grid[ $column + 1 ][ $row + 1 ] - $grid[ $column ][ $row + 1 ] ) * $blend_x;
		$offsets[] = ( $top + ( $bottom - $top ) * $blend_y - 0.5 ) * $ripple['strength'];
	}

	return $offsets;
}

/**
 * Reads a pixel from a covered box, using the nearest pixel inside its edges.
 *
 * @param GdImage $image Image to read.
 * @param float   $x     Horizontal position in pixels.
 * @param float   $y     Vertical position in pixels.
 * @return float[] Red, green and blue from 0 to 1.
 */
function wp_kaliedo_read_pixel( $image, $x, $y ) {
	$rgb = imagecolorat(
		$image,
		(int) min( imagesx( $image ) - 1, max( 0, round( $x ) ) ),
		(int) min( imagesy( $image ) - 1, max( 0, round( $y ) ) )
	);

	return array( ( ( $rgb >> 16 ) & 255 ) / 255, ( ( $rgb >> 8 ) & 255 ) / 255, ( $rgb & 255 ) / 255 );
}

/**
 * Mixes a color over a pixel with the "screen" blend mode.
 *
 * @param float[] $pixel Red, green and blue from 0 to 1.
 * @param float[] $tint  Color to mix in.
 * @param float   $alpha Opacity of the color.
 * @return float[] The mixed pixel.
 */
function wp_kaliedo_screen( $pixel, $tint, $alpha ) {
	return array(
		$pixel[0] + $alpha * $tint[0] * ( 1 - $pixel[0] ),
		$pixel[1] + $alpha * $tint[1] * ( 1 - $pixel[1] ),
		$pixel[2] + $alpha * $tint[2] * ( 1 - $pixel[2] ),
	);
}

/**
 * Packs a pixel into the integer GD expects.
 *
 * @param float[] $pixel Red, green and blue, roughly from 0 to 1.
 * @return int Packed color.
 */
function wp_kaliedo_pack( $pixel ) {
	return ( (int) round( 255 * min( 1, max( 0, $pixel[0] ) ) ) << 16 )
		| ( (int) round( 255 * min( 1, max( 0, $pixel[1] ) ) ) << 8 )
		| (int) round( 255 * min( 1, max( 0, $pixel[2] ) ) );
}

/**
 * Draws the radial pattern: twelve slices of the image, every other one mirrored.
 *
 * @param GdImage    $image        Square image to paint.
 * @param GdImage    $cover        The source, covering the same square.
 * @param array[]    $tints        From wp_kaliedo_get_tints().
 * @param array|null $ripple       From wp_kaliedo_make_ripple(), or null for no ripple.
 * @param int|float  $diamond_size Diamond size from the block, in CSS pixels.
 */
function wp_kaliedo_paint_radial( $image, $cover, $tints, $ripple, $diamond_size ) {
	$size    = imagesx( $image );
	$centre  = ( $size - 1 ) / 2;
	$reach   = $size * 0.483;
	$diamond = max( 4, $diamond_size * $size / WP_KALIEDO_REFERENCE_SIZE );
	$base    = wp_kaliedo_pack( $tints[3] );
	$cos     = array();
	$sin     = array();

	foreach ( range( 0, 11 ) as $slice ) {
		$cos[ $slice ] = cos( deg2rad( 30 * $slice ) );
		$sin[ $slice ] = sin( deg2rad( 30 * $slice ) );
	}

	for ( $y = 0; $y < $size; $y++ ) {
		for ( $x = 0; $x < $size; $x++ ) {
			$offset = $ripple ? wp_kaliedo_ripple_offset( $ripple, $x, $y ) : array( 0, 0 );
			$dx     = $x + $offset[0] - $centre;
			$dy     = $y + $offset[1] - $centre;

			// Slice 0 points up, and each next one is 30 degrees clockwise.
			$angle = atan2( $dx, -$dy );
			$slice = (int) floor( ( ( $angle < 0 ? $angle + 2 * M_PI : $angle ) + M_PI / 12 ) / ( M_PI / 6 ) ) % 12;

			// Position inside the slice, as if it were the unrotated one.
			$local_x = $dx * $cos[ $slice ] + $dy * $sin[ $slice ];
			$local_y = $dy * $cos[ $slice ] - $dx * $sin[ $slice ];

			if ( -$local_y > $reach ) {
				imagesetpixel( $image, $x, $y, $base );
				continue;
			}

			$pixel = wp_kaliedo_read_pixel( $cover, $centre + ( $slice % 2 ? -$local_x : $local_x ), $centre + $local_y );
			$pixel = wp_kaliedo_screen( $pixel, $tints[3], 0.18 );
			$pixel = wp_kaliedo_diamond_lines( $pixel, $local_x / $diamond + 0.5, $local_y / $diamond + 0.5 );

			// saturate(1.5) and contrast(1.2) of the CSS.
			$gray  = 0.213 * $pixel[0] + 0.715 * $pixel[1] + 0.072 * $pixel[2];
			$pixel = array(
				( $gray + 1.5 * ( $pixel[0] - $gray ) - 0.5 ) * 1.2 + 0.5,
				( $gray + 1.5 * ( $pixel[1] - $gray ) - 0.5 ) * 1.2 + 0.5,
				( $gray + 1.5 * ( $pixel[2] - $gray ) - 0.5 ) * 1.2 + 0.5,
			);

			imagesetpixel( $image, $x, $y, wp_kaliedo_pack( $pixel ) );
		}
	}
}

/**
 * Adds the two diagonal lines of a diamond tile: a light one and a dark one, both soft-light.
 *
 * @param float[] $pixel Red, green and blue from 0 to 1.
 * @param float   $x     Horizontal position in tiles. Only the fraction matters.
 * @param float   $y     Vertical position in tiles. Only the fraction matters.
 * @return float[] The pixel with the lines.
 */
function wp_kaliedo_diamond_lines( $pixel, $x, $y ) {
	$x -= floor( $x );
	$y -= floor( $y );

	// Position across each line, like the gradient position in the CSS.
	$light = wp_kaliedo_line_alpha( 0.5 + ( $x - $y ) / 2 );
	$dark  = wp_kaliedo_line_alpha( 1 - ( $x + $y ) / 2 );

	foreach ( $pixel as $index => $value ) {
		if ( $dark ) {
			$value -= $dark * $value * ( 1 - $value );
		}
		if ( $light ) {
			$value += $light * ( ( $value <= 0.25 ? ( ( 16 * $value - 12 ) * $value + 4 ) * $value : sqrt( $value ) ) - $value );
		}
		$pixel[ $index ] = $value;
	}

	return $pixel;
}

/**
 * Gets the opacity of a line at a position across it: 18% at the middle, none beyond.
 *
 * @param float $position Position from 0 to 1, like a gradient stop.
 * @return float Opacity from 0 to 0.18.
 */
function wp_kaliedo_line_alpha( $position ) {
	if ( $position < 0.46 || $position > 0.53 ) {
		return 0;
	}

	return 0.18 * ( $position <= 0.49 ? ( $position - 0.46 ) / 0.03 : ( 0.53 - $position ) / 0.04 );
}

/**
 * Draws the vertical, horizontal and slanted patterns: tinted stripes, optionally with every other one mirrored.
 *
 * @param GdImage    $image  Image to paint.
 * @param GdImage    $cover  The source, covering the same box.
 * @param array[]    $tints  From wp_kaliedo_get_tints().
 * @param array|null $ripple From wp_kaliedo_make_ripple(), or null for no ripple.
 * @param array      $attrs  Block attributes.
 */
function wp_kaliedo_paint_stripes( $image, $cover, $tints, $ripple, $attrs ) {
	$width    = imagesx( $image );
	$height   = imagesy( $image );
	$angles   = array(
		'vertical'   => 90,
		'horizontal' => 0,
		'slanted'    => 135,
	);
	$angle    = deg2rad( $angles[ $attrs['pattern'] ] );
	$line     = abs( $width * sin( $angle ) ) + abs( $height * cos( $angle ) );
	$stripe   = array(
		'sin'    => sin( $angle ),
		'cos'    => cos( $angle ),
		'line'   => $line,
		'width'  => $width,
		'height' => $height,
	);
	$mirrored = $attrs['mirrored'];

	for ( $y = 0; $y < $height; $y++ ) {
		for ( $x = 0; $x < $width; $x++ ) {
			$offset = $ripple ? wp_kaliedo_ripple_offset( $ripple, $x, $y ) : array( 0, 0 );
			$px     = $x + $offset[0];
			$py     = $y + $offset[1];

			if ( $mirrored ) {
				// The copy is flipped across the middle (the diagonal for slanted), and only shows on every other stripe of its own.
				if ( 'vertical' === $attrs['pattern'] ) {
					$flipped = array( $width - 1 - $px, $py );
				} elseif ( 'horizontal' === $attrs['pattern'] ) {
					$flipped = array( $px, $height - 1 - $py );
				} else {
					$flipped = array( ( $width - 1 ) / 2 + $py - ( $height - 1 ) / 2, ( $height - 1 ) / 2 + $px - ( $width - 1 ) / 2 );
				}

				$inside = $flipped[0] >= 0 && $flipped[0] < $width && $flipped[1] >= 0 && $flipped[1] < $height;
				if ( $inside && 0 === wp_kaliedo_stripe_index( $stripe, $flipped[0], $flipped[1] ) % 2 ) {
					$px = $flipped[0];
					$py = $flipped[1];
				}
			}

			$pixel = wp_kaliedo_read_pixel( $cover, $px, $py );
			$index = wp_kaliedo_stripe_index( $stripe, $px, $py );
			$pixel = wp_kaliedo_screen( $pixel, $tints[ $index % 4 ], array( 0.18, 0.16, 0.14, 0.22 )[ $index % 4 ] );

			imagesetpixel( $image, $x, $y, wp_kaliedo_pack( $pixel ) );
		}
	}
}

/**
 * Counts the stripe a point is in, from the start of the gradient line. Stripes are 8% of the line.
 *
 * @param array $stripe Angle, line length and size of the box.
 * @param float $x      Horizontal position in pixels.
 * @param float $y      Vertical position in pixels.
 * @return int Stripe number, from 0.
 */
function wp_kaliedo_stripe_index( $stripe, $x, $y ) {
	$position = 0.5 + ( ( $x - ( $stripe['width'] - 1 ) / 2 ) * $stripe['sin'] - ( $y - ( $stripe['height'] - 1 ) / 2 ) * $stripe['cos'] ) / $stripe['line'];

	return (int) floor( max( 0, $position ) / 0.08 );
}
