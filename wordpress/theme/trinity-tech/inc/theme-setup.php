<?php
/**
 * Theme supports and head clean-up.
 *
 * @package TrinityTech\Theme
 */

declare(strict_types=1);

defined( 'ABSPATH' ) || exit;

add_action(
	'after_setup_theme',
	static function (): void {
		add_theme_support( 'title-tag' );
		add_theme_support( 'html5', array( 'script', 'style', 'navigation-widgets' ) );
		add_theme_support( 'responsive-embeds' );
	}
);

// Emoji scripts, block-library CSS and global styles are not used by this design.
remove_action( 'wp_head', 'print_emoji_detection_script', 7 );
remove_action( 'wp_print_styles', 'print_emoji_styles' );
add_action(
	'wp_enqueue_scripts',
	static function (): void {
		wp_dequeue_style( 'wp-block-library' );
		wp_dequeue_style( 'wp-block-library-theme' );
		wp_dequeue_style( 'global-styles' );
		wp_dequeue_style( 'classic-theme-styles' );
	},
	100
);

// "<page> — <seoTitle>", or just seoTitle on the home page (same as App.tsx).
add_filter(
	'pre_get_document_title',
	static function ( string $title ): string {
		$site_title = (string) ( trinity_tech_site()['seoTitle'] ?? 'Trinity Tech' );
		if ( is_front_page() && '' === trinity_tech_page() ) {
			return $site_title;
		}
		$route = trinity_tech_route_title();
		return '' !== $route ? $route . ' — ' . $site_title : $title;
	}
);

add_filter(
	'body_class',
	static function ( array $classes ): array {
		$page      = trinity_tech_page();
		$classes[] = 'tt-route-' . ( '' !== $page ? $page : ( is_front_page() ? 'home' : 'other' ) );
		return $classes;
	}
);
