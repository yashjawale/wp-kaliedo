<?php
/**
 * Swaps the CSS effect of the Kaliedo block for a rendered image on the front end.
 *
 * @package wp-kaliedo
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Replaces the CSS layers of a Kaliedo block with an image, if "Render image" is on.
 *
 * The block is saved with CSS markup, so this only changes what visitors get.
 * The image is drawn in the background (see renderer.php), so until it is ready,
 * or if it cannot be drawn, the CSS markup is kept.
 *
 * @param string $content Rendered block.
 * @param array  $block   Parsed block, with its attributes.
 * @return string Block markup.
 */
function wp_kaliedo_render_block_image( $content, $block ) {
	if ( ! get_option( 'wp_kaliedo_render_image' ) ) {
		return $content;
	}

	$block_type = WP_Block_Type_Registry::get_instance()->get_registered( 'wp-kaliedo/kaliedo' );
	$attrs      = $block_type ? $block_type->prepare_attributes_for_render( $block['attrs'] ) : null;
	$images     = $attrs ? wp_kaliedo_get_images( $attrs ) : null;

	if ( ! $images ) {
		return $content;
	}

	$widths = wp_kaliedo_image_widths();
	$srcset = array();
	foreach ( $widths as $width ) {
		$srcset[] = "{$images[ $width ]} {$width}w";
	}

	$is_radial = 'radial' === $attrs['pattern'];
	$class     = 'wp-block-wp-kaliedo-kaliedo__image';
	$image     = sprintf(
		'<img class="%1$s %1$s--%2$s" src="%3$s" srcset="%4$s" sizes="%5$s" width="%6$d" height="%7$d" alt="%8$s" loading="lazy" decoding="async">',
		esc_attr( $class ),
		$is_radial ? 'radial' : 'stripes',
		esc_url( $images[ max( $widths ) ] ),
		esc_attr( implode( ', ', $srcset ) ),
		// The radial image is drawn 120% as wide as the block, see style.scss.
		$is_radial ? '120vw' : '100vw',
		max( $widths ),
		$images['height'],
		esc_attr( $attrs['alt'] )
	);

	// The SVG filter is only needed by the CSS version. The background has no nested divs, so the first closing div ends it.
	$without_filter = preg_replace( '#<svg class="wp-block-wp-kaliedo-kaliedo__filter".*?</svg>#s', '', $content, 1 );
	$with_image     = preg_replace_callback(
		'#<div class="wp-block-wp-kaliedo-kaliedo__background[^"]*"[^>]*>.*?</div>#s',
		static function () use ( $image ) {
			return $image;
		},
		(string) $without_filter,
		1,
		$replaced
	);

	// Keep the CSS version if the markup is not what this expects.
	if ( ! $replaced ) {
		return $content;
	}

	// The average color of the image shows in the block until the image has loaded.
	if ( $images['color'] ) {
		$processor = new WP_HTML_Tag_Processor( $with_image );
		if ( $processor->next_tag( array( 'class_name' => 'wp-block-wp-kaliedo-kaliedo' ) ) ) {
			$style = (string) $processor->get_attribute( 'style' );
			$processor->set_attribute( 'style', ( $style ? rtrim( $style, ';' ) . ';' : '' ) . '--kaliedo-placeholder:' . $images['color'] );
			$with_image = $processor->get_updated_html();
		}
	}

	return $with_image;
}
add_filter( 'render_block_wp-kaliedo/kaliedo', 'wp_kaliedo_render_block_image', 10, 2 );
