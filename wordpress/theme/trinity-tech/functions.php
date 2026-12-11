<?php
/**
 * Trinity Tech theme bootstrap.
 *
 * @package TrinityTech\Theme
 */

declare(strict_types=1);

defined( 'ABSPATH' ) || exit;

define( 'TRINITY_TECH_THEME_VERSION', '0.2.0' );
define( 'TRINITY_TECH_THEME_DIR', __DIR__ );

require_once __DIR__ . '/inc/template-functions.php';
require_once __DIR__ . '/inc/content.php';
require_once __DIR__ . '/inc/theme-setup.php';
require_once __DIR__ . '/inc/routes.php';
require_once __DIR__ . '/inc/assets.php';
