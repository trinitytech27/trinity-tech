<?php
/**
 * Serves the existing /api/* contract from WordPress.
 *
 * Custom rewrites (not /wp-json) keep the URLs the front end already uses and
 * let this class control cookies and headers exactly. Dispatch happens on
 * parse_request, before WordPress runs its main query or any template code.
 *
 * Shared rules for every endpoint (same as server/handler.mjs):
 *  - JSON only, Cache-Control no-store, noindex.
 *  - OPTIONS: CORS headers only for an allowed Origin, then 204.
 *  - POST: an allowed Origin header is mandatory; body capped at 4.4 MB.
 *  - Errors return {"error": "<visitor-safe message>"}; internals go to the PHP log.
 *
 * @package TrinityTech\Core
 */

declare(strict_types=1);

namespace TrinityTech\Core\Api;

use TrinityTech\Core\Http\HttpError;
use TrinityTech\Core\Http\Request;
use TrinityTech\Core\Http\Response;
use TrinityTech\Core\Security\Origin;

defined( 'ABSPATH' ) || exit;

final class Router {

	public const QUERY_VAR = 'tt_api';

	/** Endpoint name => controller class. /api/spideyy is an alias of /api/admin. */
	private const ROUTES = array(
		'site'    => SiteController::class,
		'enquiry' => EnquiryController::class,
		'track'   => TrackController::class,
		'chat'    => ChatController::class,
		'admin'   => AdminController::class,
		'spideyy' => AdminController::class,
	);

	public function register(): void {
		add_action( 'init', array( $this, 'add_rewrite_rules' ) );
		add_filter( 'query_vars', array( $this, 'query_vars' ) );
		add_action( 'parse_request', array( $this, 'maybe_dispatch' ), 0 );
	}

	public function add_rewrite_rules(): void {
		$names = implode( '|', array_keys( self::ROUTES ) );
		add_rewrite_rule( '^api/(' . $names . ')/?$', 'index.php?' . self::QUERY_VAR . '=$matches[1]', 'top' );
	}

	/** @param string[] $vars */
	public function query_vars( array $vars ): array {
		$vars[] = self::QUERY_VAR;
		return $vars;
	}

	public function maybe_dispatch( \WP $wp ): void {
		$endpoint = $wp->query_vars[ self::QUERY_VAR ] ?? '';
		if ( ! is_string( $endpoint ) || ! isset( self::ROUTES[ $endpoint ] ) ) {
			return;
		}
		$this->dispatch( $endpoint )->send();
	}

	public function dispatch( string $endpoint ): Response {
		try {
			$method = isset( $_SERVER['REQUEST_METHOD'] ) ? strtoupper( sanitize_key( wp_unslash( $_SERVER['REQUEST_METHOD'] ) ) ) : 'GET';
			$origin = isset( $_SERVER['HTTP_ORIGIN'] ) ? sanitize_text_field( wp_unslash( $_SERVER['HTTP_ORIGIN'] ) ) : '';

			if ( 'OPTIONS' === $method ) {
				return $this->preflight( $origin );
			}
			if ( 'POST' === $method && ! Origin::is_allowed( $origin ) ) {
				throw new HttpError( 403, 'Request origin is not allowed.' );
			}
			if ( 'GET' !== $method && 'POST' !== $method ) {
				throw new HttpError( 405, 'Method not allowed.' );
			}

			$request    = Request::from_globals( $endpoint );
			$class      = self::ROUTES[ $endpoint ];
			$controller = new $class();
			if ( ! $controller instanceof Controller ) {
				throw new \LogicException( 'Invalid controller for ' . $endpoint );
			}
			return $controller->handle( $request );
		} catch ( HttpError $e ) {
			return Response::json( $e->status(), array( 'error' => $e->getMessage() ) );
		} catch ( \Throwable $e ) {
			// Server log only. Visitors never see internals.
			error_log( '[trinity-tech-core] ' . get_class( $e ) . ': ' . $e->getMessage() ); // phpcs:ignore WordPress.PHP.DevelopmentFunctions
			return Response::json( 500, array( 'error' => 'Something went wrong. Please try again or email us.' ) );
		}
	}

	private function preflight( string $origin ): Response {
		$response = Response::no_content( 204 );
		if ( '' !== $origin && Origin::is_allowed( $origin ) ) {
			$response = $response
				->with_header( 'Access-Control-Allow-Origin', $origin )
				->with_header( 'Access-Control-Allow-Methods', 'GET, POST, OPTIONS' )
				->with_header( 'Access-Control-Allow-Headers', 'Content-Type, Authorization, x-owner-authorization' )
				->with_header( 'Vary', 'Origin' );
		}
		return $response;
	}
}
