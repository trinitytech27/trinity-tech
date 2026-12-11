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
function trinity_tech_icon( string $name, int $size = 18, float $stroke = 2 ): string {
	$paths = array(
		'arrow-right'    => '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
		'arrow-up-right' => '<path d="M7 7h10v10"/><path d="M7 17 17 7"/>',
		// Lucide (ISC licence), same glyphs as the React menu.
		'house'          => '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
		'briefcase'      => '<path d="M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/><rect width="20" height="14" x="2" y="6" rx="2"/>',
		'layers'         => '<path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z"/><path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12"/><path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17"/>',
		'users'          => '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
		'send'           => '<path d="M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z"/><path d="m21.854 2.147-10.94 10.939"/>',
		'radar'          => '<path d="M19.07 4.93A10 10 0 0 0 6.99 3.34"/><path d="M4 6h.01"/><path d="M2.29 9.62A10 10 0 1 0 21.31 8.35"/><path d="M16.24 7.76A6 6 0 1 0 8.23 16.67"/><path d="M12 18h.01"/><path d="M17.99 11.66A6 6 0 0 1 15.77 16.67"/><circle cx="12" cy="12" r="2"/><path d="m13.41 10.59 5.66-5.66"/>',
	);
	if ( ! isset( $paths[ $name ] ) ) {
		return '';
	}
	return sprintf(
		'<svg xmlns="http://www.w3.org/2000/svg" width="%1$d" height="%1$d" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="%3$s" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">%2$s</svg>',
		$size,
		$paths[ $name ],
		rtrim( rtrim( number_format( $stroke, 2, '.', '' ), '0' ), '.' )
	);
}

/**
 * Page heading for the server-rendered copy of an island page (same words as
 * the React PageHero). Visitors with JS see the animated hero instead.
 */
function trinity_tech_fallback_hero( string $kicker, string $title, string $accent, string $sub = '' ): void {
	printf(
		'<header class="tt-ph wrap" data-section="%1$s"><span class="eyebrow">%2$s</span><h1>%3$s <em>%4$s</em></h1>%5$s</header>',
		esc_attr( $kicker ),
		esc_html( $kicker ),
		esc_html( $title ),
		esc_html( $accent ),
		'' !== $sub ? '<p class="lede">' . esc_html( $sub ) . '</p>' : ''
	);
}

/** A titled list of {title, desc} cards from content.json. */
function trinity_tech_fallback_cards( array $items, string $title_key = 'title', string $desc_key = 'desc' ): void {
	echo '<ul class="tt-fallback-list">';
	foreach ( $items as $item ) {
		if ( ! is_array( $item ) ) {
			continue;
		}
		printf(
			'<li><h3>%1$s</h3><p>%2$s</p></li>',
			esc_html( (string) ( $item[ $title_key ] ?? '' ) ),
			esc_html( (string) ( $item[ $desc_key ] ?? '' ) )
		);
	}
	echo '</ul>';
}
