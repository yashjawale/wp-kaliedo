<?php
/**
 * Tests the settings page and its "Render image" option.
 *
 * @package wp-kaliedo
 */

/**
 * Settings tests.
 */
class WP_Kaliedo_Settings_Test extends WP_UnitTestCase {

	/**
	 * Registers the setting, which WordPress does on admin_init.
	 */
	public function set_up() {
		parent::set_up();

		wp_kaliedo_register_settings();
	}

	/**
	 * Removes the setting registered for the test.
	 */
	public function tear_down() {
		unregister_setting( 'wp_kaliedo', 'wp_kaliedo_render_image' );

		parent::tear_down();
	}

	/**
	 * The option is a boolean that is off by default.
	 */
	public function test_render_image_is_a_boolean_that_is_off_by_default() {
		$settings = get_registered_settings();

		$this->assertSame( 'boolean', $settings['wp_kaliedo_render_image']['type'] );
		$this->assertFalse( get_option( 'wp_kaliedo_render_image' ) );
	}

	/**
	 * A checked box saves as true, and an unchecked one (which is not submitted at all) as false.
	 */
	public function test_render_image_is_sanitized_to_a_boolean() {
		$this->assertTrue( sanitize_option( 'wp_kaliedo_render_image', '1' ) );
		$this->assertFalse( sanitize_option( 'wp_kaliedo_render_image', null ) );
	}

	/**
	 * The page is added to the Appearance menu for users who can manage options.
	 */
	public function test_settings_page_is_under_appearance() {
		global $submenu;

		wp_set_current_user( self::factory()->user->create( array( 'role' => 'administrator' ) ) );
		wp_kaliedo_add_settings_page();

		$entries = wp_list_filter( $submenu['themes.php'], array( 2 => 'wp-kaliedo' ) );

		$this->assertCount( 1, $entries );
		$this->assertSame( 'manage_options', reset( $entries )[1] );
	}

	/**
	 * The checkbox follows the option.
	 */
	public function test_checkbox_reflects_the_option() {
		update_option( 'wp_kaliedo_render_image', true );
		ob_start();
		wp_kaliedo_render_image_field();
		$checked = ob_get_clean();

		update_option( 'wp_kaliedo_render_image', false );
		ob_start();
		wp_kaliedo_render_image_field();
		$unchecked = ob_get_clean();

		$this->assertStringContainsString( 'name="wp_kaliedo_render_image"', $checked );
		$this->assertStringContainsString( "checked='checked'", $checked );
		$this->assertStringNotContainsString( "checked='checked'", $unchecked );
	}

	/**
	 * The button for existing images, and its script, are there only when the setting is on.
	 */
	public function test_existing_images_tool_needs_the_setting() {
		global $title;
		// The page title comes from the admin menu, which is not loaded here.
		$title = 'Kaliedo'; // phpcs:ignore WordPress.WP.GlobalVariablesOverride.Prohibited -- Stands in for the admin screen in a test.

		foreach ( array( false, true ) as $enabled ) {
			update_option( 'wp_kaliedo_render_image', $enabled );
			wp_dequeue_script( 'wp-kaliedo-kaliedo-blocks' );

			ob_start();
			wp_kaliedo_render_settings_page();
			$page = ob_get_clean();
			wp_kaliedo_enqueue_settings_assets( 'appearance_page_wp-kaliedo' );

			$has_tool = false !== strpos( $page, 'id="wp-kaliedo-existing-images"' );
			$this->assertSame( $enabled, $has_tool );
			$this->assertSame( $enabled, wp_script_is( 'wp-kaliedo-kaliedo-blocks' ) );
		}

		wp_dequeue_script( 'wp-kaliedo-kaliedo-blocks' );
		wp_kaliedo_enqueue_settings_assets( 'index.php' );
		$this->assertFalse( wp_script_is( 'wp-kaliedo-kaliedo-blocks' ) );
	}
}
