<?php
/**
 * Site content (the JSON the dashboard publishes to studio_content.id = 'site').
 *
 * Phase 2: serves the bundled seed (data/seed.json, a copy of server/seed.json),
 * which is exactly what production serves today because the live
 * studio_content table is empty. Phase 4 adds the Supabase read, the
 * withNewDomains() merge and a transient cache purged on publish.
 *
 * @package TrinityTech\Core
 */

declare(strict_types=1);

namespace TrinityTech\Core\Content;

use const TrinityTech\Core\PLUGIN_DIR;

defined( 'ABSPATH' ) || exit;

final class SiteRepository {

	/** Projects removed from the public portfolio even if still stored. */
	public const RETIRED_PROJECTS = array( 'yuva-shakti' );

	/** @var array<string,mixed>|null */
	private static ?array $seed = null;

	/** @return array<string,mixed> */
	public static function seed(): array {
		if ( null === self::$seed ) {
			$raw        = file_get_contents( PLUGIN_DIR . '/data/seed.json' ); // phpcs:ignore WordPress.WP.AlternativeFunctions
			$data       = false === $raw ? null : json_decode( $raw, true );
			self::$seed = is_array( $data ) ? $data : array();
		}
		return self::$seed;
	}

	/** Full content, including unpublished projects (owner use only). @return array<string,mixed> */
	public static function site(): array {
		return self::seed();
	}

	/** Content safe for visitors: only published, non-retired projects. @return array<string,mixed> */
	public static function public_site(): array {
		$site     = self::site();
		$projects = isset( $site['projects'] ) && is_array( $site['projects'] ) ? $site['projects'] : array();

		$site['projects'] = array_values(
			array_filter(
				$projects,
				static function ( $p ): bool {
					return is_array( $p )
						&& ! empty( $p['published'] )
						&& isset( $p['slug'] )
						&& ! in_array( $p['slug'], self::RETIRED_PROJECTS, true );
				}
			)
		);
		return $site;
	}

	/** @return array<string,mixed>|null */
	public static function public_project( string $slug ): ?array {
		foreach ( self::public_site()['projects'] as $project ) {
			if ( $project['slug'] === $slug ) {
				return $project;
			}
		}
		return null;
	}
}
