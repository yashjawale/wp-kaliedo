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
		<?php esc_html_e( 'The site shows a ready-made image instead of building the effect with CSS. This is lighter for low-end devices.', 'wp-kaliedo' ); ?>
	</p>
	<p class="description">
		<?php esc_html_e( 'Images are made when you save a post, in any browser except Safari. For posts saved earlier, turn this on, save, and then use "Render existing images" below.', 'wp-kaliedo' ); ?>
	</p>
	<p class="description">
		<?php esc_html_e( 'CSS is still used for blocks that have no image yet, or that use a picture from outside the media library.', 'wp-kaliedo' ); ?>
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
 * Loads what the "Render existing images" button needs, on the settings page only.
 *
 * @param string $hook_suffix Admin page that is loading.
 */
function wp_kaliedo_enqueue_settings_assets( $hook_suffix ) {
	if ( 'appearance_page_wp-kaliedo' !== $hook_suffix || ! get_option( 'wp_kaliedo_render_image' ) ) {
		return;
	}

	wp_enqueue_script( 'wp-kaliedo-kaliedo-blocks' );
	wp_enqueue_style( 'wp-components' );
	wp_kaliedo_set_style_url();
}
add_action( 'admin_enqueue_scripts', 'wp_kaliedo_enqueue_settings_assets' );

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
		<?php if ( get_option( 'wp_kaliedo_render_image' ) ) : ?>
			<h2><?php esc_html_e( 'Existing content', 'wp-kaliedo' ); ?></h2>
			<p><?php esc_html_e( 'Draws the images that are missing from posts, pages, templates, patterns and block widgets. Your browser does the drawing, so keep this page open until it finishes.', 'wp-kaliedo' ); ?></p>
			<div id="wp-kaliedo-existing-images"></div>
		<?php endif; ?>
	</div>
	<?php
}
