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

	/**
	 * The editor can store the settings of a featured image, so the meta key is registered too.
	 */
	public function test_attributes_meta_is_registered_for_attachments() {
		$this->assertTrue( registered_meta_key_exists( 'post', Rendered_Images::ATTRIBUTES_META_KEY, 'attachment' ) );
	}

	/**
	 * Provides settings and what is stored of them.
	 *
	 * @return array[] Name, the value that is sent, and whether it is kept.
	 */
	public function provide_attributes() {
		return array(
			'an object' => array( '{"pattern":"radial"}', true ),
			'a list'    => array( '[1,2]', false ),
			'a number'  => array( '5', false ),
			'not JSON'  => array( 'pattern=radial', false ),
			'too long'  => array( '{"url":"' . str_repeat( 'a', Rendered_Images::ATTRIBUTES_MAX_LENGTH ) . '"}', false ),
		);
	}

	/**
	 * Only a JSON object of a reasonable size is stored.
	 *
	 * @dataProvider provide_attributes
	 *
	 * @param string $value The value that is sent.
	 * @param bool   $kept  Whether it is stored as it is.
	 */
	public function test_attributes_are_sanitized( $value, $kept ) {
		$id = self::factory()->attachment->create_object( '2026/12/render.jpg', 0, array( 'post_mime_type' => 'image/jpeg' ) );

		update_post_meta( $id, Rendered_Images::ATTRIBUTES_META_KEY, $value );

		$this->assertSame( $kept ? $value : '', get_post_meta( $id, Rendered_Images::ATTRIBUTES_META_KEY, true ) );
	}
}
