<?php
/**
 * Plugin Name:       Trinity Tech Core
 * Description:       Business logic for Trinity Tech: the /api/* endpoints, Supabase integration, owner authentication and the private /spideyy dashboard.
 * Version:           0.2.0
 * Requires at least: 6.5
 * Requires PHP:      8.0
 * Author:            Trinity Tech
 * License:           Proprietary
 * Text Domain:       trinity-tech-core
 *
 * Secrets are read only from wp-config.php constants (see includes/Config.php).
 * Nothing privileged is ever printed into HTML or JavaScript.
 *
 * @package TrinityTech\Core
 */

declare(strict_types=1);

namespace TrinityTech\Core;

defined( 'ABSPATH' ) || exit;

const VERSION     = '0.2.0';
const PLUGIN_FILE = __FILE__;
const PLUGIN_DIR  = __DIR__;

/**
 * PSR-4 style autoloader: TrinityTech\Core\Api\Router -> includes/Api/Router.php
 */
spl_autoload_register(
	static function ( string $class ): void {
		$prefix = __NAMESPACE__ . '\\';
		if ( 0 !== strpos( $class, $prefix ) ) {
			return;
		}
		$relative = str_replace( '\\', '/', substr( $class, strlen( $prefix ) ) );
		$file     = PLUGIN_DIR . '/includes/' . $relative . '.php';
		if ( is_readable( $file ) ) {
			require_once $file;
		}
	}
);

register_activation_hook( __FILE__, array( Plugin::class, 'activate' ) );
register_deactivation_hook( __FILE__, array( Plugin::class, 'deactivate' ) );

Plugin::instance()->boot();
