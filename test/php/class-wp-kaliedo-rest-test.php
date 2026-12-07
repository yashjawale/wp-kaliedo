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
	 * Lists the blocks without images, as the settings page does.
	 *
	 * @param int $page Page of posts.
	 * @return WP_REST_Response The response.
	 */
	private function get_missing( $page = 1 ) {
		$request = new WP_REST_Request( 'GET', '/wp-kaliedo/v1/images/missing' );
		$request->set_param( 'page', $page );

		return rest_do_request( $request );
	}

	/**
	 * Writes the markup of a block, with its attributes in the comment as WordPress saves them.
	 *
	 * @param array $attributes Block attributes.
	 * @return string Block markup.
	 */
	private function block_markup( $attributes ) {
		return get_comment_delimited_block_content( 'wp-kaliedo/kaliedo', $attributes, '<div></div>' );
	}

	/**
	 * Blocks without images are found in drafts, synced patterns, nested blocks and widgets. Others are left out.
	 */
	public function test_missing_lists_the_blocks_without_images() {
		$id    = $this->create_image_attachment();
		$block = array(
			'backdrop' => 'image',
			'mediaId'  => $id,
			'url'      => 'https://old.example.com/moved.jpg',
		);
		$done  = $block + array( 'pattern' => 'vertical' );
		$this->fake_drawn_files( $this->get_attrs( $done ) );

		self::factory()->post->create(
			array(
				'post_title'   => 'Draft',
				'post_status'  => 'draft',
				'post_content' => '<!-- wp:group --><div>' . $this->block_markup( $block ) . '</div><!-- /wp:group -->',
			)
		);
		self::factory()->post->create(
			array(
				'post_title'   => 'Pattern',
				'post_type'    => 'wp_block',
				'post_content' => $this->block_markup( $block ),
			)
		);
		self::factory()->post->create(
			array(
				'post_title'   => 'Dots',
				'post_content' => $this->block_markup( array( 'backdrop' => 'dots' ) ),
			)
		);
		// Neither of these has anything to draw.
		self::factory()->post->create( array( 'post_content' => $this->block_markup( $done ) ) );
		self::factory()->post->create(
			array(
				'post_status'  => 'trash',
				'post_content' => $this->block_markup( $block ),
			)
		);
		update_option(
			'widget_block',
			array(
				2              => array( 'content' => $this->block_markup( $block ) ),
				'_multiwidget' => 1,
			)
		);

		$data = $this->get_missing()->get_data();

		$this->assertSame( array( 'Draft', 'Pattern', 'Dots', 'Widget' ), wp_list_pluck( $data['blocks'], 'title' ) );
		$this->assertArrayNotHasKey( 'url', $data['blocks'][2]['attributes'] );
		$this->assertSame( 1, $data['pages'] );
		// The image's current address, not the one saved in the block.
		$this->assertSame( wp_get_attachment_url( $id ), $data['blocks'][0]['attributes']['url'] );
		$this->assertSame( 'radial', $data['blocks'][0]['attributes']['pattern'] );

		delete_option( 'widget_block' );
	}

	/**
	 * What the list returns can be sent back to save the images, after which it is not listed.
	 */
	public function test_a_listed_block_is_gone_once_its_images_are_saved() {
		self::factory()->post->create(
			array(
				'post_content' => $this->block_markup(
					array(
						'backdrop' => 'image',
						'mediaId'  => $this->create_image_attachment(),
					)
				),
			)
		);
		$attributes = $this->get_missing()->get_data()['blocks'][0]['attributes'];

		$response = $this->post(
			'/images',
			array(
				'attributes' => $attributes,
				'format'     => 'webp',
				'images'     => $this->make_encoded_images( $attributes ),
			)
		);

		$this->assertSame( 200, $response->get_status() );
		$this->assertSame( array(), $this->get_missing()->get_data()['blocks'] );
	}

	/**
	 * Posts are searched a few at a time.
	 */
	public function test_missing_searches_posts_in_pages() {
		$markup = $this->block_markup(
			array(
				'backdrop' => 'image',
				'mediaId'  => $this->create_image_attachment(),
			)
		);
		self::factory()->post->create_many( WP_KALIEDO_POSTS_PER_PAGE + 1, array( 'post_content' => $markup ) );

		$first = $this->get_missing()->get_data();

		$this->assertSame( 2, $first['pages'] );
		$this->assertCount( WP_KALIEDO_POSTS_PER_PAGE, $first['blocks'] );
		$this->assertCount( 1, $this->get_missing( 2 )->get_data()['blocks'] );
	}

	/**
	 * The list covers everyone's posts, so only administrators get it.
	 */
	public function test_only_administrators_can_list_missing_images() {
		wp_set_current_user( self::factory()->user->create( array( 'role' => 'editor' ) ) );
		$this->assertSame( 403, $this->get_missing()->get_status() );

		wp_set_current_user( 0 );
		$this->assertSame( 401, $this->get_missing()->get_status() );
	}

	/**
	 * The routes exist.
	 */
	public function test_routes_are_registered() {
		$routes = rest_get_server()->get_routes();

		$this->assertArrayHasKey( '/wp-kaliedo/v1/images', $routes );
		$this->assertArrayHasKey( '/wp-kaliedo/v1/images/status', $routes );
		$this->assertArrayHasKey( '/wp-kaliedo/v1/images/missing', $routes );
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
	 * A block whose image is not in the media library cannot be drawn.
	 */
	public function test_status_refuses_blocks_without_a_media_library_image() {
		$response = $this->post( '/images/status', array( 'attributes' => $this->get_attrs() ) );

		$this->assertSame( 400, $response->get_status() );
		$this->assertSame( 'wp_kaliedo_no_image', $response->get_data()['code'] );
	}

	/**
	 * Built-in patterns are saved like images, and need no image of their own.
	 */
	public function test_saving_stores_the_images_of_a_pattern() {
		$attributes = $this->get_attrs( array( 'backdrop' => 'rings' ) );

		$response = $this->post(
			'/images',
			array(
				'attributes' => $attributes,
				'format'     => 'webp',
				'images'     => $this->make_encoded_images( $attributes ),
			)
		);

		$this->assertSame( 200, $response->get_status() );
		$this->assertNotNull( wp_kaliedo_get_images( $attributes ) );
	}

	/**
	 * Images that exist are not replaced, as identical blocks share them, also across authors.
	 */
	public function test_saving_does_not_replace_existing_images() {
		$attributes = $this->get_attrs( array( 'backdrop' => 'checks' ) );
		$this->fake_drawn_files( $attributes );

		wp_set_current_user( self::factory()->user->create( array( 'role' => 'author' ) ) );
		$response = $this->post(
			'/images',
			array(
				'attributes' => $attributes,
				'format'     => 'webp',
				'images'     => $this->make_encoded_images( $attributes ),
			)
		);

		$this->assertSame( 200, $response->get_status() );
		// The pretend files are empty, and stay so.
		$this->assertSame( 0, filesize( wp_kaliedo_get_target( $attributes, 'webp' )['paths'][1440] ) );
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
	 * Blocks whose image is not in the media library cannot be saved.
	 */
	public function test_saving_is_refused_without_a_media_library_image() {
		$response = $this->post(
			'/images',
			array(
				'attributes' => $this->get_attrs( array( 'mediaId' => 999999 ) ),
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
