<?php
/**
 * Public URL map, identical to the React router and vercel.json:
 *
 *   /                -> front-page.php
 *   /work            -> templates/work.php
 *   /work/{slug}     -> templates/case-study.php (published, non-retired only; else 404)
 *   /services /about /project /contact /track /privacy -> templates/{name}.php
 *   anything else    -> real HTTP 404 (the React build served a soft 404)
 *
 * /spideyy, /admin and /api/* belong to the trinity-tech-core plugin.
 * These pages are fixed URLs, not WP Pages, so there are no duplicate
 * ?page_id= URLs and nothing for an editor to break.
 *
 * @package TrinityTech\Theme
 */

declare(strict_types=1);

defined( 'ABSPATH' ) || exit;

const TRINITY_TECH_PAGES = array(
	'work'     => 'Our Work',
	'services' => 'Services',
	'about'    => 'About',
	'project'  => 'Start a Project',
	'contact'  => 'Contact',
	'track'    => 'Track Your Project',
	'privacy'  => 'Privacy',
);

function trinity_tech_add_rewrite_rules(): void {
	$pages = implode( '|', array_keys( TRINITY_TECH_PAGES ) );
	add_rewrite_rule( '^(' . $pages . ')/?$', 'index.php?tt_page=$matches[1]', 'top' );
	add_rewrite_rule( '^work/([a-z0-9-]+)/?$', 'index.php?tt_page=case-study&tt_slug=$matches[1]', 'top' );
}
add_action( 'init', 'trinity_tech_add_rewrite_rules' );

add_action(
	'after_switch_theme',
	static function (): void {
		trinity_tech_add_rewrite_rules();
		flush_rewrite_rules();
	}
);
add_action( 'switch_theme', 'flush_rewrite_rules' );

add_filter(
	'query_vars',
	static function ( array $vars ): array {
		$vars[] = 'tt_page';
		$vars[] = 'tt_slug';
		return $vars;
	}
);

/** The current fixed page key ('' on the front page and on normal WP URLs). */
function trinity_tech_page(): string {
	$page = get_query_var( 'tt_page' );
	return is_string( $page ) && ( isset( TRINITY_TECH_PAGES[ $page ] ) || 'case-study' === $page ) ? $page : '';
}

/** The project being shown on /work/{slug}, or null. */
function trinity_tech_current_project(): ?array {
	static $project = false;
	if ( false === $project ) {
		$project = null;
		$slug    = get_query_var( 'tt_slug' );
		if ( 'case-study' === trinity_tech_page() && is_string( $slug ) ) {
			foreach ( trinity_tech_site()['projects'] ?? array() as $p ) {
				if ( is_array( $p ) && ( $p['slug'] ?? '' ) === $slug ) {
					$project = $p;
					break;
				}
			}
		}
	}
	return $project;
}

// Fixed pages need no posts: skip WordPress's default home query.
add_filter(
	'posts_pre_query',
	static function ( $posts, WP_Query $query ) {
		if ( $query->is_main_query() && '' !== trinity_tech_page() ) {
			$query->found_posts   = 0;
			$query->max_num_pages = 0;
			return array();
		}
		return $posts;
	},
	10,
	2
);

// Mark fixed pages as real pages (200) and unknown case studies as 404.
add_action(
	'wp',
	static function ( WP $wp ): void {
		global $wp_query;
		$page = trinity_tech_page();
		if ( '' === $page ) {
			return;
		}
		$wp_query->is_home = false;
		if ( 'case-study' === $page && null === trinity_tech_current_project() ) {
			$wp_query->set_404();
			status_header( 404 );
			nocache_headers();
			return;
		}
		$wp_query->is_404 = false;
		status_header( 200 );
	}
);

add_filter(
	'template_include',
	static function ( string $template ): string {
		$page = trinity_tech_page();
		if ( '' === $page || is_404() ) {
			return $template;
		}
		$located = locate_template( 'templates/' . $page . '.php' );
		return '' !== $located ? $located : $template;
	}
);

// No trailing-slash redirect dance on the fixed pages; URLs stay as today.
add_filter(
	'redirect_canonical',
	static function ( $redirect_url ) {
		return '' !== trinity_tech_page() ? false : $redirect_url;
	}
);

/** Title used in <title> (port of the map in App.tsx). */
function trinity_tech_route_title(): string {
	$page = trinity_tech_page();
	if ( 'case-study' === $page ) {
		$project = trinity_tech_current_project();
		return $project ? (string) $project['name'] : 'Page not found';
	}
	if ( is_404() ) {
		return 'Page not found';
	}
	return TRINITY_TECH_PAGES[ $page ] ?? '';
}
