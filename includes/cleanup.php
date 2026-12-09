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
 * Tells whether an image is used anywhere: in a post, template or pattern (as an image, or
 * as the image of another Kaliedo block), in a block widget, as a featured image, or as the
 * site logo or icon. Revisions do not count.
 *
 * @param int $id Attachment ID.
 * @return bool Whether it is in use.
 */
function wp_kaliedo_is_image_used( $id ) {
	global $wpdb;

	$file = (string) get_post_meta( $id, '_wp_attached_file', true );

	// Without a file name there is nothing to look for, so keep the image.
	if ( '' === $file ) {
		return true;
	}

	// The address of the file or of one of its sizes (name-300x200.webp), but not of
	// another file whose name starts the same (name-1.webp).
	$pattern = preg_quote( preg_replace( '/\.[^.]+$/', '', $file ), '#' ) . '(-[0-9]+x[0-9]+)?\.';

	// phpcs:ignore WordPress.DB.DirectDatabaseQuery -- WP_Query cannot search for a pattern, and the answer must be current.
	$in_post = $wpdb->get_var( $wpdb->prepare( "SELECT ID FROM $wpdb->posts WHERE post_type <> 'revision' AND post_content REGEXP %s LIMIT 1", $pattern ) );

	// phpcs:ignore WordPress.DB.DirectDatabaseQuery -- As above.
	$is_featured = $wpdb->get_var( $wpdb->prepare( "SELECT post_id FROM $wpdb->postmeta WHERE meta_key = '_thumbnail_id' AND meta_value = %d LIMIT 1", $id ) );

	$is_site_image = in_array( $id, array( (int) get_option( 'site_logo' ), (int) get_option( 'site_icon' ) ), true );
	$widgets       = array_column( array_filter( (array) get_option( 'widget_block' ), 'is_array' ), 'content' );

	return $in_post || $is_featured || $is_site_image || preg_match( "#$pattern#", implode( "\n", $widgets ) );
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
 * uploaded to it over a day ago, which includes renders that were replaced before ever
 * being saved. A newer one may still be in the editor of somebody who has not saved yet.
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
			'date_query'  => array( array( 'before' => '1 day ago' ) ),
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
