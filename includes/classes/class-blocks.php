<?php
/**
 * Registers the blocks.
 *
 * @package wp-kaliedo
 */

namespace WP_Kaliedo\Classes;

use WP_Kaliedo\Traits\Singleton;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Registers every built block, and the category they are listed under. wp-build does not
 * generate block registration yet.
 */
class Blocks {

	use Singleton;

	/**
	 * Slug of the block category. Keep in step with the category of each block.json.
	 */
	const CATEGORY = 'wp-kaliedo';

	/**
	 * Handle of the script and stylesheet that wp-build makes for all the blocks. Keep in
	 * step with editorScript and style in each block.json.
	 */
	const SCRIPT_HANDLE = 'wp-kaliedo-kaliedo-blocks';

	/**
	 * Adds the hooks.
	 *
	 * @return void
	 */
	protected function init() {
		add_action( 'init', array( $this, 'register_blocks' ) );
		// After wp-build registers the script, on the default priority.
		add_action( 'wp_default_scripts', array( $this, 'set_script_translations' ), 11 );
		add_filter( 'block_categories_all', array( $this, 'add_category' ) );
	}

	/**
	 * Registers each folder that has a block.json.
	 *
	 * @return void
	 */
	public function register_blocks() {
		$metadata_files = glob( dirname( __DIR__, 2 ) . '/build/scripts/kaliedo-blocks/*/block.json' );

		// glob() gives false if it fails, which is treated as no blocks.
		foreach ( false === $metadata_files ? array() : $metadata_files as $metadata_file ) {
			register_block_type( dirname( $metadata_file ) );
		}
	}

	/**
	 * Loads the translations of the blocks script. WordPress would do this from the
	 * textdomain in block.json, but only for scripts it registers itself, and wp-build
	 * registers this one with the default text domain.
	 *
	 * This runs when the scripts are set up, as wp_set_script_translations() does nothing
	 * before that.
	 *
	 * @param \WP_Scripts $scripts The scripts.
	 * @return void
	 */
	public function set_script_translations( $scripts ) {
		$scripts->set_translations( self::SCRIPT_HANDLE, 'wp-kaliedo' );
	}

	/**
	 * Adds the category the blocks are listed under in the inserter.
	 *
	 * @param array<int, array<string, string>> $categories Block categories.
	 * @return array<int, array<string, string>> The categories, with this plugin's.
	 */
	public function add_category( $categories ) {
		$categories[] = array(
			'slug'  => self::CATEGORY,
			'title' => __( 'Kaliedo', 'wp-kaliedo' ),
		);

		return $categories;
	}
}
