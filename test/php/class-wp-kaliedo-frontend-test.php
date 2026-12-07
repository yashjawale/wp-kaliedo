<?php
/**
 * Tests that the front end swaps the CSS effect for the rendered image.
 *
 * @package wp-kaliedo
 */

/**
 * Front end tests. The files are faked, as the browser draws them.
 */
class WP_Kaliedo_Frontend_Test extends WP_UnitTestCase {

	use WP_Kaliedo_Test_Images;

	/**
	 * Cleans up options and files.
	 */
	public function tear_down() {
		delete_option( 'wp_kaliedo_render_image' );
		$this->delete_drawn_files();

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
	 * With the option off, the block keeps its CSS markup.
	 */
	public function test_css_is_kept_when_the_option_is_off() {
		$attrs = array(
			'backdrop' => 'image',
			'mediaId'  => $this->create_image_attachment(),
		);
		$this->fake_drawn_files( $this->get_attrs( $attrs ) );

		$html = do_blocks( $this->get_block_markup( $attrs ) );

		$this->assertStringContainsString( '__background', $html );
		$this->assertStringContainsString( '__filter', $html );
		$this->assertStringNotContainsString( '<img', $html );
	}

	/**
	 * With the option on but no files yet, the CSS stays.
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
		$this->fake_drawn_files( $this->get_attrs( $attrs ) );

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
	 * Images the browser made as JPEG, because it cannot make WebP, are used as well.
	 */
	public function test_jpeg_images_are_used() {
		update_option( 'wp_kaliedo_render_image', true );
		$attrs = array(
			'backdrop' => 'image',
			'mediaId'  => $this->create_image_attachment(),
		);
		$this->fake_drawn_files( $this->get_attrs( $attrs ), 'jpg' );

		$tags = new WP_HTML_Tag_Processor( do_blocks( $this->get_block_markup( $attrs ) ) );
		$tags->next_tag( 'img' );

		$this->assertStringEndsWith( '-1440.jpg', $tags->get_attribute( 'src' ) );
		$this->assertStringContainsString( '-480.jpg 480w', $tags->get_attribute( 'srcset' ) );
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
		$this->fake_drawn_files( $this->get_attrs( $attrs ) );

		$tags = new WP_HTML_Tag_Processor( do_blocks( $this->get_block_markup( $attrs ) ) );
		$tags->next_tag( 'img' );

		$this->assertSame( '', $tags->get_attribute( 'alt' ) );
		$this->assertStringContainsString( 'wp-block-wp-kaliedo-kaliedo__image--stripes', $tags->get_attribute( 'class' ) );
		$this->assertStringContainsString( '100vw', $tags->get_attribute( 'sizes' ) );
		$this->assertSame( '810', $tags->get_attribute( 'height' ) );
	}

	/**
	 * A block with a built-in pattern shows its image once it has been drawn, and CSS until then.
	 */
	public function test_pattern_blocks_use_their_image_once_drawn() {
		update_option( 'wp_kaliedo_render_image', true );
		$attrs = array( 'backdrop' => 'aurora' );

		$this->assertStringNotContainsString( '<img', do_blocks( $this->get_block_markup( $attrs ) ) );

		$this->fake_drawn_files( $this->get_attrs( $attrs ) );
		$html = do_blocks( $this->get_block_markup( $attrs ) );

		$this->assertStringContainsString( '/wp-kaliedo/patterns/', $html );
		$this->assertStringNotContainsString( '__background', $html );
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
		$this->fake_drawn_files( $this->get_attrs( $attrs ) );

		$tags = new WP_HTML_Tag_Processor( do_blocks( $this->get_block_markup( $attrs ) ) );
		$tags->next_tag( 'img' );

		$this->assertNull( $tags->get_attribute( 'loading' ) );
		$this->assertNull( $tags->get_attribute( 'decoding' ) );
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
		$this->fake_drawn_files( $this->get_attrs( $attrs ) );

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
