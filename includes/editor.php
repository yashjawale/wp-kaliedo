<?php
/**
 * What the scripts that draw images need from PHP, in the block editor and on the
 * settings page.
 *
 * @package wp-kaliedo
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Tells the script where the worker that draws the images is. A worker is
 * started from its address, so it cannot be a dependency of the script.
 */
function wp_kaliedo_set_render_worker_url() {
	$path  = 'build/modules/kaliedo-blocks/render-worker.min';
	$asset = require dirname( __DIR__ ) . "/{$path}.asset.php";
	$url   = add_query_arg( 'ver', $asset['version'], plugins_url( "{$path}.js", __DIR__ ) );

	wp_add_inline_script(
		'wp-kaliedo-kaliedo-blocks',
		'window.wpKaliedoRenderWorkerUrl = ' . wp_json_encode( $url ) . ';',
		'before'
	);
}
add_action( 'enqueue_block_editor_assets', 'wp_kaliedo_set_render_worker_url' );
