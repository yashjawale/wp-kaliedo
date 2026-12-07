<?php
/**
 * Tests how the rendered images are stored and found.
 *
 * @package wp-kaliedo
 */

/**
 * Storage tests. The ones that need an image in the media library need GD to make it.
 */
class WP_Kaliedo_Images_Test extends WP_UnitTestCase {

	use WP_Kaliedo_Test_Images;

	/**
	 * Cleans up the stored files.
	 */
	public function tear_down() {
		$this->delete_drawn_files();

		parent::tear_down();
	}

	/**
	 * The editor draws these widths: capture.tsx has the same list.
	 */
	public function test_image_widths_match_the_editor() {
		$capture = file_get_contents( dirname( __DIR__, 2 ) . '/packages/kaliedo-blocks/src/kaliedo/render/capture.tsx' ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- Reads a local file.

		$this->assertSame( 1, preg_match( '/IMAGE_WIDTHS = \[\s*([\d,\s]+)\]/', $capture, $matches ) );
		$this->assertSame( wp_kaliedo_image_widths(), array_map( 'intval', array_filter( array_map( 'trim', explode( ',', $matches[1] ) ) ) ) );
	}

	/**
	 * Every attribute in block.json is either drawn or deliberately not. A new attribute fails
	 * this test until it is sorted, so it cannot be left out of the hash by accident.
	 */
	public function test_every_block_attribute_is_sorted_into_drawn_or_not() {
		$block_json = wp_json_file_decode( dirname( __DIR__, 2 ) . '/packages/kaliedo-blocks/src/kaliedo/block.json', array( 'associative' => true ) );
		$attributes = array_keys( $block_json['attributes'] );

		// The picture does not depend on these: the image comes from mediaId, and the rest is not drawn.
		$not_drawn = array( 'url', 'alt' );
		$drawn     = wp_kaliedo_picture_attr_names();

		$this->assertSame( array(), array_values( array_diff( $attributes, $drawn, $not_drawn ) ), 'These attributes are in neither list.' );
		$this->assertSame( array(), array_values( array_diff( $drawn, $attributes ) ), 'These drawn attributes are not in block.json.' );
	}

	/**
	 * Images are used once every size is there.
	 */
	public function test_get_images_needs_a_complete_set() {
		$attrs = $this->get_attrs( array( 'mediaId' => $this->create_image_attachment() ) );

		$this->assertNull( wp_kaliedo_get_images( $attrs ) );

		$this->fake_drawn_files( $attrs );
		$images = wp_kaliedo_get_images( $attrs );

		$this->assertStringEndsWith( '-1440.webp', $images[1440] );
		$this->assertSame( 1440, $images['height'] );

		wp_delete_file( wp_kaliedo_get_target( $attrs )['paths'][960] );
		$this->assertNull( wp_kaliedo_get_images( $attrs ), 'An incomplete set is not used.' );
	}

	/**
	 * The files of an image are in a folder of their own, which is removed with the image.
	 */
	public function test_drawn_files_are_removed_with_the_image() {
		$id    = $this->create_image_attachment();
		$attrs = $this->get_attrs( array( 'mediaId' => $id ) );

		$this->fake_drawn_files( $attrs );

		$dir = wp_kaliedo_get_directory( $id );
		$this->assertCount( 3, glob( "$dir/*" ) );

		wp_delete_attachment( $id, true );

		$this->assertDirectoryDoesNotExist( $dir );
	}
}
