<?php
/**
 * Sets how wide rendered images are shown on the front end.
 *
 * The block saves a plain <img> with the wp-image-{id} class, so WordPress adds the
 * srcset from the Media Library by itself. Only sizes is set here.
 *
 * @package wp-kaliedo
 */

namespace WP_Kaliedo\Classes\Rendered_Images;

use WP_HTML_Tag_Processor;
use WP_Kaliedo\Traits\Singleton;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Sets the attributes of rendered images when content is shown.
 */
class Image_Sizes {

	use Singleton;

	/**
	 * Adds the hooks.
	 *
	 * @return void
	 */
	protected function init() {
		add_filter( 'wp_content_img_tag', array( $this, 'set_image_sizes' ) );
	}

	/**
	 * Says how wide the image is shown, which on upright screens is more than the screen (see
	 * style.scss). WordPress would assume the screen width and pick a file that is too small.
	 *
	 * This is not saved with the block, as WordPress removes sizes from the content of users
	 * without the unfiltered_html capability. It also replaces the "auto" that WordPress puts
	 * in front of sizes on lazy images: that is the width of the element, which is less than
	 * the area these images cover.
	 *
	 * @param string $image An img tag of the content, after WordPress has added its attributes.
	 * @return string The tag.
	 */
	public function set_image_sizes( $image ) {
		$tags = new WP_HTML_Tag_Processor( $image );

		if ( $tags->next_tag( array( 'class_name' => 'wp-block-wp-kaliedo-kaliedo__image' ) ) ) {
			// Radial: 120% of the width or height of the screen. Stripes: the 16:9 image
			// covers the height of the block, at least 26rem.
			$tags->set_attribute(
				'sizes',
				$tags->has_class( 'wp-block-wp-kaliedo-kaliedo__image--radial' ) ? 'max(120vw, 120vh)' : 'max(100vw, 46rem)'
			);
		}

		return $tags->get_updated_html();
	}
}
