<?php
/**
 * Gives the plugin's classes a single instance.
 *
 * @package wp-kaliedo
 */

namespace WP_Kaliedo\Traits;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Lets a class be created once, on first use, with get_instance(). The class adds its
 * hooks in init(), which runs when it is created.
 */
trait Singleton {

	/**
	 * The one instance of the class.
	 *
	 * @var self|null
	 */
	private static $instance = null;

	/**
	 * Gets the instance of the class, creating it the first time.
	 *
	 * @return self The instance.
	 */
	public static function get_instance() {
		if ( null === self::$instance ) {
			self::$instance = new self();
		}

		return self::$instance;
	}

	/**
	 * Creates the instance. It is private so that get_instance() is the only way to get one.
	 */
	private function __construct() {
		$this->init();
	}

	/**
	 * Sets the class up. Adds its hooks.
	 *
	 * @return void
	 */
	abstract protected function init();
}
