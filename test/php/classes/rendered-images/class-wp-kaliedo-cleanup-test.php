<?php
/**
 * Tests for deleting rendered images that are no longer used.
 *
 * @package wp-kaliedo
 */

/**
 * Tests what is deleted when posts change.
 */
class WP_Kaliedo_Cleanup_Test extends WP_UnitTestCase {

	/**
	 * Adds an image to the Media Library, without a file.
	 *
	 * @param int    $parent_id Post it was uploaded to.
	 * @param bool   $rendered  Whether the plugin rendered it.
	 * @param string $date      When it was uploaded.
	 * @return int Attachment ID.
	 */
	private function create_image( $parent_id = 0, $rendered = true, $date = 'now' ) {
		static $count = 0;
		++$count;

		$id = self::factory()->attachment->create_object(
			"2026/12/render-$count.webp",
			$parent_id,
			array(
				'post_mime_type' => 'image/webp',
				'post_date'      => gmdate( 'Y-m-d H:i:s', strtotime( $date ) ),
			)
		);

		if ( $rendered ) {
			update_post_meta( $id, \WP_Kaliedo\Classes\Rendered_Images\Rendered_Images::META_KEY, true );
		}

		return $id;
	}

	/**
	 * Ends the request the way WordPress does, which is when images are cleaned up.
	 *
	 * @return void
	 */
	private function finish_request() {
		\WP_Kaliedo\Classes\Rendered_Images\Cleanup::get_instance()->delete_pending();
	}

	/**
	 * Content that shows the given images, as an image block does.
	 *
	 * @param int ...$ids Attachment IDs.
	 * @return string Post content.
	 */
	private function show( ...$ids ) {
		return implode(
			'',
			array_map(
				static function ( $id ) {
					return '<img class="wp-image-' . $id . '" src="' . wp_get_attachment_url( $id ) . '" />';
				},
				$ids
			)
		);
	}

	/**
	 * Saving a post deletes the renders it stopped using, and nothing else.
	 */
	public function test_saving_deletes_only_unused_renders() {
		$post_id = self::factory()->post->create();
		$old     = $this->create_image( $post_id );
		$shared  = $this->create_image( $post_id );
		$photo   = $this->create_image( $post_id, false );
		wp_update_post(
			array(
				'ID'           => $post_id,
				'post_content' => $this->show( $old, $shared, $photo ),
			)
		);
		self::factory()->post->create( array( 'post_content' => $this->show( $shared ) ) );

		$current = $this->create_image( $post_id );
		$skipped = $this->create_image( $post_id, true, '-2 days' );
		$new     = $this->create_image( $post_id );
		wp_update_post(
			array(
				'ID'           => $post_id,
				'post_content' => $this->show( $current ),
			)
		);

		$this->finish_request();

		$this->assertNull( get_post( $old ), 'The replaced render is deleted.' );
		$this->assertNull( get_post( $skipped ), 'A render that was never saved is deleted once it is old.' );
		$this->assertNotNull( get_post( $new ), 'A new one may be in the editor of someone who has not saved yet.' );
		$this->assertNotNull( get_post( $current ) );
		$this->assertNotNull( get_post( $shared ), 'Another post shows it.' );
		$this->assertNotNull( get_post( $photo ), 'The plugin did not render it.' );
	}

	/**
	 * A render that is used in other ways than as an image is kept.
	 */
	public function test_renders_used_in_other_ways_are_kept() {
		$post_id  = self::factory()->post->create();
		$source   = $this->create_image( $post_id );
		$sibling  = $this->create_image( $post_id );
		$logo     = $this->create_image( $post_id );
		$replaced = $this->create_image( $post_id );
		wp_update_post(
			array(
				'ID'           => $post_id,
				'post_content' => $this->show( $source, $sibling, $logo, $replaced ),
			)
		);

		// Another Kaliedo block uses the first as its image, and has no wp-image class.
		self::factory()->post->create( array( 'post_content' => '<!-- wp:wp-kaliedo/kaliedo {"url":"' . wp_get_attachment_url( $source ) . '"} /-->' ) );
		update_option( 'site_logo', $logo );
		wp_update_post(
			array(
				'ID'           => $post_id,
				'post_content' => '',
			)
		);

		$this->finish_request();

		$this->assertNotNull( get_post( $source ), 'Another block uses it as its image.' );
		$this->assertNotNull( get_post( $logo ), 'It is the site logo.' );
		$this->assertNull( get_post( $sibling ), 'A file with a similar name is not the same file.' );
		$this->assertNull( get_post( $replaced ) );
	}

	/**
	 * A render that is set as the featured image in the save that checks it is kept.
	 *
	 * The block editor saves the content first and the featured image after it, in the same
	 * request, so the featured image is not stored yet when the post has just been updated.
	 */
	public function test_a_render_set_as_featured_image_while_saving_is_kept() {
		$post_id = self::factory()->post->create();
		// Old enough, and uploaded to this post, so that saving the post looks at it.
		$image = $this->create_image( $post_id, true, '-2 days' );

		wp_set_current_user( self::factory()->user->create( array( 'role' => 'administrator' ) ) );
		$request = new WP_REST_Request( 'POST', "/wp/v2/posts/$post_id" );
		$request->set_body_params(
			array(
				'content'        => 'No images here.',
				'featured_media' => $image,
			)
		);
		$response = rest_do_request( $request );
		$this->assertSame( 200, $response->get_status() );
		$this->assertSame( $image, $response->get_data()['featured_media'] );

		// The end of the request, which is when the images are looked at.
		$this->finish_request();

		$this->assertNotNull( get_post( $image ), 'It is the featured image.' );
	}

	/**
	 * A render stays while its post is in the trash, and goes with it after that.
	 */
	public function test_deleting_a_post_for_good_deletes_its_render() {
		$image   = $this->create_image();
		$post_id = self::factory()->post->create( array( 'post_content' => $this->show( $image ) ) );

		wp_trash_post( $post_id );
		$this->assertNotNull( get_post( $image ) );

		wp_delete_post( $post_id, true );
		$this->assertNull( get_post( $image ) );
	}
}
