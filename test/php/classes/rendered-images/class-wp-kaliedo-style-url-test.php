<?php
/**
 * Tests for giving the editor the URL of the block stylesheet.
 *
 * @package wp-kaliedo
 */

use WP_Kaliedo\Classes\Rendered_Images\Style_Url;

/**
 * Tests that the editor gets the stylesheet URL.
 */
class WP_Kaliedo_Style_Url_Test extends WP_UnitTestCase {

	/**
	 * The URL is added when the block editor loads its assets.
	 */
	public function test_style_url_is_added_for_the_block_editor() {
		$this->assertNotFalse( has_action( 'enqueue_block_editor_assets', array( Style_Url::get_instance(), 'set_style_url' ) ) );
	}
}
