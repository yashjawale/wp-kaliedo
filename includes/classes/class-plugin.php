<?php
/**
 * The plugin itself: the one place that lists what it does.
 *
 * @package wp-kaliedo
 */

namespace WP_Kaliedo\Classes;

use WP_Kaliedo\Traits\Singleton;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Starts every feature of the plugin.
 */
class Plugin {

	use Singleton;

	/**
	 * Starts each feature, which adds its own hooks. Add new features here.
	 *
	 * @return void
	 */
	protected function init() {
		Blocks::get_instance();          // Registers the blocks.
		Editor::get_instance();          // Gives the editor script what it needs.
		Frontend::get_instance();        // Shows rendered images.
		Rendered_Images::get_instance(); // Marks and cleans up rendered images.
	}
}
