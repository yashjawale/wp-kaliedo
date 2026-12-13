<?php
/**
 * Deletes rendered images when they are no longer used.
 *
 * Only images marked with Rendered_Images::META_KEY are deleted, so no other file is ever
 * touched. They are looked at when a post is saved or deleted for good, and not before:
 * until then the saved content still shows the old image.
 *
 * Images of a saved post are deleted at the end of the request, not as the post is updated.
 * The block editor saves the featured image after the content, in the same request, so right
 * after the update an image that has just been made the featured image still looks unused.
 *
 * @package wp-kaliedo
 */

namespace WP_Kaliedo\Classes\Rendered_Images;

use WP_Kaliedo\Traits\Singleton;
use WP_Post;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Deletes the rendered images that posts stop using.
 */
class Cleanup {

	use Singleton;

	/**
	 * IDs of the images of saved posts, which are looked at when the request ends.
	 *
	 * @var int[]
	 */
	private $pending = array();

	/**
	 * Adds the hooks.
	 *
	 * @return void
	 */
	protected function init() {
		add_action( 'post_updated', array( $this, 'clean_up_saved_post' ), 10, 3 );
		add_action( 'deleted_post', array( $this, 'clean_up_deleted_post' ), 10, 2 );
		add_action( 'shutdown', array( $this, 'delete_pending' ) );
	}

	/**
	 * Cleans up after a post is saved. Picks the images it showed before, and those
	 * uploaded to it over a day ago, which includes renders that were replaced before ever
	 * being saved. A newer one may still be in the editor of somebody who has not saved yet.
	 * They are looked at, and deleted if unused, by delete_pending() at the end of the request.
	 *
	 * @param int     $post_id     Post ID.
	 * @param WP_Post $post_after  The saved post.
	 * @param WP_Post $post_before The post as it was.
	 *
	 * @return void
	 */
	public function clean_up_saved_post( $post_id, $post_after, $post_before ) {
		// An autosave is not the author saving, so the old image may still be wanted back.
		if ( 'revision' === $post_after->post_type || ( defined( 'DOING_AUTOSAVE' ) && DOING_AUTOSAVE ) ) {
			return;
		}

		$uploaded = get_posts(
			array(
				'post_type'   => 'attachment',
				'post_status' => 'inherit',
				'post_parent' => $post_id,
				'date_query'  => array( array( 'before' => '1 day ago' ) ),
				'meta_key'    => Rendered_Images::META_KEY, // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_meta_key -- Only the attachments of one post.
				'fields'      => 'ids',
				'numberposts' => -1,
			)
		);

		$this->pending = array_merge( $this->pending, Image_Usage::get_ids( $post_before->post_content ), $uploaded );
	}

	/**
	 * Deletes the pending images that are not used. This is the end of the request, so the
	 * featured image and the other data of the save are stored.
	 *
	 * @return void
	 */
	public function delete_pending() {
		$ids           = $this->pending;
		$this->pending = array();

		$this->delete_unused( $ids );
	}

	/**
	 * Cleans up after a post is deleted for good. A trashed post keeps its images.
	 *
	 * @param int     $post_id Post ID.
	 * @param WP_Post $post    The deleted post.
	 *
	 * @return void
	 */
	public function clean_up_deleted_post( $post_id, $post ) {
		if ( 'revision' !== $post->post_type ) {
			$this->delete_unused( Image_Usage::get_ids( $post->post_content ) );
		}
	}

	/**
	 * Deletes those of the given images that were rendered by this plugin and are not used.
	 *
	 * @param int[] $ids Attachment IDs.
	 *
	 * @return void
	 */
	private function delete_unused( $ids ) {
		foreach ( array_unique( $ids ) as $id ) {
			if ( get_post_meta( $id, Rendered_Images::META_KEY, true ) && ! Image_Usage::is_used( $id ) ) {
				wp_delete_attachment( $id, true );
			}
		}
	}
}
