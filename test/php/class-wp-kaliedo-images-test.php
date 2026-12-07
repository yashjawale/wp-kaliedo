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
	 * Provides patterns and the shape of their images.
	 *
	 * @return array[] Pattern, width and the expected height.
	 */
	public function provide_image_heights() {
		return array(
			'radial is square'       => array( 'radial', 1440, 1440 ),
			'vertical is 16:9'       => array( 'vertical', 1440, 810 ),
			'horizontal is 16:9'     => array( 'horizontal', 960, 540 ),
			'slanted rounds to a px' => array( 'slanted', 100, 56 ),
		);
	}

	/**
	 * Radial images are square and the other patterns are 16:9. The editor draws the same shapes.
	 *
	 * @dataProvider provide_image_heights
	 *
	 * @param string $pattern  Pattern.
	 * @param int    $width    Width in pixels.
	 * @param int    $expected Expected height in pixels.
	 */
	public function test_image_height( $pattern, $width, $expected ) {
		$this->assertSame( $expected, wp_kaliedo_image_height( array( 'pattern' => $pattern ), $width ) );
	}

	/**
	 * The editor draws these widths: draw.ts has the same list.
	 */
	public function test_image_widths_match_the_editor() {
		$draw_ts = file_get_contents( dirname( __DIR__, 2 ) . '/packages/kaliedo-blocks/src/kaliedo/render/draw.ts' ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- Reads a local file.

		$this->assertSame( 1, preg_match( '/IMAGE_WIDTHS = \[\s*([\d,\s]+)\]/', $draw_ts, $matches ) );
		$this->assertSame( wp_kaliedo_image_widths(), array_map( 'intval', array_filter( array_map( 'trim', explode( ',', $matches[1] ) ) ) ) );
	}

	/**
	 * Only attributes that change the picture are used for the hash, in a fixed order, so the same picture always has the same files.
	 */
	public function test_picture_attrs_keeps_only_what_changes_the_picture() {
		$attrs = wp_kaliedo_picture_attrs(
			$this->get_attrs(
				array(
					'mediaId'       => 5,
					'alt'           => 'A description',
					'glassStrength' => 0.9,
					'tint1'         => '#123456',
				)
			)
		);

		$this->assertSame( 5, $attrs['mediaId'] );
		$this->assertSame( '#123456', $attrs['tint1'] );
		$this->assertArrayHasKey( 'pattern', $attrs );
		$this->assertArrayNotHasKey( 'alt', $attrs );
		$this->assertArrayNotHasKey( 'glassStrength', $attrs );
	}

	/**
	 * The same attributes in another order, with the focal point written the other way round, are the same picture.
	 */
	public function test_picture_attrs_ignores_the_order_of_the_attributes() {
		$one = wp_kaliedo_picture_attrs(
			array(
				'tint1'      => '#123456',
				'mediaId'    => 5,
				'focalPoint' => array(
					'y' => 0.25,
					'x' => 0.75,
				),
			)
		);
		$two = wp_kaliedo_picture_attrs(
			array(
				'focalPoint' => array(
					'x' => 0.75,
					'y' => 0.25,
				),
				'mediaId'    => 5,
				'tint1'      => '#123456',
			)
		);

		$this->assertSame( wp_json_encode( $one ), wp_json_encode( $two ) );
	}

	/**
	 * Every attribute in block.json is either drawn or deliberately not. A new attribute fails
	 * this test until it is sorted, so it cannot be left out of the hash by accident.
	 */
	public function test_every_block_attribute_is_sorted_into_drawn_or_not() {
		$block_json = wp_json_file_decode( dirname( __DIR__, 2 ) . '/packages/kaliedo-blocks/src/kaliedo/block.json', array( 'associative' => true ) );
		$attributes = array_keys( $block_json['attributes'] );

		// The picture does not depend on these: the image comes from mediaId, and the rest is not drawn.
		$not_drawn = array( 'url', 'alt', 'glassStrength' );
		$drawn     = wp_kaliedo_picture_attr_names();

		$this->assertSame( array(), array_values( array_diff( $attributes, $drawn, $not_drawn ) ), 'These attributes are in neither list.' );
		$this->assertSame( array(), array_values( array_diff( $drawn, $attributes ) ), 'These drawn attributes are not in block.json.' );
	}

	/**
	 * Files are named after what is drawn, so a change never reuses an old file.
	 */
	public function test_target_changes_with_the_picture() {
		$id     = $this->create_image_attachment();
		$radial = wp_kaliedo_get_target( $this->get_attrs( array( 'mediaId' => $id ) ), 'webp' );
		$same   = wp_kaliedo_get_target( $this->get_attrs( array( 'mediaId' => $id ) ), 'webp' );
		$tinted = wp_kaliedo_get_target(
			$this->get_attrs(
				array(
					'mediaId' => $id,
					'tint1'   => '#abcdef',
				)
			),
			'webp'
		);
		$alt    = wp_kaliedo_get_target(
			$this->get_attrs(
				array(
					'mediaId' => $id,
					'alt'     => 'Another description',
				)
			),
			'webp'
		);
		$jpg    = wp_kaliedo_get_target( $this->get_attrs( array( 'mediaId' => $id ) ), 'jpg' );

		$this->assertSame( $radial['hash'], $same['hash'] );
		$this->assertNotSame( $radial['hash'], $tinted['hash'] );
		$this->assertSame( $radial['hash'], $alt['hash'], 'The alternative text does not change the picture.' );
		$this->assertSame( $radial['hash'], $jpg['hash'], 'The file type is not part of the hash.' );
		$this->assertSame( wp_kaliedo_image_widths(), array_keys( $radial['paths'] ) );
		$this->assertStringContainsString( "/wp-kaliedo/$id/" . $radial['hash'] . '-480.webp', $radial['urls'][480] );
		$this->assertStringEndsWith( '-480.jpg', $jpg['paths'][480] );
	}

	/**
	 * A block that uses an image needs it to be in the media library.
	 */
	public function test_images_need_a_media_library_image() {
		$this->assertNull( wp_kaliedo_get_target( $this->get_attrs(), 'webp' ) );
		$this->assertNull( wp_kaliedo_get_target( $this->get_attrs( array( 'mediaId' => 999999 ) ), 'webp' ) );
		$this->assertNull( wp_kaliedo_get_images( $this->get_attrs() ) );
	}

	/**
	 * Built-in patterns need no image, so they share a folder, with other files for each pattern and tint.
	 */
	public function test_patterns_have_files_of_their_own() {
		$hashes = array();

		foreach ( array( 'aurora', 'ripples', 'rings', 'dots', 'checks' ) as $backdrop ) {
			$target = wp_kaliedo_get_target( $this->get_attrs( array( 'backdrop' => $backdrop ) ), 'webp' );

			$this->assertStringContainsString( '/wp-kaliedo/patterns/', $target['urls'][480] );
			$hashes[] = $target['hash'];
		}

		$tinted   = $this->get_attrs(
			array(
				'backdrop' => 'aurora',
				'tint1'    => '#ffffff',
			)
		);
		$hashes[] = wp_kaliedo_get_target( $tinted, 'webp' )['hash'];

		$this->assertSame( $hashes, array_values( array_unique( $hashes ) ) );
	}

	/**
	 * An image that a pattern block had before does not change its picture.
	 */
	public function test_pattern_blocks_ignore_a_left_over_image() {
		$plain    = $this->get_attrs( array( 'backdrop' => 'dots' ) );
		$left     = $this->get_attrs(
			array(
				'backdrop' => 'dots',
				'mediaId'  => $this->create_image_attachment(),
			)
		);
		$expected = wp_kaliedo_get_target( $plain, 'webp' );

		$this->assertSame( $expected, wp_kaliedo_get_target( $left, 'webp' ) );
	}

	/**
	 * Images are found as WebP, or as JPEG if the browser made those. A set with a file missing is not used.
	 */
	public function test_get_images_finds_a_complete_set_of_either_type() {
		$attrs = $this->get_attrs( array( 'mediaId' => $this->create_image_attachment() ) );

		$this->assertNull( wp_kaliedo_get_images( $attrs ) );

		$this->fake_drawn_files( $attrs, 'jpg' );
		$images = wp_kaliedo_get_images( $attrs );

		$this->assertStringEndsWith( '-1440.jpg', $images[1440] );
		$this->assertSame( 1440, $images['height'] );

		$this->fake_drawn_files( $attrs, 'webp' );
		$this->assertStringEndsWith( '-1440.webp', wp_kaliedo_get_images( $attrs )[1440] );

		$target = wp_kaliedo_get_target( $attrs, 'webp' );
		wp_delete_file( $target['paths'][960] );
		$this->assertStringEndsWith( '-1440.jpg', wp_kaliedo_get_images( $attrs )[1440], 'The incomplete WebP set is skipped.' );
	}

	/**
	 * Saved images are written in full, without temporary files left behind.
	 */
	public function test_save_images_writes_every_file() {
		$attrs  = $this->get_attrs( array( 'mediaId' => $this->create_image_attachment() ) );
		$images = array(
			480  => 'small',
			960  => 'medium',
			1440 => 'large',
		);

		$this->assertTrue( wp_kaliedo_save_images( $attrs, 'webp', $images ) );

		$target = wp_kaliedo_get_target( $attrs, 'webp' );
		foreach ( $images as $width => $data ) {
			$this->assertSame( $data, file_get_contents( $target['paths'][ $width ] ) ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- Reads a local file.
		}
		$this->assertSame( array(), glob( dirname( $target['paths'][480] ) . '/*.tmp' ) );
		$this->assertNotNull( wp_kaliedo_get_images( $attrs ) );
	}

	/**
	 * There is nowhere to save the images of a block whose image is missing.
	 */
	public function test_save_images_needs_an_image_block() {
		$images = array(
			480  => 'a',
			960  => 'b',
			1440 => 'c',
		);

		$this->assertFalse( wp_kaliedo_save_images( $this->get_attrs(), 'webp', $images ) );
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
