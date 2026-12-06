<?php
/**
 * PHPUnit bootstrap: loads the WordPress test suite with the plugin active.
 *
 * @package wp-kaliedo
 */

$wp_kaliedo_root = dirname( __DIR__, 2 );

// wp-env sets WP_TESTS_DIR to the WordPress test suite inside its containers.
$wp_kaliedo_tests_dir = getenv( 'WP_TESTS_DIR' );

if ( ! $wp_kaliedo_tests_dir ) {
	echo 'WP_TESTS_DIR is not set. Run the tests with "npm run test:php".' . PHP_EOL; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- CLI output, not a web response.
	exit( 1 );
}

// The WordPress test suite needs the PHPUnit Polyfills, installed by Composer.
// phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedConstantFound -- The test suite requires this exact constant name.
define( 'WP_TESTS_PHPUNIT_POLYFILLS_PATH', $wp_kaliedo_root . '/vendor/yoast/phpunit-polyfills' );

require_once $wp_kaliedo_tests_dir . '/includes/functions.php';

tests_add_filter(
	'muplugins_loaded',
	static function () use ( $wp_kaliedo_root ) {
		require $wp_kaliedo_root . '/wp-kaliedo.php';
	}
);

require $wp_kaliedo_tests_dir . '/includes/bootstrap.php';

// Helpers shared by the test classes.
require_once __DIR__ . '/trait-wp-kaliedo-test-images.php';
