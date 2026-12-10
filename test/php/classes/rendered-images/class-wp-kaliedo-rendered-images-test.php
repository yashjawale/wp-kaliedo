<?php
/**
 * Tests for marking the images the editor renders.
 *
 * @package wp-kaliedo
 */

use WP_Kaliedo\Classes\Rendered_Images\Rendered_Images;

/**
 * Tests the meta key that marks rendered images.
 */
class WP_Kaliedo_Rendered_Images_Test extends WP_UnitTestCase {

	/**
	 * The editor can mark attachments, so the meta key is registered for them.
	 */
	public function test_render_meta_is_registered_for_attachments() {
		$this->assertTrue( registered_meta_key_exists( 'post', Rendered_Images::META_KEY, 'attachment' ) );
	}
}
