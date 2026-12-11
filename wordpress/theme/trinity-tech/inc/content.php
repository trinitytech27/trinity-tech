<?php
/**
 * Content access for templates.
 *
 * - Dynamic content (projects, settings, SEO title) comes from the plugin via
 *   the 'trinity_tech/site' filter, which reads Supabase (seed as fallback).
 * - Static marketing copy (team, services, FAQs, booking types, contact) comes
 *   from data/content.json, which wordpress/build generates from the same
 *   src/content.ts and src/booking.ts the React site uses. One source of truth.
 *
 * @package TrinityTech\Theme
 */

declare(strict_types=1);

defined( 'ABSPATH' ) || exit;

/** @return array<string,mixed> */
function trinity_tech_site(): array {
	static $site = null;
	if ( null === $site ) {
		$from_plugin = apply_filters( 'trinity_tech/site', null );
		$site        = is_array( $from_plugin ) ? $from_plugin : array(
			'projects'         => array(),
			'seoTitle'         => 'Trinity Tech',
			'introEnabled'     => true,
			'assistantEnabled' => false,
		);
	}
	return $site;
}

/**
 * Static copy exported from src/content.ts + src/booking.ts.
 *
 * @return mixed The named export, or $fallback if the build has not run.
 */
function trinity_tech_content( string $key, $fallback = array() ) {
	static $content = null;
	if ( null === $content ) {
		$file    = TRINITY_TECH_THEME_DIR . '/data/content.json';
		$raw     = is_readable( $file ) ? file_get_contents( $file ) : false; // phpcs:ignore WordPress.WP.AlternativeFunctions
		$decoded = false === $raw ? null : json_decode( $raw, true );
		$content = is_array( $decoded ) ? $decoded : array();
	}
	return $content[ $key ] ?? $fallback;
}

/** @return array{email:string,phone:string,phoneHref:string,whatsapp:string,whatsappHref:string} */
function trinity_tech_contact(): array {
	$c = trinity_tech_content( 'mainContact' );
	return array(
		'email'        => (string) ( $c['email'] ?? '' ),
		'phone'        => (string) ( $c['phone'] ?? '' ),
		'phoneHref'    => (string) ( $c['phoneHref'] ?? '' ),
		'whatsapp'     => (string) ( $c['whatsapp'] ?? '' ),
		'whatsappHref' => (string) ( $c['whatsappHref'] ?? '' ),
	);
}
