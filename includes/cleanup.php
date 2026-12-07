<?php
/**
 * Deletes rendered images that are no longer used.
 *
 * The editor marks the images it renders, so no other file is ever deleted. They are
 * looked at when a post is saved or deleted for good, and not before: until then the
 * saved content still shows the old image.
 *
 * @package wp-kaliedo
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Marks an image as rendered by this plugin. Keep in step with render/controls.tsx.
 */
const WP_KALIEDO_RENDER_META = '_wp_kaliedo_render';

/**
 * Lets the editor mark an image while it uploads it.
 */
function wp_kaliedo_register_meta() {
	register_post_meta(
		'attachment',
		WP_KALIEDO_RENDER_META,
		array(
			'type'          => 'boolean',
			'single'        => true,
			'show_in_rest'  => true,
			'auth_callback' => static function ( $allowed, $meta_key, $post_id ) {
				return current_user_can( 'edit_post', $post_id );
			},
		)
	);
}
add_action( 'init', 'wp_kaliedo_register_meta' );

/**
 * Gets the IDs of the Media Library images in some content.
 *
 * @param string $content Post content.
 * @return int[] Attachment IDs.
 */
function wp_kaliedo_get_image_ids( $content ) {
	preg_match_all( '/wp-image-(\d+)/', $content, $matches );

	return array_map( 'intval', $matches[1] );
}

/**
 * Tells whether an image is shown anywhere: in a post, template or pattern, in a block
 * widget, or as a featured image. Revisions do not count.
 *
 * @param int $id Attachment ID.
 * @return bool Whether it is in use.
 */
function wp_kaliedo_is_image_used( $id ) {
	global $wpdb;

	// Not followed by a digit, so image 1 is not found in "wp-image-12".
	$pattern = "wp-image-{$id}([^0-9]|$)";

	// phpcs:ignore WordPress.DB.DirectDatabaseQuery -- WP_Query cannot search for a pattern, and the answer must be current.
	$in_post = $wpdb->get_var( $wpdb->prepare( "SELECT ID FROM $wpdb->posts WHERE post_type <> 'revision' AND post_content REGEXP %s LIMIT 1", $pattern ) );

	// phpcs:ignore WordPress.DB.DirectDatabaseQuery -- As above.
	$is_featured = $wpdb->get_var( $wpdb->prepare( "SELECT post_id FROM $wpdb->postmeta WHERE meta_key = '_thumbnail_id' AND meta_value = %d LIMIT 1", $id ) );

	$widgets = array_column( array_filter( (array) get_option( 'widget_block' ), 'is_array' ), 'content' );

	return $in_post || $is_featured || preg_match( "/$pattern/m", implode( "\n", $widgets ) );
}

/**
 * Deletes those of the given images that were rendered by this plugin and are not used.
 *
 * @param int[] $ids Attachment IDs.
 */
function wp_kaliedo_delete_unused_renders( $ids ) {
	foreach ( array_unique( $ids ) as $id ) {
		if ( get_post_meta( $id, WP_KALIEDO_RENDER_META, true ) && ! wp_kaliedo_is_image_used( $id ) ) {
			wp_delete_attachment( $id, true );
		}
	}
}

/**
 * Cleans up after a post is saved. Looks at the images it showed before, and at those
 * uploaded to it, which includes renders that were replaced before ever being saved.
 *
 * @param int     $post_id     Post ID.
 * @param WP_Post $post_after  The saved post.
 * @param WP_Post $post_before The post as it was.
 */
function wp_kaliedo_clean_up_saved_post( $post_id, $post_after, $post_before ) {
	// An autosave is not the author saving, so the old image may still be wanted back.
	if ( 'revision' === $post_after->post_type || ( defined( 'DOING_AUTOSAVE' ) && DOING_AUTOSAVE ) ) {
		return;
	}

	$uploaded = get_posts(
		array(
			'post_type'   => 'attachment',
			'post_status' => 'inherit',
			'post_parent' => $post_id,
			'meta_key'    => WP_KALIEDO_RENDER_META, // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_meta_key -- Only the attachments of one post.
			'fields'      => 'ids',
			'numberposts' => -1,
		)
	);

	wp_kaliedo_delete_unused_renders( array_merge( wp_kaliedo_get_image_ids( $post_before->post_content ), $uploaded ) );
}
add_action( 'post_updated', 'wp_kaliedo_clean_up_saved_post', 10, 3 );

/**
 * Cleans up after a post is deleted for good. A trashed post keeps its images.
 *
 * @param int     $post_id Post ID.
 * @param WP_Post $post    The deleted post.
 */
function wp_kaliedo_clean_up_deleted_post( $post_id, $post ) {
	if ( 'revision' !== $post->post_type ) {
		wp_kaliedo_delete_unused_renders( wp_kaliedo_get_image_ids( $post->post_content ) );
	}
}
add_action( 'deleted_post', 'wp_kaliedo_clean_up_deleted_post', 10, 2 );
