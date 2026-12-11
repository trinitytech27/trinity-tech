<?php
/**
 * Uninstall: removes only this plugin's own WordPress options and transients.
 * Supabase data (enquiries, projects, media, sessions) is never touched.
 *
 * @package TrinityTech\Core
 */

declare(strict_types=1);

defined( 'WP_UNINSTALL_PLUGIN' ) || exit;

global $wpdb;
$like = $wpdb->esc_like( '_transient_tt_' ) . '%';
$wpdb->query( $wpdb->prepare( "DELETE FROM {$wpdb->options} WHERE option_name LIKE %s OR option_name LIKE %s", $like, $wpdb->esc_like( '_transient_timeout_tt_' ) . '%' ) ); // phpcs:ignore WordPress.DB.DirectDatabaseQuery
delete_option( 'trinity_tech_core' );
