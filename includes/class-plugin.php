<?php
/**
 * The plugin itself: the one place that lists what it does.
 *
 * @package wp-kaliedo
 */

namespace WP_Kaliedo;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

require_once __DIR__ . '/class-blocks.php';
require_once __DIR__ . '/class-editor.php';
require_once __DIR__ . '/class-frontend.php';
require_once __DIR__ . '/class-image-usage.php';
require_once __DIR__ . '/class-rendered-images.php';

/**
 * Starts every feature of the plugin.
 */
class Plugin {

	/**
	 * Folder of the plugin, with a trailing slash.
	 *
	 * @var string
	 */
	private $path;

	/**
	 * Sets where the plugin is.
	 *
	 * @param string $path Folder of the plugin, with a trailing slash.
	 */
	public function __construct( $path ) {
		$this->path = $path;
	}

	/**
	 * Adds the hooks of each feature. Add new features to this list.
	 *
	 * @return void
	 */
	public function register() {
		$features = array(
			new Blocks( $this->path . 'build/scripts/kaliedo-blocks' ), // Registers the blocks.
			new Editor(),                                               // Gives the editor script what it needs.
			new Frontend(),                                             // Shows rendered images.
			new Rendered_Images(),                                      // Marks and cleans up rendered images.
		);

		foreach ( $features as $feature ) {
			$feature->register();
		}
	}
}
