<?php
/**
 * Finds out whether a Media Library image is shown anywhere.
 *
 * @package wp-kaliedo
 */

namespace WP_Kaliedo\Classes\Rendered_Images;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Looks for the places a Media Library image can be used.
 */
class Image_Usage {

	/**
	 * Gets the IDs of the Media Library images in some content.
	 *
	 * @param string $content Post content.
	 * @return int[] Attachment IDs.
	 */
	public static function get_ids( $content ) {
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
	public static function is_used( $id ) {
		global $wpdb;

		$file = (string) get_post_meta( $id, '_wp_attached_file', true );

		// Without a file name there is nothing to look for, so keep the image.
		if ( '' === $file ) {
			return true;
		}

		// The address of the file or of one of its sizes (name-300x200.webp), but not of
		// another file whose name starts the same (name-1.webp).
		$pattern = preg_quote( (string) preg_replace( '/\.[^.]+$/', '', $file ), '#' ) . '(-[0-9]+x[0-9]+)?\.';

		// phpcs:ignore WordPress.DB.DirectDatabaseQuery -- WP_Query cannot search for a pattern, and the answer must be current.
		$in_post = $wpdb->get_var( $wpdb->prepare( "SELECT ID FROM $wpdb->posts WHERE post_type <> 'revision' AND post_content REGEXP %s LIMIT 1", $pattern ) );

		// phpcs:ignore WordPress.DB.DirectDatabaseQuery -- As above.
		$is_featured = $wpdb->get_var( $wpdb->prepare( "SELECT post_id FROM $wpdb->postmeta WHERE meta_key = '_thumbnail_id' AND meta_value = %d LIMIT 1", $id ) );

		$is_site_image = in_array( $id, array( (int) get_option( 'site_logo' ), (int) get_option( 'site_icon' ) ), true );
		$widgets       = array_column( array_filter( (array) get_option( 'widget_block' ), 'is_array' ), 'content' );

		return $in_post || $is_featured || $is_site_image || preg_match( "#$pattern#", implode( "\n", $widgets ) );
	}
}
