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
	 * Attributes that are left out of the post content get their defaults from block.json.
	 */
	public function test_kaliedo_block_attributes_have_defaults() {
		$block_type = WP_Block_Type_Registry::get_instance()->get_registered( 'wp-kaliedo/kaliedo' );

		$this->assertNotNull( $block_type, 'Run "npm run build" first: the plugin registers blocks from the build.' );
		$this->assertSame( 'radial', $block_type->attributes['pattern']['default'] );
		$this->assertTrue( $block_type->attributes['ripple']['default'] );
		$this->assertSame( 'aurora', $block_type->attributes['backdrop']['default'] );
	}
}
