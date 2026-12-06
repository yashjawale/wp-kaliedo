<?php
/**
 * Settings page under Appearance, with the "Render image" option.
 *
 * @package wp-kaliedo
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Registers the option and the fields of the settings page.
 */
function wp_kaliedo_register_settings() {
	register_setting(
		'wp_kaliedo',
		'wp_kaliedo_render_image',
		array(
			'type'              => 'boolean',
			'default'           => false,
			'sanitize_callback' => 'rest_sanitize_boolean',
		)
	);

	add_settings_section( 'wp_kaliedo_performance', __( 'Performance', 'wp-kaliedo' ), '__return_false', 'wp-kaliedo' );

	add_settings_field(
		'wp_kaliedo_render_image',
		__( 'Render image', 'wp-kaliedo' ),
		'wp_kaliedo_render_image_field',
		'wp-kaliedo',
		'wp_kaliedo_performance',
		array( 'label_for' => 'wp_kaliedo_render_image' )
	);
}
add_action( 'admin_init', 'wp_kaliedo_register_settings' );

/**
 * Prints the "Render image" checkbox.
 */
function wp_kaliedo_render_image_field() {
	?>
	<label for="wp_kaliedo_render_image">
		<input type="checkbox" id="wp_kaliedo_render_image" name="wp_kaliedo_render_image" value="1" <?php checked( get_option( 'wp_kaliedo_render_image' ) ); ?>>
		<?php esc_html_e( 'Show the Kaliedo effect as an image on the front end', 'wp-kaliedo' ); ?>
	</label>
	<p class="description">
		<?php esc_html_e( 'Instead of building the effect with CSS, the site serves a regular image with srcset. This is lighter for low-end devices. The block editor draws the images when you save a post, so posts saved before this was turned on need to be saved again. Until a block has its images, and for blocks that use a built-in pattern or an image that is not from the media library, the site uses CSS.', 'wp-kaliedo' ); ?>
	</p>
	<?php
}

/**
 * Adds the settings page to the Appearance menu.
 */
function wp_kaliedo_add_settings_page() {
	add_theme_page(
		__( 'Kaliedo', 'wp-kaliedo' ),
		__( 'Kaliedo', 'wp-kaliedo' ),
		'manage_options',
		'wp-kaliedo',
		'wp_kaliedo_render_settings_page'
	);
}
add_action( 'admin_menu', 'wp_kaliedo_add_settings_page' );

/**
 * Prints the settings page.
 */
function wp_kaliedo_render_settings_page() {
	?>
	<div class="wrap">
		<h1><?php echo esc_html( get_admin_page_title() ); ?></h1>
		<?php
		// WordPress shows the "Settings saved." notice itself only on pages under Settings.
		settings_errors();
		?>
		<form method="post" action="options.php">
			<?php
			settings_fields( 'wp_kaliedo' );
			do_settings_sections( 'wp-kaliedo' );
			submit_button();
			?>
		</form>
	</div>
	<?php
}
