<?php
/**
 * REST API that the block editor uses to save the images it draws.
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
 * Registers the routes.
 */
function wp_kaliedo_register_routes() {
	$attributes = array(
		'type'     => 'object',
		'required' => true,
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
 * Tells the editor whether to draw the images of a block.
 *
 * @param WP_REST_Request $request Request with the block "attributes".
 * @return array|WP_Error "enabled" (the setting is on) and "rendered" (the files exist), or an error if the block has no image to draw.
 */
function wp_kaliedo_rest_get_status( $request ) {
	$attrs = wp_kaliedo_get_block_attrs( array( 'attrs' => $request['attributes'] ) );

	if ( ! $attrs || ! wp_kaliedo_get_target( $attrs, 'webp' ) ) {
		return new WP_Error( 'wp_kaliedo_no_image', __( 'This block has no image from the media library to render.', 'wp-kaliedo' ), array( 'status' => 400 ) );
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
		return new WP_Error( 'wp_kaliedo_no_image', __( 'This block has no image from the media library to render.', 'wp-kaliedo' ), array( 'status' => 400 ) );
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
