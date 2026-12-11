<?php
/**
 * Tells the editor script where the block's stylesheet is, so it can make images from it.
 *
 * @package wp-kaliedo
 */

namespace WP_Kaliedo\Classes\Rendered_Images;

use WP_Kaliedo\Classes\Blocks;
use WP_Kaliedo\Traits\Singleton;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Passes the address of the block's stylesheet to the block editor script.
 */
class Style_Url {

	use Singleton;

	/**
	 * Adds the hooks.
	 *
	 * @return void
	 */
	protected function init() {
		add_action( 'enqueue_block_editor_assets', array( $this, 'set_style_url' ) );
	}

	/**
	 * Tells the script where the block's stylesheet is. Images are made from it, and the
	 * editor does not have it in a place the script can read.
	 *
	 * @return void
	 */
	public function set_style_url() {
		$style = wp_styles()->query( Blocks::SCRIPT_HANDLE );

		// Without the stylesheet, or its address, there is nothing to point the script to.
		if ( ! $style || ! $style->src ) {
			return;
		}

		$src = $style->src;

		// Right-to-left sites load a mirrored stylesheet, so the images have to be made from it.
		if ( is_rtl() ) {
			$suffix = $style->extra['suffix'] ?? '';
			$src    = str_replace( "$suffix.css", "-rtl$suffix.css", $src );
		}

		wp_add_inline_script(
			Blocks::SCRIPT_HANDLE,
			'window.wpKaliedoStyleUrl = ' . wp_json_encode( add_query_arg( 'ver', $style->ver, $src ) ) . ';',
			'before'
		);
	}
}
