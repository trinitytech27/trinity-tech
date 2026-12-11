<?php
/**
 * Removes WordPress defaults the site does not use, so there are no duplicate
 * or leaky URLs (feeds, author archives, user enumeration, core sitemap).
 *
 * @package TrinityTech\Core
 */

declare(strict_types=1);

namespace TrinityTech\Core;

defined( 'ABSPATH' ) || exit;

final class Hardening {

	public function register(): void {
		add_filter( 'xmlrpc_enabled', '__return_false' );
		// xmlrpc_enabled only blocks the authenticated methods, and the system.* methods are always
		// added, so refuse the endpoint outright. Pingbacks go with it.
		if ( defined( 'XMLRPC_REQUEST' ) && XMLRPC_REQUEST ) {
			status_header( 403 );
			header( 'Content-Type: text/plain; charset=utf-8' );
			exit( 'XML-RPC is disabled.' );
		}
		add_filter( 'xmlrpc_methods', '__return_empty_array' );
		add_filter( 'pings_open', '__return_false' );
		add_filter( 'wp_headers', array( $this, 'drop_pingback_header' ) );
		add_filter( 'wp_sitemaps_enabled', '__return_false' );
		add_filter( 'rest_endpoints', array( $this, 'hide_user_endpoints' ) );
		add_action( 'template_redirect', array( $this, 'not_found_for_unused_archives' ), 1 );

		remove_action( 'wp_head', 'wp_generator' );
		remove_action( 'wp_head', 'rsd_link' );
		remove_action( 'wp_head', 'wlwmanifest_link' );
		remove_action( 'wp_head', 'wp_shortlink_wp_head' );
		remove_action( 'wp_head', 'feed_links', 2 );
		remove_action( 'wp_head', 'feed_links_extra', 3 );
		remove_action( 'wp_head', 'wp_oembed_add_discovery_links' );
		remove_action( 'template_redirect', 'wp_shortlink_header', 11 );
		remove_action( 'wp_head', 'rest_output_link_wp_head', 10 );
		remove_action( 'template_redirect', 'rest_output_link_header', 11 );
	}

	/**
	 * @param array<string,string> $headers
	 * @return array<string,string>
	 */
	public function drop_pingback_header( array $headers ): array {
		unset( $headers['X-Pingback'] );
		return $headers;
	}

	/**
	 * @param array<string,mixed> $endpoints
	 * @return array<string,mixed>
	 */
	public function hide_user_endpoints( array $endpoints ): array {
		if ( is_user_logged_in() ) {
			return $endpoints;
		}
		unset( $endpoints['/wp/v2/users'], $endpoints['/wp/v2/users/(?P<id>[\d]+)'] );
		return $endpoints;
	}

	/** Feeds, author/date/attachment archives and search are not part of the site. */
	public function not_found_for_unused_archives(): void {
		if ( is_feed() || is_author() || is_date() || is_attachment() || is_search() ) {
			global $wp_query;
			$wp_query->set_404();
			status_header( 404 );
			nocache_headers();
		}
	}
}
