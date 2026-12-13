<?php
/**
 * Rendered images: the Render image button turns a block into an image in the Media Library.
 *
 * The editor makes and uploads the image (render/ and featured-image/ in the block's
 * scripts). The PHP side is this folder: the meta keys of those images, the stylesheet
 * address the editor needs to make them, the sizes they are shown at, and deleting them
 * once unused.
 *
 * @package wp-kaliedo
 */

namespace WP_Kaliedo\Classes\Rendered_Images;

use WP_Kaliedo\Traits\Singleton;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Marks rendered images, and starts the rest of the feature.
 */
class Rendered_Images {

	use Singleton;

	/**
	 * Meta key that marks an image as rendered by this plugin. Keep in step with
	 * render/controls.tsx.
	 */
	const META_KEY = '_wp_kaliedo_render';

	/**
	 * Meta key of the settings a featured image was made with, so that the editor can open
	 * them again. Keep in step with featured-image/look.ts.
	 */
	const ATTRIBUTES_META_KEY = '_wp_kaliedo_attributes';

	/**
	 * Longest settings, in bytes. They are a few colors and numbers, and the address of an
	 * image.
	 */
	const ATTRIBUTES_MAX_LENGTH = 4000;

	/**
	 * Adds the hooks, and starts each part of the feature.
	 *
	 * @return void
	 */
	protected function init() {
		add_action( 'init', array( $this, 'register_meta' ) );

		Style_Url::get_instance();   // Tells the editor where the block's stylesheet is.
		Image_Sizes::get_instance(); // Sets how wide the images are shown.
		Cleanup::get_instance();     // Deletes images that are no longer used.
	}

	/**
	 * Lets the editor mark an image, and store its settings, while it uploads it.
	 *
	 * @return void
	 */
	public function register_meta() {
		$auth_callback = static function ( $allowed, $meta_key, $post_id ) {
			return current_user_can( 'edit_post', $post_id );
		};

		register_post_meta(
			'attachment',
			self::META_KEY,
			array(
				'type'          => 'boolean',
				'single'        => true,
				'show_in_rest'  => true,
				'auth_callback' => $auth_callback,
			)
		);

		register_post_meta(
			'attachment',
			self::ATTRIBUTES_META_KEY,
			array(
				'type'              => 'string',
				'single'            => true,
				'show_in_rest'      => true,
				'auth_callback'     => $auth_callback,
				'sanitize_callback' => array( $this, 'sanitize_attributes' ),
			)
		);
	}

	/**
	 * Keeps the settings of an image only if they are a JSON object that is not too long.
	 * The editor reads them back as block attributes, and checks each of them itself.
	 *
	 * @param mixed $value The settings, as the editor wrote them.
	 * @return string The settings, or an empty string if they cannot be used.
	 */
	public function sanitize_attributes( $value ) {
		if ( ! is_string( $value ) || strlen( $value ) > self::ATTRIBUTES_MAX_LENGTH ) {
			return '';
		}

		// A JSON object, which PHP reads as an object. A list or a number is not.
		return is_object( json_decode( $value ) ) ? $value : '';
	}
}
