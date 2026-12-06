<?php
/**
 * Helpers for tests that need an image attachment, block attributes or drawn files.
 *
 * @package wp-kaliedo
 */

/**
 * Creates image attachments, images like the ones the editor draws, and cleans up the files the plugin stores.
 */
trait WP_Kaliedo_Test_Images {

	/**
	 * Skips the test on servers without GD, which these helpers use to make images.
	 */
	protected function require_gd() {
		if ( ! function_exists( 'imagecreatetruecolor' ) ) {
			$this->markTestSkipped( 'The GD extension is not available.' );
		}
	}

	/**
	 * Gets block attributes as the block has them, with defaults filled in. Blocks use an image unless they say otherwise.
	 *
	 * @param array $attrs Attributes that differ from the defaults.
	 * @return array Attributes.
	 */
	protected function get_attrs( $attrs = array() ) {
		$block_type = WP_Block_Type_Registry::get_instance()->get_registered( 'wp-kaliedo/kaliedo' );

		return $block_type->prepare_attributes_for_render( $attrs + array( 'backdrop' => 'image' ) );
	}

	/**
	 * Adds a small JPEG to the media library.
	 *
	 * @return int The attachment ID.
	 */
	protected function create_image_attachment() {
		$this->require_gd();

		// The name needs a .jpg extension for WordPress to accept the upload.
		$path  = get_temp_dir() . wp_unique_filename( get_temp_dir(), 'wp-kaliedo-test.jpg' );
		$image = imagecreatetruecolor( 64, 48 );
		imagefill( $image, 0, 0, imagecolorallocate( $image, 200, 40, 40 ) );
		imagejpeg( $image, $path );

		return self::factory()->attachment->create_upload_object( $path );
	}

	/**
	 * Makes images like the ones the editor draws, as base64 text by width.
	 *
	 * @param array  $attrs  Block attributes, with defaults filled in.
	 * @param string $format "webp" or "jpg".
	 * @return string[] Base64 image data by width.
	 */
	protected function make_encoded_images( $attrs, $format = 'webp' ) {
		$this->require_gd();

		if ( 'webp' === $format && ! function_exists( 'imagewebp' ) ) {
			$this->markTestSkipped( 'GD cannot write WebP.' );
		}

		$images = array();

		foreach ( wp_kaliedo_image_widths() as $width ) {
			$image = imagecreatetruecolor( $width, wp_kaliedo_image_height( $attrs, $width ) );
			imagefill( $image, 0, 0, imagecolorallocate( $image, 20, 120, 200 ) );

			ob_start();
			'webp' === $format ? imagewebp( $image ) : imagejpeg( $image );
			$images[ $width ] = base64_encode( ob_get_clean() ); // phpcs:ignore WordPress.PHP.DiscouragedPHPFunctions.obfuscation_base64_encode -- Builds the data the editor sends.
		}

		return $images;
	}

	/**
	 * Pretends the files of a block have been stored.
	 *
	 * @param array  $attrs     Block attributes, with defaults filled in.
	 * @param string $extension "webp" or "jpg".
	 */
	protected function fake_drawn_files( $attrs, $extension = 'webp' ) {
		$target = wp_kaliedo_get_target( $attrs, $extension );

		wp_mkdir_p( dirname( $target['paths'][480] ) );
		foreach ( $target['paths'] as $path ) {
			touch( $path ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_touch -- Test fixture in uploads.
		}
	}

	/**
	 * Deletes the files the plugin has stored.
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
}
