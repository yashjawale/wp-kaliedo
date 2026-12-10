<?php
/**
 * Tests for how rendered images are shown on the front end.
 *
 * @package wp-kaliedo
 */

/**
 * Tests the attributes of the image.
 */
class WP_Kaliedo_Image_Sizes_Test extends WP_UnitTestCase {

	/**
	 * Lazy images get the sizes of the block, not the "auto" WordPress would add.
	 */
	public function test_lazy_images_get_the_sizes_of_the_block() {
		$image = '<img class="wp-block-wp-kaliedo-kaliedo__image wp-block-wp-kaliedo-kaliedo__image--stripes wp-image-1" src="https://example.org/a.webp" width="1440" height="810" loading="lazy" alt="">';

		$this->assertStringContainsString( 'sizes="max(100vw, 46rem)"', wp_filter_content_tags( $image ) );
	}
}
