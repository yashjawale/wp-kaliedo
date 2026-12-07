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
	 * @param int  $parent_id Post it was uploaded to.
	 * @param bool $rendered  Whether the plugin rendered it.
	 * @return int Attachment ID.
	 */
	private function create_image( $parent_id = 0, $rendered = true ) {
		$id = self::factory()->attachment->create_object( 'image.webp', $parent_id, array( 'post_mime_type' => 'image/webp' ) );

		if ( $rendered ) {
			update_post_meta( $id, WP_KALIEDO_RENDER_META, true );
		}

		return $id;
	}

	/**
	 * Content that shows the given images.
	 *
	 * @param int ...$ids Attachment IDs.
	 * @return string Post content.
	 */
	private function show( ...$ids ) {
		return implode(
			'',
			array_map(
				static function ( $id ) {
					return "<img class=\"wp-image-$id\" />";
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
		$skipped = $this->create_image( $post_id );
		wp_update_post(
			array(
				'ID'           => $post_id,
				'post_content' => $this->show( $current ),
			)
		);

		$this->assertNull( get_post( $old ), 'The replaced render is deleted.' );
		$this->assertNull( get_post( $skipped ), 'A render that was never saved is deleted.' );
		$this->assertNotNull( get_post( $current ) );
		$this->assertNotNull( get_post( $shared ), 'Another post shows it.' );
		$this->assertNotNull( get_post( $photo ), 'The plugin did not render it.' );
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
