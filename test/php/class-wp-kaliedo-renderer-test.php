<?php
/**
 * Tests drawing the Kaliedo effect and caching the files.
 *
 * @package wp-kaliedo
 */

/**
 * Renderer tests. The ones that draw need GD.
 */
class WP_Kaliedo_Renderer_Test extends WP_UnitTestCase {

	use WP_Kaliedo_Test_Images;

	/**
	 * Gets block attributes as the block has them, with defaults filled in.
	 *
	 * @param array $attrs Attributes that differ from the defaults.
	 * @return array Attributes.
	 */
	private function get_attrs( $attrs = array() ) {
		$block_type = WP_Block_Type_Registry::get_instance()->get_registered( 'wp-kaliedo/kaliedo' );

		// Blocks use an image unless they say otherwise, which is what gets drawn.
		return $block_type->prepare_attributes_for_render( $attrs + array( 'backdrop' => 'image' ) );
	}

	/**
	 * Cleans up files and scheduled events.
	 */
	public function tear_down() {
		$this->delete_drawn_files();
		wp_unschedule_hook( WP_KALIEDO_DRAW_HOOK );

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
	 * Radial images are square and the other patterns are 16:9.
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
	 * The srcset widths grow, so the largest is the one that gets drawn.
	 */
	public function test_image_widths_are_ascending() {
		$widths = wp_kaliedo_image_widths();

		$sorted = $widths;
		sort( $sorted );

		$this->assertSame( $sorted, $widths );
	}

	/**
	 * Unset or invalid tints use the defaults of style.scss, and short hex colors work.
	 */
	public function test_tints_fall_back_to_the_defaults() {
		$tints = wp_kaliedo_get_tints(
			array(
				'tint1' => '#fff',
				'tint2' => '#00ff00',
				'tint3' => 'not a color',
			)
		);

		$this->assertEquals( array( 1, 1, 1 ), $tints[0] );
		$this->assertEquals( array( 0, 1, 0 ), $tints[1] );
		$this->assertEqualsWithDelta( 0xff / 255, $tints[2][0], 0.001, 'An invalid color uses the default tint 3, #ffd42a.' );
		$this->assertEqualsWithDelta( 0x10 / 255, $tints[3][0], 0.001, 'An unset color uses the default tint 4, #100604.' );
	}

	/**
	 * Only attributes that change the picture are passed on to the cron event and the hash.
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
	 * Files are named after what is drawn, so a change never reuses an old file.
	 */
	public function test_target_changes_with_the_picture() {
		$id     = $this->create_image_attachment();
		$radial = wp_kaliedo_get_target( $this->get_attrs( array( 'mediaId' => $id ) ) );
		$same   = wp_kaliedo_get_target( $this->get_attrs( array( 'mediaId' => $id ) ) );
		$tinted = wp_kaliedo_get_target(
			$this->get_attrs(
				array(
					'mediaId' => $id,
					'tint1'   => '#abcdef',
				)
			)
		);
		$alt    = wp_kaliedo_get_target(
			$this->get_attrs(
				array(
					'mediaId' => $id,
					'alt'     => 'Another description',
				)
			)
		);

		$this->assertSame( $radial['hash'], $same['hash'] );
		$this->assertNotSame( $radial['hash'], $tinted['hash'] );
		$this->assertSame( $radial['hash'], $alt['hash'], 'The alternative text does not change the picture.' );
		$this->assertSame( wp_kaliedo_image_widths(), array_keys( $radial['paths'] ) );
		$this->assertStringContainsString( "/wp-kaliedo/$id/" . $radial['hash'] . '-480.' . wp_kaliedo_image_extension(), $radial['urls'][480] );
	}

	/**
	 * There is nothing to draw without an image from the media library.
	 */
	public function test_images_need_a_media_library_image() {
		$this->assertNull( wp_kaliedo_get_images( $this->get_attrs() ) );
		$this->assertNull( wp_kaliedo_get_images( $this->get_attrs( array( 'mediaId' => 999999 ) ) ) );
		$this->assertSame( 0, $this->count_draw_events() );
	}

	/**
	 * Provides patterns, to check that each one draws at the right size.
	 *
	 * @return array[] Pattern and whether stripes are mirrored.
	 */
	public function provide_patterns() {
		return array(
			'radial'              => array( 'radial', false ),
			'vertical'            => array( 'vertical', false ),
			'horizontal mirrored' => array( 'horizontal', true ),
			'slanted mirrored'    => array( 'slanted', true ),
		);
	}

	/**
	 * Every pattern draws an image of the expected size.
	 *
	 * @dataProvider provide_patterns
	 *
	 * @param string $pattern  Pattern.
	 * @param bool   $mirrored Whether stripes are mirrored.
	 */
	public function test_draw_makes_an_image_of_the_expected_size( $pattern, $mirrored ) {
		$this->require_gd();

		$attrs = $this->get_attrs(
			array(
				'pattern'  => $pattern,
				'mirrored' => $mirrored,
			)
		);
		$image = wp_kaliedo_draw( $this->make_gradient_image(), $attrs, 96 );

		$this->assertSame( 96, imagesx( $image ) );
		$this->assertSame( wp_kaliedo_image_height( $attrs, 96 ), imagesy( $image ) );
	}

	/**
	 * Every attribute in block.json is either drawn or deliberately not. A new attribute fails
	 * this test until it is sorted, so it cannot be left out of the hash by accident.
	 */
	public function test_every_block_attribute_is_sorted_into_drawn_or_not() {
		$block_json = wp_json_file_decode( dirname( __DIR__, 2 ) . '/packages/kaliedo-blocks/src/kaliedo/block.json', array( 'associative' => true ) );
		$attributes = array_keys( $block_json['attributes'] );

		// The picture does not depend on these: the image comes from mediaId, and the rest is not drawn.
		$not_drawn = array( 'backdrop', 'url', 'alt', 'glassStrength' );
		$drawn     = wp_kaliedo_picture_attr_names();

		$this->assertSame( array(), array_values( array_diff( $attributes, $drawn, $not_drawn ) ), 'These attributes are in neither list.' );
		$this->assertSame( array(), array_values( array_diff( $drawn, $attributes ) ), 'These drawn attributes are not in block.json.' );
	}

	/**
	 * Files from an older renderer are never reused, because the version follows the renderer file.
	 */
	public function test_renderer_version_follows_the_renderer_file() {
		$this->assertSame( md5_file( dirname( __DIR__, 2 ) . '/includes/renderer.php' ), wp_kaliedo_renderer_version() );
	}

	/**
	 * The built-in patterns are CSS gradients, so they are never replaced by a photo, even if the block still has an image.
	 */
	public function test_pattern_backdrops_are_not_drawn() {
		$this->require_gd();

		$id = $this->create_image_attachment();

		foreach ( array( 'aurora', 'ripples', 'rings', 'dots', 'checks' ) as $backdrop ) {
			$this->assertNull(
				wp_kaliedo_get_images(
					$this->get_attrs(
						array(
							'backdrop' => $backdrop,
							'mediaId'  => $id,
						)
					)
				),
				$backdrop
			);
		}

		$this->assertSame( 0, $this->count_draw_events() );
	}

	/**
	 * The files of an image are in a folder of their own, which is removed with the image.
	 */
	public function test_drawn_files_are_removed_with_the_image() {
		$this->require_gd();

		$id    = $this->create_image_attachment();
		$attrs = $this->get_attrs(
			array(
				'mediaId' => $id,
				'pattern' => 'vertical',
			)
		);

		wp_kaliedo_get_images( $attrs );
		wp_kaliedo_run_draw_job( wp_kaliedo_picture_attrs( $attrs ) );

		$dir = wp_kaliedo_get_directory( $id );
		$this->assertCount( 3, glob( "$dir/*" ) );

		wp_delete_attachment( $id, true );

		$this->assertDirectoryDoesNotExist( $dir );
	}

	/**
	 * Every pattern has more than one color. This catches an empty or flat picture, such as an inverted slice or stripe index, that a size check would not.
	 *
	 * @dataProvider provide_patterns
	 *
	 * @param string $pattern  Pattern.
	 * @param bool   $mirrored Whether stripes are mirrored.
	 */
	public function test_draw_is_not_flat( $pattern, $mirrored ) {
		$this->require_gd();

		$attrs  = $this->get_attrs(
			array(
				'pattern'  => $pattern,
				'mirrored' => $mirrored,
			)
		);
		$image  = wp_kaliedo_draw( $this->make_gradient_image(), $attrs, 96 );
		$height = imagesy( $image );
		$colors = array();

		for ( $y = 0; $y < $height; $y += 4 ) {
			for ( $x = 0; $x < 96; $x += 4 ) {
				$colors[ imagecolorat( $image, $x, $y ) ] = true;
			}
		}

		$this->assertGreaterThan( 20, count( $colors ) );
	}

	/**
	 * The radial pattern is a twelve-sided shape. Outside it, the block shows tint 4.
	 */
	public function test_radial_corners_are_filled_with_tint_4() {
		$this->require_gd();

		$attrs = $this->get_attrs(
			array(
				'ripple' => false,
				'tint4'  => '#123456',
			)
		);
		$image = wp_kaliedo_draw( $this->make_gradient_image(), $attrs, 96 );

		$this->assertSame( 0x123456, imagecolorat( $image, 0, 0 ) );
		$this->assertSame( 0x123456, imagecolorat( $image, 95, 95 ) );
		$this->assertNotSame( 0x123456, imagecolorat( $image, 48, 48 ), 'The middle shows the picture.' );
	}

	/**
	 * Every other slice is mirrored, so the picture carries on across the seam between two slices.
	 */
	public function test_radial_slices_meet_without_a_jump() {
		$this->require_gd();

		$attrs  = $this->get_attrs( array( 'ripple' => false ) );
		$image  = wp_kaliedo_draw( $this->make_gradient_image(), $attrs, 96 );
		$centre = 47.5;

		// Two points on either side of the seam at 15 degrees clockwise from up, as far from it as each other.
		$before = imagecolorat( $image, (int) round( $centre + 40 * sin( deg2rad( 12 ) ) ), (int) round( $centre - 40 * cos( deg2rad( 12 ) ) ) );
		$after  = imagecolorat( $image, (int) round( $centre + 40 * sin( deg2rad( 18 ) ) ), (int) round( $centre - 40 * cos( deg2rad( 18 ) ) ) );

		// The source fades from red to blue, so a missing mirror would show as a jump in red of well over 15.
		$this->assertLessThan( 15, abs( ( ( $before >> 16 ) & 255 ) - ( ( $after >> 16 ) & 255 ) ) );
	}

	/**
	 * Drawing the same thing twice gives the same pixels, so the files of one block match across sizes and runs.
	 */
	public function test_draw_is_repeatable() {
		$this->require_gd();

		$attrs  = $this->get_attrs( array( 'pattern' => 'vertical' ) );
		$source = $this->make_gradient_image();
		$first  = wp_kaliedo_draw( $source, $attrs, 96 );
		$second = wp_kaliedo_draw( $source, $attrs, 96 );

		for ( $x = 0; $x < 96; $x += 7 ) {
			$this->assertSame( imagecolorat( $first, $x, 20 ), imagecolorat( $second, $x, 20 ) );
		}
	}

	/**
	 * Counts the pixels that differ between two images of the same size.
	 *
	 * @param GdImage $a First image.
	 * @param GdImage $b Second image.
	 * @return int Number of pixels that differ.
	 */
	private function count_differences( $a, $b ) {
		$differences = 0;
		$width       = imagesx( $a );
		$height      = imagesy( $a );

		for ( $y = 0; $y < $height; $y += 3 ) {
			for ( $x = 0; $x < $width; $x += 3 ) {
				$differences += imagecolorat( $a, $x, $y ) === imagecolorat( $b, $x, $y ) ? 0 : 1;
			}
		}

		return $differences;
	}

	/**
	 * Mirroring and the ripple both change the picture.
	 */
	public function test_mirroring_and_ripple_change_the_picture() {
		$this->require_gd();

		$source = $this->make_gradient_image();
		$plain  = wp_kaliedo_draw(
			$source,
			$this->get_attrs(
				array(
					'pattern' => 'vertical',
					'ripple'  => false,
				)
			),
			96
		);
		$mirror = wp_kaliedo_draw(
			$source,
			$this->get_attrs(
				array(
					'pattern'  => 'vertical',
					'ripple'   => false,
					'mirrored' => true,
				)
			),
			96
		);
		$ripple = wp_kaliedo_draw(
			$source,
			$this->get_attrs(
				array(
					'pattern' => 'vertical',
					'ripple'  => true,
				)
			),
			96
		);

		$this->assertGreaterThan( 0, $this->count_differences( $plain, $mirror ) );
		$this->assertGreaterThan( 0, $this->count_differences( $plain, $ripple ) );
	}

	/**
	 * The first view queues one event and keeps using CSS. Asking again does not queue another.
	 */
	public function test_missing_files_queue_one_draw_event() {
		$this->require_gd();

		$attrs   = $this->get_attrs( array( 'mediaId' => $this->create_image_attachment() ) );
		$expects = array( wp_kaliedo_picture_attrs( $attrs ) );

		$this->assertNull( wp_kaliedo_get_images( $attrs ) );
		$this->assertNotFalse( wp_next_scheduled( WP_KALIEDO_DRAW_HOOK, $expects ) );
		$this->assertSame( 1, $this->count_draw_events() );

		wp_unschedule_hook( WP_KALIEDO_DRAW_HOOK );

		$this->assertNull( wp_kaliedo_get_images( $attrs ) );
		$this->assertSame( 0, $this->count_draw_events(), 'The transient stops it from being queued twice.' );
	}

	/**
	 * The draw event writes every file, and then the images are served. No temporary files are left.
	 */
	public function test_draw_job_writes_the_files() {
		$this->require_gd();

		$attrs  = $this->get_attrs(
			array(
				'mediaId' => $this->create_image_attachment(),
				'pattern' => 'vertical',
			)
		);
		$target = wp_kaliedo_get_target( $attrs );

		wp_kaliedo_get_images( $attrs );
		wp_kaliedo_run_draw_job( wp_kaliedo_picture_attrs( $attrs ) );
		$images = wp_kaliedo_get_images( $attrs );

		$this->assertSame( wp_kaliedo_image_widths(), array_keys( array_diff_key( $images, array( 'height' => 1 ) ) ) );
		$this->assertSame( 810, $images['height'] );
		$this->assertSame( array(), glob( dirname( $target['paths'][480] ) . '/*.tmp' ) );

		foreach ( $target['paths'] as $width => $path ) {
			$info = getimagesize( $path );

			$this->assertSame( $width, $info[0], "The $width px file has that width." );
			$this->assertSame( 'webp' === wp_kaliedo_image_extension() ? 'image/webp' : 'image/jpeg', $info['mime'] );
		}
	}

	/**
	 * A draw that fails is remembered, so it is not tried again on every view.
	 */
	public function test_failed_draw_is_not_retried() {
		$this->require_gd();

		$id    = $this->create_image_attachment();
		$attrs = $this->get_attrs( array( 'mediaId' => $id ) );

		// A file that is not an image: GD cannot draw from it.
		file_put_contents( get_attached_file( $id ), str_repeat( 'x', 4096 ) ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_file_put_contents -- Test fixture in uploads.
		clearstatcache();

		wp_kaliedo_get_images( $attrs );
		wp_kaliedo_run_draw_job( wp_kaliedo_picture_attrs( $attrs ) );
		wp_unschedule_hook( WP_KALIEDO_DRAW_HOOK );

		$target = wp_kaliedo_get_target( $attrs );

		$this->assertSame( 'failed', get_transient( 'wp_kaliedo_' . $target['hash'] ) );
		$this->assertNull( wp_kaliedo_get_images( $attrs ) );
		$this->assertSame( 0, $this->count_draw_events(), 'Nothing is queued for a failed draw.' );
	}

	/**
	 * Small images are drawn from the original, and files that are not images are skipped.
	 */
	public function test_source_file() {
		$id = $this->create_image_attachment();

		$this->assertSame( get_attached_file( $id ), wp_kaliedo_get_source_file( $id ) );

		file_put_contents( get_attached_file( $id ), str_repeat( 'x', 4096 ) ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_file_put_contents -- Test fixture in uploads.

		$this->assertNull( wp_kaliedo_get_source_file( $id ) );
		$this->assertNull( wp_kaliedo_get_source_file( 999999 ) );
	}
}
