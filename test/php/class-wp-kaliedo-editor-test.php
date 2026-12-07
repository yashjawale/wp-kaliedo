<?php
/**
 * Tests what the block editor gets from PHP.
 *
 * @package wp-kaliedo
 */

/**
 * Editor tests.
 */
class WP_Kaliedo_Editor_Test extends WP_UnitTestCase {

	/**
	 * The editor script is told the address of the built worker.
	 */
	public function test_editor_script_gets_the_address_of_the_render_worker() {
		wp_kaliedo_set_render_worker_url();

		$inline = implode( "\n", (array) wp_scripts()->get_data( 'wp-kaliedo-kaliedo-blocks', 'before' ) );

		$this->assertStringContainsString( 'window.wpKaliedoRenderWorkerUrl = ', $inline );
		$this->assertStringContainsString( 'render-worker.min.js?ver=', $inline );
		$this->assertFileExists( dirname( __DIR__, 2 ) . '/build/modules/kaliedo-blocks/render-worker.min.js' );
		$this->assertSame( 10, has_action( 'enqueue_block_editor_assets', 'wp_kaliedo_set_render_worker_url' ) );
	}
}
