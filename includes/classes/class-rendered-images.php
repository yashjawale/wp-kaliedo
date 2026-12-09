<?php
/**
 * Marks the images the editor renders, and deletes them when they are no longer used.
 *
 * The editor marks the images it renders, so no other file is ever deleted. They are
 * looked at when a post is saved or deleted for good, and not before: until then the
 * saved content still shows the old image.
 *
 * @package wp-kaliedo
 */

namespace WP_Kaliedo\Classes;

use WP_Kaliedo\Traits\Singleton;
use WP_Post;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Keeps track of the rendered images in the Media Library.
 */
class Rendered_Images {

	use Singleton;

	/**
	 * Meta key that marks an image as rendered by this plugin. Keep in step with
	 * render/controls.tsx.
	 */
	const META_KEY = '_wp_kaliedo_render';

	/**
	 * Adds the hooks.
	 *
	 * @return void
	 */
	protected function init() {
		add_action( 'init', array( $this, 'register_meta' ) );
		add_action( 'post_updated', array( $this, 'clean_up_saved_post' ), 10, 3 );
		add_action( 'deleted_post', array( $this, 'clean_up_deleted_post' ), 10, 2 );
	}

	/**
	 * Lets the editor mark an image while it uploads it.
	 *
	 * @return void
	 */
	public function register_meta() {
		register_post_meta(
			'attachment',
			self::META_KEY,
			array(
				'type'          => 'boolean',
				'single'        => true,
				'show_in_rest'  => true,
				/**
				 * Lets users who can edit the image mark it.
				 *
				 * @param bool   $allowed  Whether the user is allowed.
				 * @param string $meta_key Meta key.
				 * @param int    $post_id  Attachment ID.
				 * @return bool Whether the user may.
				 */
				'auth_callback' => static function ( $allowed, $meta_key, $post_id ) {
					return current_user_can( 'edit_post', $post_id );
				},
			)
		);
	}

	/**
	 * Cleans up after a post is saved. Looks at the images it showed before, and at those
	 * uploaded to it over a day ago, which includes renders that were replaced before ever
	 * being saved. A newer one may still be in the editor of somebody who has not saved yet.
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
				'meta_key'    => self::META_KEY, // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_meta_key -- Only the attachments of one post.
				'fields'      => 'ids',
				'numberposts' => -1,
			)
		);

		$this->delete_unused( array_merge( Image_Usage::get_ids( $post_before->post_content ), $uploaded ) );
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
			if ( get_post_meta( $id, self::META_KEY, true ) && ! Image_Usage::is_used( $id ) ) {
				wp_delete_attachment( $id, true );
			}
		}
	}
}
