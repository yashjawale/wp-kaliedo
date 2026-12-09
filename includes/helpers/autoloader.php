<?php
/**
 * Loads the plugin's classes and traits when they are first used.
 *
 * The namespace says where a class is: WP_Kaliedo\Classes\Plugin is in
 * includes/classes/class-plugin.php, and WP_Kaliedo\Traits\Singleton in
 * includes/traits/trait-singleton.php. Deeper namespaces are folders, so
 * WP_Kaliedo\Classes\Feature\Some_Thing is in includes/classes/feature/class-some-thing.php.
 *
 * @package wp-kaliedo
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Finds the file of a class or trait of the plugin.
 *
 * @param string $class_name Fully qualified name.
 * @return string|null Path of the file, or null if the name is not one of the plugin's.
 */
function wp_kaliedo_get_class_path( $class_name ) {
	$root = 'WP_Kaliedo\\';

	if ( 0 !== strpos( $class_name, $root ) ) {
		return null;
	}

	// Folders and file names are lowercase, with hyphens in place of underscores.
	$parts = explode( '\\', strtolower( str_replace( '_', '-', substr( $class_name, strlen( $root ) ) ) ) );
	$name  = array_pop( $parts );

	// The first folder says what the file holds, and so how it is named.
	$prefixes = array(
		'classes' => 'class',
		'traits'  => 'trait',
	);

	if ( ! isset( $parts[0], $prefixes[ $parts[0] ] ) ) {
		return null;
	}

	return dirname( __DIR__ ) . '/' . implode( '/', $parts ) . '/' . $prefixes[ $parts[0] ] . '-' . $name . '.php';
}

/**
 * Loads the file of a class or trait of the plugin. Other names are left to other autoloaders.
 *
 * @param string $class_name Fully qualified name.
 * @return void
 */
function wp_kaliedo_autoload( $class_name ) {
	$path = wp_kaliedo_get_class_path( $class_name );

	if ( null !== $path && file_exists( $path ) ) {
		require_once $path;
	}
}
spl_autoload_register( 'wp_kaliedo_autoload' );
