<?php
/**
 * REST API that the browser uses to find the blocks that need images and to save the
 * images it draws.
 *
 * @package wp-kaliedo
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Largest image the API accepts, in bytes. The images are WebP or JPEG of 1440 px at most.
 */
const WP_KALIEDO_MAX_IMAGE_BYTES = 2097152;

/**
 * How many posts are searched for blocks in one request.
 */
const WP_KALIEDO_POSTS_PER_PAGE = 10;

/**
 * Registers the routes.
 */
function wp_kaliedo_register_routes() {
	$attributes = array(
		'type'     => 'object',
		'required' => true,
	);

	register_rest_route(
		'wp-kaliedo/v1',
		'/images/missing',
		array(
			'methods'             => 'GET',
			'callback'            => 'wp_kaliedo_rest_get_missing',
			'permission_callback' => 'wp_kaliedo_rest_can_list_missing',
			'args'                => array(
				'page' => array(
					'type'    => 'integer',
					'default' => 1,
					'minimum' => 1,
				),
			),
		)
	);

	register_rest_route(
		'wp-kaliedo/v1',
		'/images/status',
		array(
			'methods'             => 'POST',
			'callback'            => 'wp_kaliedo_rest_get_status',
			'permission_callback' => 'wp_kaliedo_rest_can_save_images',
			'args'                => array( 'attributes' => $attributes ),
		)
	);

	register_rest_route(
		'wp-kaliedo/v1',
		'/images',
		array(
			'methods'             => 'POST',
			'callback'            => 'wp_kaliedo_rest_save_images',
			'permission_callback' => 'wp_kaliedo_rest_can_save_images',
			'args'                => array(
				'attributes' => $attributes,
				'format'     => array(
					'type'     => 'string',
					'enum'     => array( 'webp', 'jpg' ),
					'required' => true,
				),
				'images'     => array(
					'type'     => 'object',
					'required' => true,
				),
			),
		)
	);
}
add_action( 'rest_api_init', 'wp_kaliedo_register_routes' );

/**
 * Only users who can upload files may save images, as the images end up in uploads.
 *
 * @return bool Whether the current user may save images.
 */
function wp_kaliedo_rest_can_save_images() {
	return current_user_can( 'upload_files' );
}

/**
 * Only administrators may list the blocks, as the list covers everyone's posts, drafts
 * and private ones included. It is used on the settings page, which is theirs too.
 *
 * @return bool Whether the current user may list them.
 */
function wp_kaliedo_rest_can_list_missing() {
	return current_user_can( 'manage_options' ) && current_user_can( 'upload_files' );
}

/**
 * Lists blocks in existing content that have no images yet, a few posts at a time.
 *
 * Block widgets are not posts, so they come with the first page.
 *
 * @param WP_REST_Request $request Request with the "page" of posts to search.
 * @return array "blocks" (see wp_kaliedo_find_blocks_without_images()) and the number of "pages".
 */
function wp_kaliedo_rest_get_missing( $request ) {
	$query  = new WP_Query(
		array(
			// Includes templates, template parts and synced patterns.
			'post_type'           => array_values( get_post_types( array( 'show_in_rest' => true ) ) ),
			'post_status'         => array( 'publish', 'future', 'draft', 'pending', 'private' ),
			's'                   => 'wp:wp-kaliedo/kaliedo',
			'search_columns'      => array( 'post_content' ),
			'posts_per_page'      => WP_KALIEDO_POSTS_PER_PAGE,
			'paged'               => $request['page'],
			'orderby'             => 'ID',
			'order'               => 'ASC',
			'ignore_sticky_posts' => true,
		)
	);
	$blocks = array();

	foreach ( $query->posts as $post ) {
		$title  = '' === $post->post_title ? __( '(no title)', 'wp-kaliedo' ) : $post->post_title;
		$blocks = array_merge( $blocks, wp_kaliedo_find_blocks_without_images( parse_blocks( $post->post_content ), $title ) );
	}

	if ( 1 === $request['page'] ) {
		foreach ( (array) get_option( 'widget_block', array() ) as $widget ) {
			if ( isset( $widget['content'] ) ) {
				$blocks = array_merge( $blocks, wp_kaliedo_find_blocks_without_images( parse_blocks( $widget['content'] ), __( 'Widget', 'wp-kaliedo' ) ) );
			}
		}
	}

	return array(
		'blocks' => $blocks,
		'pages'  => max( 1, (int) $query->max_num_pages ),
	);
}

/**
 * Picks the Kaliedo blocks that could have images but have none, including nested ones.
 *
 * @param array  $blocks Parsed blocks.
 * @param string $title  Where the blocks are, to name it if drawing fails.
 * @return array[] "title" and "attributes" of each block. The "url" is the image's current address.
 */
function wp_kaliedo_find_blocks_without_images( $blocks, $title ) {
	$found = array();

	foreach ( $blocks as $block ) {
		if ( 'wp-kaliedo/kaliedo' === $block['blockName'] ) {
			$attrs = wp_kaliedo_get_block_attrs( $block );

			if ( $attrs && wp_kaliedo_get_target( $attrs, 'webp' ) && ! wp_kaliedo_get_images( $attrs ) ) {
				// The saved address can be out of date, such as after the site has moved.
				if ( 'image' === $attrs['backdrop'] ) {
					$attrs['url'] = wp_get_attachment_url( $attrs['mediaId'] );
				}

				$found[] = array(
					'title'      => $title,
					'attributes' => $attrs,
				);
			}
		}

		$found = array_merge( $found, wp_kaliedo_find_blocks_without_images( $block['innerBlocks'], $title ) );
	}

	return $found;
}

/**
 * Tells the editor whether to draw the images of a block.
 *
 * @param WP_REST_Request $request Request with the block "attributes".
 * @return array|WP_Error "enabled" (the setting is on) and "rendered" (the files exist), or an error if the block cannot be drawn.
 */
function wp_kaliedo_rest_get_status( $request ) {
	$attrs = wp_kaliedo_get_block_attrs( array( 'attrs' => $request['attributes'] ) );

	if ( ! $attrs || ! wp_kaliedo_get_target( $attrs, 'webp' ) ) {
		return new WP_Error( 'wp_kaliedo_no_image', __( 'This block uses an image that is not in the media library, so it cannot be rendered.', 'wp-kaliedo' ), array( 'status' => 400 ) );
	}

	return array(
		'enabled'  => (bool) get_option( 'wp_kaliedo_render_image' ),
		'rendered' => (bool) wp_kaliedo_get_images( $attrs ),
		'widths'   => wp_kaliedo_image_widths(),
	);
}

/**
 * Saves the images the editor has drawn for a block.
 *
 * @param WP_REST_Request $request Request with the block "attributes", the "format" and the "images": base64 data by width.
 * @return array|WP_Error "rendered" on success.
 */
function wp_kaliedo_rest_save_images( $request ) {
	$attrs = wp_kaliedo_get_block_attrs( array( 'attrs' => $request['attributes'] ) );

	if ( ! get_option( 'wp_kaliedo_render_image' ) ) {
		return new WP_Error( 'wp_kaliedo_disabled', __( 'Render image is turned off.', 'wp-kaliedo' ), array( 'status' => 403 ) );
	}

	if ( ! $attrs || ! wp_kaliedo_get_target( $attrs, $request['format'] ) ) {
		return new WP_Error( 'wp_kaliedo_no_image', __( 'This block uses an image that is not in the media library, so it cannot be rendered.', 'wp-kaliedo' ), array( 'status' => 400 ) );
	}

	// Files are never replaced, as identical blocks share them, also in other people's posts.
	if ( wp_kaliedo_get_images( $attrs ) ) {
		return array( 'rendered' => true );
	}

	$images = wp_kaliedo_decode_images( $request['images'], $request['format'], $attrs );

	if ( is_wp_error( $images ) ) {
		return $images;
	}

	if ( ! wp_kaliedo_save_images( $attrs, $request['format'], $images ) ) {
		return new WP_Error( 'wp_kaliedo_not_saved', __( 'The images could not be saved.', 'wp-kaliedo' ), array( 'status' => 500 ) );
	}

	return array( 'rendered' => true );
}

/**
 * Decodes the images of a request, and checks that they are what the server expects.
 *
 * @param array  $encoded   Base64 image data by width.
 * @param string $extension File type: "webp" or "jpg".
 * @param array  $attrs     Block attributes, with defaults filled in.
 * @return array|WP_Error Image data by width, or an error if one is missing, too big or not the right image.
 */
function wp_kaliedo_decode_images( $encoded, $extension, $attrs ) {
	$images = array();
	$mime   = 'webp' === $extension ? 'image/webp' : 'image/jpeg';

	foreach ( wp_kaliedo_image_widths() as $width ) {
		$data = isset( $encoded[ $width ] ) && is_string( $encoded[ $width ] ) ? base64_decode( $encoded[ $width ], true ) : false; // phpcs:ignore WordPress.PHP.DiscouragedPHPFunctions.obfuscation_base64_decode -- Decodes image data that the editor sends, and checks it below.
		// Data shorter than an image header makes getimagesizefromstring() raise a notice, so it is not read.
		$info = $data && strlen( $data ) >= 32 && strlen( $data ) <= WP_KALIEDO_MAX_IMAGE_BYTES ? getimagesizefromstring( $data ) : false;

		if ( ! $info || $mime !== $info['mime'] || $width !== $info[0] || wp_kaliedo_image_height( $attrs, $width ) !== $info[1] ) {
			return new WP_Error(
				'wp_kaliedo_invalid_image',
				/* translators: %d: width of the image in pixels. */
				sprintf( __( 'The %d px image is missing or is not the expected image.', 'wp-kaliedo' ), $width ),
				array( 'status' => 400 )
			);
		}

		$images[ $width ] = $data;
	}

	return $images;
}
