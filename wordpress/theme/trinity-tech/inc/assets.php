<?php
/**
 * Enqueues the prebuilt front-end bundles listed in the Vite manifest
 * (assets/.vite/manifest.json, written by `npm run wp:build`).
 *
 * WordPress never builds anything: the theme zip ships the compiled files.
 *
 * @package TrinityTech\Theme
 */

declare(strict_types=1);

defined( 'ABSPATH' ) || exit;

/**
 * Bundles for public pages: 'core' (design CSS, smooth scroll, reveals) and
 * 'app' (the React islands; each page body loads as its own chunk).
 *
 * @return string[] Manifest entry keys.
 */
function trinity_tech_bundles_for_route(): array {
	return array( 'core.ts', 'app.tsx' );
}

/** Pages whose body is replaced by its React island (the rest are PHP only). */
function trinity_tech_island_page(): string {
	if ( is_404() ) {
		return '';
	}
	$page = trinity_tech_page();
	if ( '' === $page ) {
		return is_front_page() ? 'home' : '';
	}
	$islands = array( 'work', 'case-study', 'services', 'about', 'project', 'contact', 'track' );
	return in_array( $page, $islands, true ) ? $page : '';
}

/** @return array<string,array<string,mixed>> */
function trinity_tech_manifest(): array {
	static $manifest = null;
	if ( null === $manifest ) {
		$file     = TRINITY_TECH_THEME_DIR . '/assets/.vite/manifest.json';
		$raw      = is_readable( $file ) ? file_get_contents( $file ) : false; // phpcs:ignore WordPress.WP.AlternativeFunctions
		$decoded  = false === $raw ? null : json_decode( $raw, true );
		$manifest = is_array( $decoded ) ? $decoded : array();
	}
	return $manifest;
}

/**
 * CSS files for an entry, including CSS of the chunks it imports.
 *
 * @param array<string,bool> $seen
 * @return string[]
 */
function trinity_tech_manifest_css( string $key, array &$seen = array() ): array {
	$manifest = trinity_tech_manifest();
	if ( isset( $seen[ $key ] ) || ! isset( $manifest[ $key ] ) ) {
		return array();
	}
	$seen[ $key ] = true;
	$css          = $manifest[ $key ]['css'] ?? array();
	foreach ( $manifest[ $key ]['imports'] ?? array() as $import ) {
		$css = array_merge( $css, trinity_tech_manifest_css( (string) $import, $seen ) );
	}
	return array_values( array_unique( $css ) );
}

add_action(
	'wp_enqueue_scripts',
	static function (): void {
		$manifest = trinity_tech_manifest();
		$base     = get_theme_file_uri( 'assets/' );

		// Same families as the React site's index.html (self-hosting is a phase 8 item).
		wp_enqueue_style(
			'trinity-tech-fonts',
			'https://fonts.googleapis.com/css2?family=Cinzel:wght@500;600;700;800&family=Playfair+Display:wght@500;600;700;800&family=Inter:wght@400;500;600;700&family=Outfit:wght@500;600;700;800&family=Space+Grotesk:wght@500;600;700&family=JetBrains+Mono:wght@500&display=swap',
			array(),
			null
		);

		$seen_css = array();
		foreach ( trinity_tech_bundles_for_route() as $key ) {
			if ( ! isset( $manifest[ $key ]['file'] ) ) {
				continue; // Build not run yet: the page still renders (unstyled).
			}
			$handle = 'trinity-tech-' . sanitize_key( pathinfo( $key, PATHINFO_FILENAME ) );
			foreach ( trinity_tech_manifest_css( $key ) as $css ) {
				if ( isset( $seen_css[ $css ] ) ) {
					continue; // CSS shared by both bundles is linked once.
				}
				$seen_css[ $css ] = true;
				wp_enqueue_style( 'trinity-tech-' . sanitize_key( $css ), $base . $css, array(), null );
			}
			wp_enqueue_script_module( $handle, $base . $manifest[ $key ]['file'], array(), null );
		}
	}
);

add_filter(
	'wp_resource_hints',
	static function ( array $urls, string $relation ): array {
		if ( 'preconnect' === $relation ) {
			$urls[] = 'https://fonts.googleapis.com';
			$urls[] = array(
				'href'        => 'https://fonts.gstatic.com',
				'crossorigin' => 'anonymous',
			);
		}
		return $urls;
	},
	10,
	2
);
