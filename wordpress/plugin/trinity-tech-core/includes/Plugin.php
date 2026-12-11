<?php
/**
 * Plugin bootstrap: wires every component to WordPress hooks.
 *
 * @package TrinityTech\Core
 */

declare(strict_types=1);

namespace TrinityTech\Core;

use TrinityTech\Core\Api\Router;
use TrinityTech\Core\Content\SiteRepository;

defined( 'ABSPATH' ) || exit;

final class Plugin {

	private static ?Plugin $instance = null;

	public static function instance(): Plugin {
		if ( null === self::$instance ) {
			self::$instance = new self();
		}
		return self::$instance;
	}

	public function boot(): void {
		( new Router() )->register();
		( new Spideyy() )->register();
		( new Headers() )->register();
		( new Hardening() )->register();

		// The theme reads site content through this filter, so it never talks
		// to Supabase itself and keeps working (static copy) without the plugin.
		add_filter(
			'trinity_tech/site',
			static function ( $site ) {
				return is_array( $site ) ? $site : SiteRepository::public_site();
			}
		);
	}

	public static function activate(): void {
		( new Router() )->add_rewrite_rules();
		( new Spideyy() )->add_rewrite_rules();
		flush_rewrite_rules();
	}

	public static function deactivate(): void {
		flush_rewrite_rules();
	}
}
