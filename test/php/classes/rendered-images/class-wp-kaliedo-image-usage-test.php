<?php
/**
 * Tests for finding the Media Library images in content.
 *
 * @package wp-kaliedo
 */

use WP_Kaliedo\Classes\Rendered_Images\Image_Usage;

/**
 * Tests how image IDs are read from content.
 */
class WP_Kaliedo_Image_Usage_Test extends WP_UnitTestCase {

	/**
	 * Every wp-image class is found, whatever tag it is on.
	 */
	public function test_get_ids_finds_every_image() {
		$content = '<img class="wp-image-12" src="a.webp" /><figure><img class="size-full wp-image-345" src="b.webp" /></figure>';

		$this->assertSame( array( 12, 345 ), Image_Usage::get_ids( $content ) );
	}

	/**
	 * Content without Media Library images gives an empty list.
	 */
	public function test_get_ids_returns_nothing_without_images() {
		$this->assertSame( array(), Image_Usage::get_ids( '<p>No images here.</p>' ) );
	}
}
