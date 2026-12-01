<?php
/**
 * Server-side rendering of the WP Kaliedo block.
 *
 * @package wp-kaliedo
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}
?>
<p <?php echo get_block_wrapper_attributes(); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- get_block_wrapper_attributes() returns escaped attributes. ?>>
	<?php esc_html_e( 'WP Kaliedo', 'wp-kaliedo' ); ?>
</p>
