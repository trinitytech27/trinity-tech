<?php
/**
 * The private owner dashboard at /spideyy (and /admin -> /spideyy).
 *
 * The page itself is an empty, uncached, noindex shell. Everything the
 * dashboard shows comes from /api/admin, which enforces authentication and
 * authorisation server-side (and again in Supabase RLS). WordPress user
 * accounts are not involved; wp-admin stays a separate host-level login.
 *
 * @package TrinityTech\Core
 */

declare(strict_types=1);

namespace TrinityTech\Core;

use TrinityTech\Core\Http\Response;

defined( 'ABSPATH' ) || exit;

final class Spideyy {

	public const QUERY_VAR = 'tt_spideyy';

	public function register(): void {
		add_action( 'init', array( $this, 'add_rewrite_rules' ) );
		add_filter( 'query_vars', array( $this, 'query_vars' ) );
		add_action( 'parse_request', array( $this, 'maybe_render' ), 1 );

		// WordPress core redirects /admin to /wp-admin/. Here /admin must keep
		// its existing meaning: a permanent redirect to /spideyy.
		add_action(
			'init',
			static function (): void {
				remove_action( 'template_redirect', 'wp_redirect_admin_locations', 1000 );
			}
		);
	}

	public function add_rewrite_rules(): void {
		add_rewrite_rule( '^spideyy/?$', 'index.php?' . self::QUERY_VAR . '=dashboard', 'top' );
		add_rewrite_rule( '^admin/?$', 'index.php?' . self::QUERY_VAR . '=redirect', 'top' );
	}

	/** @param string[] $vars */
	public function query_vars( array $vars ): array {
		$vars[] = self::QUERY_VAR;
		return $vars;
	}

	public function maybe_render( \WP $wp ): void {
		$mode = $wp->query_vars[ self::QUERY_VAR ] ?? '';
		if ( 'redirect' === $mode ) {
			wp_safe_redirect( home_url( '/spideyy' ), 301 );
			exit;
		}
		if ( 'dashboard' !== $mode ) {
			return;
		}

		Response::no_cache();
		status_header( 200 );
		header( 'Content-Type: text/html; charset=utf-8' );
		header( 'X-Robots-Tag: noindex, nofollow, noarchive' );
		header( 'X-Frame-Options: DENY' );
		header( 'Referrer-Policy: same-origin' );

		$bundle = self::bundle();
		require PLUGIN_DIR . '/templates/spideyy.php';
		exit;
	}

	/**
	 * Compiled dashboard assets from the Vite manifest, or null before the
	 * dashboard bundle exists (built in phase 6).
	 *
	 * @return array{js:string,css:string[]}|null
	 */
	public static function bundle(): ?array {
		$manifest_file = PLUGIN_DIR . '/assets/spideyy/.vite/manifest.json';
		if ( ! is_readable( $manifest_file ) ) {
			return null;
		}
		$manifest = json_decode( (string) file_get_contents( $manifest_file ), true ); // phpcs:ignore WordPress.WP.AlternativeFunctions
		$entry    = is_array( $manifest ) ? ( $manifest['spideyy.ts'] ?? null ) : null;
		if ( ! is_array( $entry ) || empty( $entry['file'] ) ) {
			return null;
		}
		$base = plugins_url( 'assets/spideyy/', PLUGIN_FILE );
		return array(
			'js'  => $base . $entry['file'],
			'css' => array_map(
				static fn ( string $css ): string => $base . $css,
				isset( $entry['css'] ) && is_array( $entry['css'] ) ? $entry['css'] : array()
			),
		);
	}
}
