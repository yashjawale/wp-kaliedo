<?php
/**
 * Tests that the plugin hooks up each of its features.
 *
 * @package wp-kaliedo
 */

use WP_Kaliedo\Classes\Blocks;
use WP_Kaliedo\Classes\Plugin;
use WP_Kaliedo\Classes\Rendered_Images\Cleanup;
use WP_Kaliedo\Classes\Rendered_Images\Image_Sizes;
use WP_Kaliedo\Classes\Rendered_Images\Rendered_Images;
use WP_Kaliedo\Classes\Rendered_Images\Style_Url;

/**
 * Checks the hooks added when WP_Kaliedo\Classes\Plugin starts.
 */
class WP_Kaliedo_Plugin_Test extends WP_UnitTestCase {

	/**
	 * Tells whether a method of a class is hooked to a hook.
	 *
	 * @param string $hook   Hook name.
	 * @param string $class_name Class name.
	 * @param string $method Method name.
	 * @return bool Whether it is hooked.
	 */
	private function is_hooked( $hook, $class_name, $method ) {
		global $wp_filter;

		if ( ! isset( $wp_filter[ $hook ] ) ) {
			return false;
		}

		foreach ( $wp_filter[ $hook ]->callbacks as $callbacks ) {
			foreach ( $callbacks as $callback ) {
				$function = $callback['function'];

				if ( is_array( $function ) && $function[0] instanceof $class_name && $function[1] === $method ) {
					return true;
				}
			}
		}

		return false;
	}

	/**
	 * Each class has one instance, and get_instance() is the only way to get it.
	 */
	public function test_every_class_is_a_singleton() {
		foreach ( array( Plugin::class, Blocks::class, Rendered_Images::class, Style_Url::class, Image_Sizes::class, Cleanup::class ) as $class_name ) {
			$this->assertSame( $class_name::get_instance(), $class_name::get_instance(), $class_name );
			$this->assertTrue( ( new ReflectionClass( $class_name ) )->getConstructor()->isPrivate(), $class_name );
		}
	}

	/**
	 * Each feature adds its hooks when the plugin starts.
	 */
	public function test_every_feature_is_hooked() {
		$this->assertTrue( $this->is_hooked( 'init', Blocks::class, 'register_blocks' ) );
		$this->assertTrue( $this->is_hooked( 'wp_default_scripts', Blocks::class, 'set_script_translations' ) );
		$this->assertTrue( $this->is_hooked( 'block_categories_all', Blocks::class, 'add_category' ) );
		$this->assertTrue( $this->is_hooked( 'enqueue_block_editor_assets', Style_Url::class, 'set_style_url' ) );
		$this->assertTrue( $this->is_hooked( 'wp_content_img_tag', Image_Sizes::class, 'set_image_sizes' ) );
		$this->assertTrue( $this->is_hooked( 'init', Rendered_Images::class, 'register_meta' ) );
		$this->assertTrue( $this->is_hooked( 'post_updated', Cleanup::class, 'clean_up_saved_post' ) );
		$this->assertTrue( $this->is_hooked( 'deleted_post', Cleanup::class, 'clean_up_deleted_post' ) );
	}
}
