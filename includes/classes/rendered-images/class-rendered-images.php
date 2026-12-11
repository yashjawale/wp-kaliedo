<?php
/**
 * Rendered images: the Render image button turns a block into an image in the Media Library.
 *
 * The editor makes and uploads the image (render/ in the block's scripts). The PHP side is
 * this folder: the meta key that marks those images, the stylesheet address the editor
 * needs to make them, the sizes they are shown at, and deleting them once unused.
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
	 * Lets the editor mark an image while it uploads it.
	 *
	 * @return void
	 */
	public function register_meta() {
		register_post_meta(
			'attachment',
			self::META_KEY,
			array(
				'type'          => 'boolean',
				'single'        => true,
				'show_in_rest'  => true,
				/**
				 * Lets users who can edit the image mark it.
				 *
				 * @param bool   $allowed  Whether the user is allowed.
				 * @param string $meta_key Meta key.
				 * @param int    $post_id  Attachment ID.
				 * @return bool Whether the user may.
				 */
				'auth_callback' => static function ( $allowed, $meta_key, $post_id ) {
					return current_user_can( 'edit_post', $post_id );
				},
			)
		);
	}
}
