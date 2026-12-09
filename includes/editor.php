<?php
/**
 * What the script that makes the images needs from PHP.
 *
 * @package wp-kaliedo
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Tells the script where the block's stylesheet is. Images are made from it, and the
 * editor does not have it in a place the script can read.
 */
function wp_kaliedo_set_style_url() {
	$style = wp_styles()->query( 'wp-kaliedo-kaliedo-blocks' );
	$src   = $style->src;

	// Right-to-left sites load a mirrored stylesheet, so the images have to be made from it.
	if ( is_rtl() ) {
		$suffix = $style->extra['suffix'] ?? '';
		$src    = str_replace( "$suffix.css", "-rtl$suffix.css", $src );
	}

	wp_add_inline_script(
		'wp-kaliedo-kaliedo-blocks',
		'window.wpKaliedoStyleUrl = ' . wp_json_encode( add_query_arg( 'ver', $style->ver, $src ) ) . ';',
		'before'
	);
}
add_action( 'enqueue_block_editor_assets', 'wp_kaliedo_set_style_url' );
