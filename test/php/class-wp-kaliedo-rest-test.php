<?php
/**
 * Tests the REST API that the block editor uses to save the images it draws.
 *
 * @package wp-kaliedo
 */

/**
 * REST tests. They need GD to make images like the ones the editor draws.
 */
class WP_Kaliedo_Rest_Test extends WP_UnitTestCase {

	use WP_Kaliedo_Test_Images;

	/**
	 * Starts the REST server, which registers the routes, and signs in as an administrator.
	 */
	public function set_up() {
		parent::set_up();

		global $wp_rest_server;
		$wp_rest_server = new WP_REST_Server();
		do_action( 'rest_api_init', $wp_rest_server );

		wp_set_current_user( self::factory()->user->create( array( 'role' => 'administrator' ) ) );
		update_option( 'wp_kaliedo_render_image', true );
	}

	/**
	 * Resets the REST server, the option and the stored files.
	 */
	public function tear_down() {
		global $wp_rest_server;
		$wp_rest_server = null;

		delete_option( 'wp_kaliedo_render_image' );
		$this->delete_drawn_files();

		parent::tear_down();
	}

	/**
	 * Sends a request.
	 *
	 * @param string $route  Route, such as "/images".
	 * @param array  $params Body parameters.
	 * @return WP_REST_Response The response.
	 */
	private function post( $route, $params ) {
		$request = new WP_REST_Request( 'POST', "/wp-kaliedo/v1$route" );
		$request->set_header( 'content-type', 'application/json' );
		$request->set_body( wp_json_encode( $params ) );

		return rest_do_request( $request );
	}

	/**
	 * Sends the attributes of a block that uses an image from the media library, as the editor does.
	 *
	 * @param array $overrides Attributes that replace the defaults.
	 * @return array The attributes, and the block attributes as the server sees them.
	 */
	private function get_editor_attributes( $overrides = array() ) {
		$attributes = $this->get_attrs( $overrides + array( 'mediaId' => $this->create_image_attachment() ) );

		// The editor also sends what is not drawn.
		return $attributes + array( 'url' => 'https://example.com/image.jpg' );
	}

	/**
	 * Both routes exist.
	 */
	public function test_routes_are_registered() {
		$routes = rest_get_server()->get_routes();

		$this->assertArrayHasKey( '/wp-kaliedo/v1/images', $routes );
		$this->assertArrayHasKey( '/wp-kaliedo/v1/images/status', $routes );
	}

	/**
	 * Only users who can upload files can use the API, as the images end up in uploads.
	 */
	public function test_only_users_who_can_upload_files_are_allowed() {
		$attributes = $this->get_editor_attributes();

		wp_set_current_user( self::factory()->user->create( array( 'role' => 'contributor' ) ) );
		$this->assertSame( 403, $this->post( '/images/status', array( 'attributes' => $attributes ) )->get_status() );

		wp_set_current_user( 0 );
		$this->assertSame( 401, $this->post( '/images/status', array( 'attributes' => $attributes ) )->get_status() );

		wp_set_current_user( self::factory()->user->create( array( 'role' => 'author' ) ) );
		$this->assertSame( 200, $this->post( '/images/status', array( 'attributes' => $attributes ) )->get_status() );
	}

	/**
	 * The status tells the editor whether the setting is on and whether the images exist.
	 */
	public function test_status_reports_the_setting_and_whether_the_images_exist() {
		$attributes = $this->get_editor_attributes();

		$response = $this->post( '/images/status', array( 'attributes' => $attributes ) );
		$this->assertSame(
			array(
				'enabled'  => true,
				'rendered' => false,
				'widths'   => wp_kaliedo_image_widths(),
			),
			$response->get_data()
		);

		$this->fake_drawn_files( $this->get_attrs( $attributes ) );
		$this->assertTrue( $this->post( '/images/status', array( 'attributes' => $attributes ) )->get_data()['rendered'] );

		update_option( 'wp_kaliedo_render_image', false );
		$this->assertFalse( $this->post( '/images/status', array( 'attributes' => $attributes ) )->get_data()['enabled'] );
	}

	/**
	 * A block with a built-in pattern, or without an image, has nothing to draw.
	 */
	public function test_status_refuses_blocks_without_an_image() {
		$id = $this->create_image_attachment();

		foreach ( array(
			$this->get_attrs(
				array(
					'backdrop' => 'aurora',
					'mediaId'  => $id,
				)
			),
			$this->get_attrs(),
		) as $attributes ) {
			$response = $this->post( '/images/status', array( 'attributes' => $attributes ) );

			$this->assertSame( 400, $response->get_status() );
			$this->assertSame( 'wp_kaliedo_no_image', $response->get_data()['code'] );
		}
	}

	/**
	 * Provides the format the browser draws.
	 *
	 * @return array[] Format.
	 */
	public function provide_formats() {
		return array(
			'webp' => array( 'webp' ),
			'jpeg' => array( 'jpg' ),
		);
	}

	/**
	 * The images are stored, and the front end finds them with the attributes of the saved block.
	 *
	 * @dataProvider provide_formats
	 *
	 * @param string $format Format of the images.
	 */
	public function test_saving_stores_the_images( $format ) {
		$attributes = $this->get_editor_attributes( array( 'pattern' => 'vertical' ) );
		$response   = $this->post(
			'/images',
			array(
				'attributes' => $attributes,
				'format'     => $format,
				'images'     => $this->make_encoded_images( $attributes, $format ),
			)
		);

		$this->assertSame( 200, $response->get_status() );
		$this->assertSame( array( 'rendered' => true ), $response->get_data() );

		// The saved block only has the attributes that differ from the defaults, so the hash has to agree.
		$saved  = wp_kaliedo_get_block_attrs(
			array(
				'attrs' => array(
					'backdrop' => 'image',
					'mediaId'  => $attributes['mediaId'],
					'pattern'  => 'vertical',
				),
			)
		);
		$images = wp_kaliedo_get_images( $saved );

		$this->assertNotNull( $images );
		$this->assertStringEndsWith( "-480.$format", $images[480] );
		$this->assertSame( 810, $images['height'] );
	}

	/**
	 * Nothing is stored while "Render image" is off.
	 */
	public function test_saving_is_refused_when_the_setting_is_off() {
		update_option( 'wp_kaliedo_render_image', false );
		$attributes = $this->get_editor_attributes();

		$response = $this->post(
			'/images',
			array(
				'attributes' => $attributes,
				'format'     => 'webp',
				'images'     => $this->make_encoded_images( $attributes ),
			)
		);

		$this->assertSame( 403, $response->get_status() );
		$this->assertSame( 'wp_kaliedo_disabled', $response->get_data()['code'] );
		$this->assertNull( wp_kaliedo_get_images( $this->get_attrs( $attributes ) ) );
	}

	/**
	 * Blocks without an image from the media library cannot be saved.
	 */
	public function test_saving_is_refused_for_blocks_without_an_image() {
		$attributes = $this->get_editor_attributes( array( 'backdrop' => 'aurora' ) );

		$response = $this->post(
			'/images',
			array(
				'attributes' => $attributes,
				'format'     => 'webp',
				'images'     => $this->make_encoded_images( $this->get_attrs() ),
			)
		);

		$this->assertSame( 400, $response->get_status() );
		$this->assertSame( 'wp_kaliedo_no_image', $response->get_data()['code'] );
	}

	/**
	 * Provides images that the server must not accept.
	 *
	 * @return array[] Description and a function that changes the good images.
	 */
	public function provide_bad_images() {
		return array(
			'a width is missing'  => array(
				static function ( $images ) {
					unset( $images[960] );
					return $images;
				},
			),
			'not base64'          => array(
				static function ( $images ) {
					$images[480] = '***not base64***';
					return $images;
				},
			),
			'not an image'        => array(
				static function ( $images ) {
					$images[480] = base64_encode( 'plain text' ); // phpcs:ignore WordPress.PHP.DiscouragedPHPFunctions.obfuscation_base64_encode -- Builds bad test data.
					return $images;
				},
			),
			'the wrong size'      => array(
				static function ( $images ) {
					return array(
						480  => $images[960],
						960  => $images[960],
						1440 => $images[1440],
					);
				},
			),
			'the wrong file type' => array(
				static function ( $images ) {
					$jpeg = imagecreatetruecolor( 480, 480 );
					ob_start();
					imagejpeg( $jpeg );
					$images[480] = base64_encode( ob_get_clean() ); // phpcs:ignore WordPress.PHP.DiscouragedPHPFunctions.obfuscation_base64_encode -- Builds bad test data.
					return $images;
				},
			),
			'too big'             => array(
				static function ( $images ) {
					$images[480] = base64_encode( str_repeat( 'x', WP_KALIEDO_MAX_IMAGE_BYTES + 1 ) ); // phpcs:ignore WordPress.PHP.DiscouragedPHPFunctions.obfuscation_base64_encode -- Builds bad test data.
					return $images;
				},
			),
		);
	}

	/**
	 * Images that are missing, too big or not what the server expects are refused, and nothing is stored.
	 *
	 * @dataProvider provide_bad_images
	 *
	 * @param callable $change Changes the good images into bad ones.
	 */
	public function test_saving_refuses_bad_images( $change ) {
		$attributes = $this->get_editor_attributes();

		$response = $this->post(
			'/images',
			array(
				'attributes' => $attributes,
				'format'     => 'webp',
				'images'     => $change( $this->make_encoded_images( $attributes ) ),
			)
		);

		$this->assertSame( 400, $response->get_status() );
		$this->assertSame( 'wp_kaliedo_invalid_image', $response->get_data()['code'] );
		$this->assertNull( wp_kaliedo_get_images( $this->get_attrs( $attributes ) ) );
		$this->assertSame( array(), glob( wp_upload_dir()['basedir'] . '/wp-kaliedo/*/*' ) );
	}

	/**
	 * The format has to be one the server stores.
	 */
	public function test_saving_refuses_an_unknown_format() {
		$attributes = $this->get_editor_attributes();

		$response = $this->post(
			'/images',
			array(
				'attributes' => $attributes,
				'format'     => 'gif',
				'images'     => $this->make_encoded_images( $attributes ),
			)
		);

		$this->assertSame( 400, $response->get_status() );
	}
}
