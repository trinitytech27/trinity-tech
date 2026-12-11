<?php
/**
 * Server-side configuration.
 *
 * Values come from wp-config.php constants named TT_<NAME> (for example
 * TT_SUPABASE_SERVICE_ROLE_KEY). For local development only, an environment
 * variable with the same name is accepted as a fallback.
 *
 * Never store these values in the database, the repository, HTML or JS.
 * Missing required values make the dependent feature fail closed (HTTP 503),
 * exactly like the current Node handler.
 *
 * @package TrinityTech\Core
 */

declare(strict_types=1);

namespace TrinityTech\Core;

defined( 'ABSPATH' ) || exit;

final class Config {

	/** Names the plugin understands (without the TT_ prefix). Names only, never values. */
	public const KNOWN = array(
		'SUPABASE_URL',
		'SUPABASE_ANON_KEY',
		'SUPABASE_SERVICE_ROLE_KEY',
		'ADMIN_PIN_VERIFIERS',
		'ADMIN_PIN_VERIFIER',
		'RATE_LIMIT_SALT',
		'SITE_URL',
		'ALLOWED_ORIGINS',
		'TRUSTED_IP_HEADER',
		'OPENAI_API_KEY',
		'OPENAI_MODEL',
		'SMTP_HOST',
		'SMTP_PORT',
		'SMTP_SECURE',
		'SMTP_USER',
		'SMTP_PASS',
		'SMTP_FROM_EMAIL',
		'OWNER_NOTIFICATION_EMAIL',
		'RESEND_API_KEY',
		'RESEND_FROM_EMAIL',
	);

	public static function get( string $name, string $fallback = '' ): string {
		$constant = 'TT_' . $name;
		if ( defined( $constant ) ) {
			$value = constant( $constant );
			return is_scalar( $value ) ? trim( (string) $value ) : $fallback;
		}
		if ( self::is_local() ) {
			$env = getenv( $constant );
			if ( false !== $env && '' !== $env ) {
				return trim( $env );
			}
		}
		return $fallback;
	}

	public static function has( string $name ): bool {
		return '' !== self::get( $name );
	}

	/** True when every named value is present. */
	public static function has_all( string ...$names ): bool {
		foreach ( $names as $name ) {
			if ( ! self::has( $name ) ) {
				return false;
			}
		}
		return true;
	}

	/** Supabase is usable server-side (service role available). */
	public static function backend_ready(): bool {
		return self::has_all( 'SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY' );
	}

	/** Canonical public origin, e.g. https://example.com (no trailing slash). */
	public static function site_url(): string {
		$url = self::get( 'SITE_URL' );
		if ( '' === $url ) {
			$url = home_url();
		}
		return untrailingslashit( $url );
	}

	public static function is_local(): bool {
		return in_array( wp_get_environment_type(), array( 'local', 'development' ), true );
	}
}
