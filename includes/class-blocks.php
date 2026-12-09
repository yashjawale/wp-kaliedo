<?php
/**
 * Registers the blocks.
 *
 * @package wp-kaliedo
 */

namespace WP_Kaliedo;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Registers every built block. wp-build does not generate block registration yet.
 */
class Blocks {

	/**
	 * Folder that holds the built blocks, one folder each.
	 *
	 * @var string
	 */
	private $directory;

	/**
	 * Sets where the built blocks are.
	 *
	 * @param string $directory Folder that holds the built blocks.
	 */
	public function __construct( $directory ) {
		$this->directory = $directory;
	}

	/**
	 * Adds the hooks.
	 */
	public function register() {
		add_action( 'init', array( $this, 'register_blocks' ) );
	}

	/**
	 * Registers each folder that has a block.json.
	 */
	public function register_blocks() {
		foreach ( glob( $this->directory . '/*/block.json' ) as $metadata_file ) {
			register_block_type( dirname( $metadata_file ) );
		}
	}
}
