<?php
/**
 * Helpers for tests that need an image attachment or drawn files.
 *
 * @package wp-kaliedo
 */

/**
 * Creates image attachments and cleans up the files the plugin draws.
 */
trait WP_Kaliedo_Test_Images {

	/**
	 * Skips the test on servers without GD, which the renderer needs.
	 */
	protected function require_gd() {
		if ( ! function_exists( 'imagecreatetruecolor' ) ) {
			$this->markTestSkipped( 'The GD extension is not available.' );
		}
	}

	/**
	 * Makes a small image that fades from red to blue from left to right.
	 *
	 * @return GdImage The image.
	 */
	protected function make_gradient_image() {
		$image = imagecreatetruecolor( 64, 48 );

		for ( $x = 0; $x < 64; $x++ ) {
			imageline( $image, $x, 0, $x, 47, imagecolorallocate( $image, 255 - $x * 4, 40, $x * 4 ) );
		}

		return $image;
	}

	/**
	 * Adds a small JPEG to the media library.
	 *
	 * @return int The attachment ID.
	 */
	protected function create_image_attachment() {
		$this->require_gd();

		// The name needs a .jpg extension for WordPress to accept the upload.
		$path = get_temp_dir() . wp_unique_filename( get_temp_dir(), 'wp-kaliedo-test.jpg' );
		imagejpeg( $this->make_gradient_image(), $path );

		return self::factory()->attachment->create_upload_object( $path );
	}

	/**
	 * Deletes the files the plugin has drawn.
	 */
	protected function delete_drawn_files() {
		$upload = wp_upload_dir();

		foreach ( glob( $upload['basedir'] . '/wp-kaliedo/*/*' ) as $file ) {
			wp_delete_file( $file );
		}

		foreach ( glob( $upload['basedir'] . '/wp-kaliedo/*', GLOB_ONLYDIR ) as $dir ) {
			rmdir( $dir ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_rmdir -- Test cleanup in uploads.
		}
	}

	/**
	 * Counts the queued events that draw images, whatever their arguments.
	 *
	 * @return int Number of events.
	 */
	protected function count_draw_events() {
		$count = 0;

		foreach ( _get_cron_array() as $events ) {
			$count += isset( $events[ WP_KALIEDO_DRAW_HOOK ] ) ? count( $events[ WP_KALIEDO_DRAW_HOOK ] ) : 0;
		}

		return $count;
	}
}
