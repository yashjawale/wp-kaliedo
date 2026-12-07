<?php
/**
 * What the scripts that make the images need from PHP, in the block editor and on the
 * settings page.
 *
 * @package wp-kaliedo
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Tells the script where the block's stylesheet is. The images are made from it, and
 * neither page has it in a place the script can read.
 */
function wp_kaliedo_set_style_url() {
	$style = wp_styles()->query( 'wp-kaliedo-kaliedo-blocks' );

	wp_add_inline_script(
		'wp-kaliedo-kaliedo-blocks',
		'window.wpKaliedoStyleUrl = ' . wp_json_encode( add_query_arg( 'ver', $style->ver, $style->src ) ) . ';',
		'before'
	);
}
add_action( 'enqueue_block_editor_assets', 'wp_kaliedo_set_style_url' );
