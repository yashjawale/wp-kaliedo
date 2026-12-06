<?php
/**
 * Tests that the front end swaps the CSS effect for the rendered image.
 *
 * @package wp-kaliedo
 */

/**
 * Front end tests. The files are faked, so nothing is drawn here.
 */
class WP_Kaliedo_Frontend_Test extends WP_UnitTestCase {

	use WP_Kaliedo_Test_Images;

	/**
	 * Cleans up options, files and scheduled events.
	 */
	public function tear_down() {
		delete_option( 'wp_kaliedo_render_image' );
		$this->delete_drawn_files();
		wp_unschedule_hook( WP_KALIEDO_DRAW_HOOK );

		parent::tear_down();
	}

	/**
	 * Builds the saved markup of a block, as the save function of the block writes it.
	 *
	 * @param array $attrs Block attributes that differ from the defaults.
	 * @return string Post content with the block.
	 */
	private function get_block_markup( $attrs ) {
		$class = 'wp-block-wp-kaliedo-kaliedo';
		$json  = wp_json_encode( $attrs );

		return "<!-- wp:wp-kaliedo/kaliedo $json -->"
			. "<div class=\"$class\" style=\"--kaliedo-position:50% 50%\">"
			. "<svg class=\"{$class}__filter\" aria-hidden=\"true\"><filter id=\"wp-kaliedo-ripple\"></filter></svg>"
			. "<div class=\"{$class}__background {$class}__background--radial\" aria-hidden=\"true\"><span class=\"{$class}__facet\"></span><span class=\"{$class}__facet\"></span></div>"
			. "<div class=\"{$class}__content\"><!-- wp:paragraph --><p>Inside the block</p><!-- /wp:paragraph --></div>"
			. '</div>'
			. '<!-- /wp:wp-kaliedo/kaliedo -->';
	}

	/**
	 * Pretends the files of a block have been drawn.
	 *
	 * @param array $attrs Block attributes that differ from the defaults.
	 */
	private function fake_drawn_files( $attrs ) {
		$block_type = WP_Block_Type_Registry::get_instance()->get_registered( 'wp-kaliedo/kaliedo' );
		$target     = wp_kaliedo_get_target( $block_type->prepare_attributes_for_render( $attrs ) );

		wp_mkdir_p( dirname( $target['paths'][480] ) );
		foreach ( $target['paths'] as $path ) {
			touch( $path ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_touch -- Test fixture in uploads.
		}
	}

	/**
	 * With the option off, the block keeps its CSS markup.
	 */
	public function test_css_is_kept_when_the_option_is_off() {
		$attrs = array(
			'backdrop' => 'image',
			'mediaId'  => $this->create_image_attachment(),
		);
		$this->fake_drawn_files( $attrs );

		$html = do_blocks( $this->get_block_markup( $attrs ) );

		$this->assertStringContainsString( '__background', $html );
		$this->assertStringContainsString( '__filter', $html );
		$this->assertStringNotContainsString( '<img', $html );
	}

	/**
	 * With the option on but no files yet, the CSS stays and the draw is queued.
	 */
	public function test_css_is_kept_until_the_files_exist() {
		update_option( 'wp_kaliedo_render_image', true );
		$attrs = array(
			'backdrop' => 'image',
			'mediaId'  => $this->create_image_attachment(),
		);

		$html = do_blocks( $this->get_block_markup( $attrs ) );

		$this->assertStringContainsString( '__background', $html );
		$this->assertStringNotContainsString( '<img', $html );
		$this->assertSame( 1, $this->count_draw_events() );
	}

	/**
	 * Blocks that do not use a media library image keep their CSS.
	 */
	public function test_css_is_kept_without_a_media_library_image() {
		update_option( 'wp_kaliedo_render_image', true );

		$html = do_blocks(
			$this->get_block_markup(
				array(
					'backdrop' => 'image',
					'url'      => 'https://example.com/image.jpg',
				)
			)
		);

		$this->assertStringContainsString( '__background', $html );
		$this->assertStringNotContainsString( '<img', $html );
		$this->assertSame( 0, $this->count_draw_events() );
	}

	/**
	 * With the option on and the files drawn, the background becomes an image with a srcset.
	 */
	public function test_background_is_replaced_by_an_image_with_srcset() {
		update_option( 'wp_kaliedo_render_image', true );
		$attrs = array(
			'backdrop' => 'image',
			'mediaId'  => $this->create_image_attachment(),
			'alt'      => 'A "quoted" description',
		);
		$this->fake_drawn_files( $attrs );

		$html = do_blocks( $this->get_block_markup( $attrs ) );
		$tags = new WP_HTML_Tag_Processor( $html );
		$tags->next_tag( 'img' );

		$this->assertStringNotContainsString( '__background', $html );
		$this->assertStringNotContainsString( '__filter', $html );
		$this->assertStringNotContainsString( '__facet', $html );
		$this->assertStringContainsString( 'Inside the block</p>', $html );

		$this->assertStringContainsString( 'wp-block-wp-kaliedo-kaliedo__image--radial', $tags->get_attribute( 'class' ) );
		$this->assertSame( 'A "quoted" description', $tags->get_attribute( 'alt' ) );
		$this->assertSame( '1440', $tags->get_attribute( 'width' ) );
		$this->assertSame( '1440', $tags->get_attribute( 'height' ) );
		$this->assertStringContainsString( '120vw', $tags->get_attribute( 'sizes' ) );
		$this->assertMatchesRegularExpression( '#/wp-kaliedo/\d+/\w+-1440\.(webp|jpg)$#', $tags->get_attribute( 'src' ) );
		$this->assertMatchesRegularExpression( '#-480\.(webp|jpg) 480w, .+-960\.(webp|jpg) 960w, .+-1440\.(webp|jpg) 1440w$#', $tags->get_attribute( 'srcset' ) );
	}

	/**
	 * An image without alternative text is marked as decoration, and stripes use the full block width.
	 */
	public function test_stripes_image_without_alt_is_decorative() {
		update_option( 'wp_kaliedo_render_image', true );
		$attrs = array(
			'backdrop' => 'image',
			'mediaId'  => $this->create_image_attachment(),
			'pattern'  => 'vertical',
		);
		$this->fake_drawn_files( $attrs );

		$tags = new WP_HTML_Tag_Processor( do_blocks( $this->get_block_markup( $attrs ) ) );
		$tags->next_tag( 'img' );

		$this->assertSame( '', $tags->get_attribute( 'alt' ) );
		$this->assertStringContainsString( 'wp-block-wp-kaliedo-kaliedo__image--stripes', $tags->get_attribute( 'class' ) );
		$this->assertStringContainsString( '100vw', $tags->get_attribute( 'sizes' ) );
		$this->assertSame( '810', $tags->get_attribute( 'height' ) );
	}

	/**
	 * A block that uses a built-in pattern keeps its CSS, even if it still has an image.
	 */
	public function test_css_is_kept_for_pattern_backdrops() {
		update_option( 'wp_kaliedo_render_image', true );

		$html = do_blocks(
			$this->get_block_markup(
				array(
					'backdrop' => 'aurora',
					'mediaId'  => $this->create_image_attachment(),
				)
			)
		);

		$this->assertStringContainsString( '__background', $html );
		$this->assertStringNotContainsString( '<img', $html );
		$this->assertSame( 0, $this->count_draw_events() );
	}

	/**
	 * The image has no loading attribute of its own, so WordPress can leave the first ones eager.
	 */
	public function test_image_leaves_loading_to_wordpress() {
		update_option( 'wp_kaliedo_render_image', true );
		$attrs = array(
			'backdrop' => 'image',
			'mediaId'  => $this->create_image_attachment(),
		);
		$this->fake_drawn_files( $attrs );

		$tags = new WP_HTML_Tag_Processor( do_blocks( $this->get_block_markup( $attrs ) ) );
		$tags->next_tag( 'img' );

		$this->assertNull( $tags->get_attribute( 'loading' ) );
		$this->assertNull( $tags->get_attribute( 'decoding' ) );
	}

	/**
	 * Provides posts, and how many draw events saving each should queue.
	 *
	 * @return array[] Description, option, status, backdrop, nested, expected events.
	 */
	public function provide_saved_posts() {
		return array(
			'published with an image'     => array( true, 'publish', 'image', false, 1 ),
			'block nested in another one' => array( true, 'publish', 'image', true, 1 ),
			'option is off'               => array( false, 'publish', 'image', false, 0 ),
			'draft'                       => array( true, 'draft', 'image', false, 0 ),
			'built-in pattern'            => array( true, 'publish', 'ripples', false, 0 ),
		);
	}

	/**
	 * Saving a published post starts drawing its images, so visitors do not have to trigger it.
	 *
	 * @dataProvider provide_saved_posts
	 *
	 * @param bool   $option   Whether "Render image" is on.
	 * @param string $status   Post status.
	 * @param string $backdrop Backdrop of the block.
	 * @param bool   $nested   Whether the block is inside a group.
	 * @param int    $expected Number of events that should be queued.
	 */
	public function test_saving_a_post_queues_its_images( $option, $status, $backdrop, $nested, $expected ) {
		update_option( 'wp_kaliedo_render_image', $option );

		$markup = $this->get_block_markup(
			array(
				'backdrop' => $backdrop,
				'mediaId'  => $this->create_image_attachment(),
			)
		);
		if ( $nested ) {
			$markup = '<!-- wp:group --><div class="wp-block-group">' . $markup . '</div><!-- /wp:group -->';
		}

		self::factory()->post->create(
			array(
				'post_status'  => $status,
				'post_content' => $markup,
			)
		);

		$this->assertSame( $expected, $this->count_draw_events() );
	}

	/**
	 * Markup the filter does not recognize is left alone, instead of losing the background.
	 */
	public function test_unknown_markup_is_left_alone() {
		update_option( 'wp_kaliedo_render_image', true );
		$attrs = array(
			'backdrop' => 'image',
			'mediaId'  => $this->create_image_attachment(),
		);
		$this->fake_drawn_files( $attrs );

		$block = array(
			'blockName' => 'wp-kaliedo/kaliedo',
			'attrs'     => $attrs,
		);
		// It has the SVG filter but no background, so removing the filter would break the CSS version.
		$html = '<div class="wp-block-wp-kaliedo-kaliedo"><svg class="wp-block-wp-kaliedo-kaliedo__filter"></svg><p>Something else</p></div>';

		// Developers are told, instead of the setting silently doing nothing.
		$notices = array();
		set_error_handler( // phpcs:ignore WordPress.PHP.DevelopmentFunctions.prevent_path_disclosure_set_error_handler, WordPress.PHP.DevelopmentFunctions.error_log_set_error_handler -- Collects the notice the filter raises, to check it.
			static function ( $number, $message ) use ( &$notices ) {
				$notices[] = $message;
				return true;
			},
			E_USER_NOTICE
		);
		$result = wp_kaliedo_render_block_image( $html, $block );
		restore_error_handler();

		$this->assertSame( $html, $result );
		$this->assertCount( WP_DEBUG ? 1 : 0, $notices );
	}
}
