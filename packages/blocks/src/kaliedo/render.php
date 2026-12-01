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
<p <?php echo get_block_wrapper_attributes(); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?>>
	<?php esc_html_e( 'WP Kaliedo', 'wp-kaliedo' ); ?>
</p>
