<?php
/**
 * Request-origin allow-list (port of isAllowedOrigin in server/security.mjs).
 *
 * The Vercel-specific origins and preview regexes are dropped: the allowed
 * set is this site's own origin, TT_SITE_URL and any TT_ALLOWED_ORIGINS
 * (comma separated, e.g. a staging host). Loopback origins on any port are
 * accepted only when WP_ENVIRONMENT_TYPE is local or development.
 *
 * @package TrinityTech\Core
 */

declare(strict_types=1);

namespace TrinityTech\Core\Security;

use TrinityTech\Core\Config;

defined( 'ABSPATH' ) || exit;

final class Origin {

	public static function is_allowed( ?string $origin ): bool {
		if ( null === $origin || '' === trim( $origin ) ) {
			return false;
		}
		$clean = self::normalise( $origin );
		if ( '' === $clean ) {
			return false;
		}
		if ( in_array( $clean, self::allowed(), true ) ) {
			return true;
		}
		if ( Config::is_local() ) {
			return 1 === preg_match( '#^http://(localhost|127\.0\.0\.1|\[::1\])(:\d{1,5})?$#', $clean );
		}
		return false;
	}

	/** @return string[] */
	public static function allowed(): array {
		$list = array( self::normalise( home_url() ), self::normalise( Config::site_url() ) );
		foreach ( explode( ',', Config::get( 'ALLOWED_ORIGINS' ) ) as $extra ) {
			$list[] = self::normalise( $extra );
		}
		return array_values( array_unique( array_filter( $list ) ) );
	}

	/** Reduce a URL to scheme://host[:port], lower-cased; '' when invalid. */
	public static function normalise( string $url ): string {
		$parts = wp_parse_url( trim( $url ) );
		if ( ! is_array( $parts ) || empty( $parts['scheme'] ) || empty( $parts['host'] ) ) {
			return '';
		}
		$scheme = strtolower( $parts['scheme'] );
		if ( 'https' !== $scheme && 'http' !== $scheme ) {
			return '';
		}
		$origin = $scheme . '://' . strtolower( $parts['host'] );
		if ( ! empty( $parts['port'] ) ) {
			$origin .= ':' . (int) $parts['port'];
		}
		return $origin;
	}
}
