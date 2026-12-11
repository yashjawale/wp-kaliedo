<?php
/**
 * Tests for the trait that makes each class of the plugin a singleton.
 *
 * @package wp-kaliedo
 */

use WP_Kaliedo\Classes\Plugin;

/**
 * Tests the Singleton trait through the Plugin class.
 */
class WP_Kaliedo_Singleton_Test extends WP_UnitTestCase {

	/**
	 * A class has one instance, and get_instance() is the only way to get it.
	 */
	public function test_get_instance_is_the_only_way_to_get_an_instance() {
		$this->assertSame( Plugin::get_instance(), Plugin::get_instance() );
		$this->assertTrue( ( new ReflectionClass( Plugin::class ) )->getConstructor()->isPrivate() );
	}
}
