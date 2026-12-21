<?php
/**
 * Tests that the plugin registers its blocks.
 *
 * @package wp-kaliedo
 */

/**
 * Block registration tests. They need the plugin to be built first.
 */
class WP_Kaliedo_Blocks_Test extends WP_UnitTestCase {

	/**
	 * The Kaliedo block is registered with its editor script and style.
	 */
	public function test_kaliedo_block_is_registered() {
		$block_type = WP_Block_Type_Registry::get_instance()->get_registered( 'wp-kaliedo/kaliedo' );

		$this->assertNotNull( $block_type, 'Run "npm run build" first: the plugin registers blocks from the build.' );
		$this->assertSame( array( 'wp-kaliedo-kaliedo-blocks' ), $block_type->editor_script_handles );
		$this->assertSame( array( 'wp-kaliedo-kaliedo-blocks' ), $block_type->style_handles );
	}

	/**
	 * The block is listed under a category that the plugin registers, or the inserter would not know it.
	 */
	public function test_kaliedo_block_has_a_registered_category() {
		$block_type = WP_Block_Type_Registry::get_instance()->get_registered( 'wp-kaliedo/kaliedo' );
		$context    = new WP_Block_Editor_Context( array( 'name' => 'core/edit-post' ) );
		$slugs      = wp_list_pluck( get_block_categories( $context ), 'slug' );

		$this->assertNotNull( $block_type, 'Run "npm run build" first: the plugin registers blocks from the build.' );
		$this->assertSame( 'wp-kaliedo', $block_type->category );
		$this->assertContains( $block_type->category, $slugs );
	}

	/**
	 * The blocks script loads its translations from the plugin's text domain, not WordPress's.
	 */
	public function test_blocks_script_uses_the_plugin_text_domain() {
		$script = wp_scripts()->query( 'wp-kaliedo-kaliedo-blocks' );

		$this->assertNotFalse( $script, 'Run "npm run build" first: wp-build registers the script.' );
		$this->assertSame( 'wp-kaliedo', $script->textdomain );
	}

	/**
	 * Attributes that are left out of the post content get their defaults from block.json.
	 */
	public function test_kaliedo_block_attributes_have_defaults() {
		$block_type = WP_Block_Type_Registry::get_instance()->get_registered( 'wp-kaliedo/kaliedo' );

		$this->assertNotNull( $block_type, 'Run "npm run build" first: the plugin registers blocks from the build.' );
		$this->assertSame( 'radial', $block_type->attributes['pattern']['default'] );
		$this->assertFalse( $block_type->attributes['ripple']['default'] );
		$this->assertSame( 'aurora', $block_type->attributes['backdrop']['default'] );
	}

	/**
	 * Patterns are saved in the block's style attribute, so users without unfiltered_html must keep them.
	 * WordPress strips data: URLs from it, which is why the patterns are gradients and not SVG images.
	 */
	public function test_pattern_source_survives_for_users_without_unfiltered_html() {
		$author = self::factory()->user->create( array( 'role' => 'author' ) );
		wp_set_current_user( $author );
		kses_init();

		$gradient = 'repeating-conic-gradient(var(--kaliedo-primary) 0 25%, var(--kaliedo-secondary) 0 50%)';
		$content  = wp_filter_post_kses( '<div style="--kaliedo-source:' . $gradient . ';--kaliedo-source-size:64px 64px">x</div>' );

		$this->assertStringContainsString( '--kaliedo-source:' . $gradient, $content );
		$this->assertStringContainsString( '--kaliedo-source-size:64px 64px', $content );

		$content = wp_filter_post_kses( '<div style="--kaliedo-source:url(&quot;data:image/svg+xml,%3Csvg%3E%3C%2Fsvg%3E&quot;)">x</div>' );

		$this->assertStringNotContainsString( '--kaliedo-source', $content );
	}
}
