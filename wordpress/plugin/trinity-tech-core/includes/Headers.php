<?php
/**
 * Front-end security headers, ported from vercel.json.
 *
 * send_headers fires for front-end requests only, so wp-admin (which frames
 * its own previews) is unaffected.
 *
 * @package TrinityTech\Core
 */

declare(strict_types=1);

namespace TrinityTech\Core;

defined( 'ABSPATH' ) || exit;

final class Headers {

	public function register(): void {
		add_action( 'send_headers', array( $this, 'send' ) );
	}

	public function send(): void {
		header( 'X-Content-Type-Options: nosniff' );
		header( 'Referrer-Policy: strict-origin-when-cross-origin' );
		header( 'X-Frame-Options: DENY' );
		header( 'Permissions-Policy: camera=(), microphone=(), geolocation=()' );

		if ( self::is_private_path( self::request_path() ) ) {
			header( 'X-Robots-Tag: noindex, nofollow, noarchive' );
		}
	}

	/** Same pattern as vercel.json: /(spideyy|admin|api)(.*) */
	public static function is_private_path( string $path ): bool {
		return 1 === preg_match( '#^/(spideyy|admin|api)#', $path );
	}

	public static function request_path(): string {
		$uri  = isset( $_SERVER['REQUEST_URI'] ) ? esc_url_raw( wp_unslash( $_SERVER['REQUEST_URI'] ) ) : '/';
		$path = (string) wp_parse_url( $uri, PHP_URL_PATH );
		$home = (string) wp_parse_url( home_url( '/' ), PHP_URL_PATH );
		// Support WordPress installed in a sub-directory.
		if ( '/' !== $home && 0 === strpos( $path, rtrim( $home, '/' ) ) ) {
			$path = substr( $path, strlen( rtrim( $home, '/' ) ) );
		}
		return '' === $path ? '/' : $path;
	}
}
