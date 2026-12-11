<?php
/**
 * Small template helpers.
 *
 * @package TrinityTech\Theme
 */

declare(strict_types=1);

defined( 'ABSPATH' ) || exit;

/** URL of a file in assets/images (copied from the React site's public/ folder). */
function trinity_tech_image( string $path ): string {
	return get_theme_file_uri( 'assets/images/' . ltrim( $path, '/' ) );
}

/** Root-relative site URL for a fixed route, e.g. trinity_tech_url('/work'). */
function trinity_tech_url( string $path = '/' ): string {
	return home_url( $path );
}

/** The data-route value App.tsx sets on <html> (pages tune the star background with it). */
function trinity_tech_route_path(): string {
	$page = trinity_tech_page();
	if ( 'case-study' === $page ) {
		return '/work/' . sanitize_title( (string) get_query_var( 'tt_slug' ) );
	}
	return '' === $page ? '/' : '/' . $page;
}

/** Inline SVG for the few lucide icons used in the static chrome (24px grid, stroke 2). */
function trinity_tech_icon( string $name, int $size = 18 ): string {
	$paths = array(
		'arrow-right'    => '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
		'arrow-up-right' => '<path d="M7 7h10v10"/><path d="M7 17 17 7"/>',
	);
	if ( ! isset( $paths[ $name ] ) ) {
		return '';
	}
	return sprintf(
		'<svg xmlns="http://www.w3.org/2000/svg" width="%1$d" height="%1$d" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">%2$s</svg>',
		$size,
		$paths[ $name ]
	);
}
