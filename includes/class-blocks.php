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
	 *
	 * @return void
	 */
	public function register() {
		add_action( 'init', array( $this, 'register_blocks' ) );
	}

	/**
	 * Registers each folder that has a block.json.
	 *
	 * @return void
	 */
	public function register_blocks() {
		$metadata_files = glob( $this->directory . '/*/block.json' );

		// glob() gives false if it fails, which is treated as no blocks.
		foreach ( false === $metadata_files ? array() : $metadata_files as $metadata_file ) {
			register_block_type( dirname( $metadata_file ) );
		}
	}
}
