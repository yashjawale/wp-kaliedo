<?php
/**
 * Tests for the autoloader that finds the plugin's classes.
 *
 * @package wp-kaliedo
 */

/**
 * Tests which file each class name leads to.
 */
class WP_Kaliedo_Autoloader_Test extends WP_UnitTestCase {

	/**
	 * Gives the path of a file in the includes folder.
	 *
	 * @param string $file Path inside includes.
	 * @return string Full path.
	 */
	private function includes( $file ) {
		return dirname( __DIR__, 3 ) . '/includes/' . $file;
	}

	/**
	 * The namespace says the folder, and the class name the file.
	 */
	public function test_classes_and_traits_are_found_by_their_names() {
		$this->assertSame( $this->includes( 'classes/class-plugin.php' ), wp_kaliedo_get_class_path( 'WP_Kaliedo\\Classes\\Plugin' ) );
		$this->assertSame( $this->includes( 'classes/class-blocks.php' ), wp_kaliedo_get_class_path( 'WP_Kaliedo\\Classes\\Blocks' ) );
		$this->assertSame( $this->includes( 'traits/trait-singleton.php' ), wp_kaliedo_get_class_path( 'WP_Kaliedo\\Traits\\Singleton' ) );
	}

	/**
	 * Deeper namespaces are folders, so classes can be grouped as the plugin grows.
	 */
	public function test_deeper_namespaces_are_folders() {
		$this->assertSame( $this->includes( 'classes/rendered-images/class-cleanup.php' ), wp_kaliedo_get_class_path( 'WP_Kaliedo\\Classes\\Rendered_Images\\Cleanup' ) );
		$this->assertSame( $this->includes( 'classes/feature/class-some-thing.php' ), wp_kaliedo_get_class_path( 'WP_Kaliedo\\Classes\\Feature\\Some_Thing' ) );
	}

	/**
	 * Names outside the plugin, or outside its classes and traits folders, are left alone.
	 */
	public function test_other_names_are_ignored() {
		$this->assertNull( wp_kaliedo_get_class_path( 'Another_Plugin\\Classes\\Plugin' ) );
		$this->assertNull( wp_kaliedo_get_class_path( 'WP_Kaliedo\\Plugin' ) );
		$this->assertNull( wp_kaliedo_get_class_path( 'WP_Kaliedo\\Helpers\\Autoloader' ) );
	}

	/**
	 * Every class and trait of the plugin is where its name says.
	 */
	public function test_every_file_in_the_plugin_is_loadable() {
		$names = array(
			'Plugin',
			'Blocks',
			'Rendered_Images\\Rendered_Images',
			'Rendered_Images\\Style_Url',
			'Rendered_Images\\Image_Sizes',
			'Rendered_Images\\Cleanup',
			'Rendered_Images\\Image_Usage',
		);

		foreach ( $names as $name ) {
			$this->assertFileExists( wp_kaliedo_get_class_path( 'WP_Kaliedo\\Classes\\' . $name ), $name );
			$this->assertTrue( class_exists( 'WP_Kaliedo\\Classes\\' . $name ), $name );
		}

		$this->assertTrue( trait_exists( 'WP_Kaliedo\\Traits\\Singleton' ) );
		$this->assertFalse( class_exists( 'WP_Kaliedo\\Classes\\Missing' ), 'A name without a file is not an error.' );
	}
}
