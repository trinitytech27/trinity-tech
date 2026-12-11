<?php
/**
 * Main menu (port of components/SiteNav.tsx).
 *
 * Phase 2: real, crawlable links with the current page marked. The animated
 * liquid-glass pill is restored by the nav bundle in phase 3.
 *
 * @package TrinityTech\Theme
 */

defined( 'ABSPATH' ) || exit;

$tt_routes = array(
	array( 'Home', '/' ),
	array( 'Work', '/work' ),
	array( 'Services', '/services' ),
	array( 'About', '/about' ),
	array( 'Contact', '/contact' ),
	array( 'Track Project', '/track' ),
);
$tt_path   = trinity_tech_route_path();
?>
<div class="tt-lnav">
	<nav class="tt-lnav-pill" aria-label="Main">
		<?php foreach ( $tt_routes as $tt_route ) : ?>
			<?php
			$tt_active = '/' === $tt_route[1] ? '/' === $tt_path : ( $tt_path === $tt_route[1] || 0 === strpos( $tt_path, $tt_route[1] . '/' ) );
			?>
			<a class="nimbus-item" href="<?php echo esc_url( trinity_tech_url( $tt_route[1] ) ); ?>"<?php echo $tt_active ? ' aria-current="page"' : ''; ?>><?php echo esc_html( $tt_route[0] ); ?></a>
		<?php endforeach; ?>
	</nav>
	<a href="<?php echo esc_url( trinity_tech_url( '/project' ) ); ?>" class="nav-cta-btn" aria-label="Start a Project">
		<span class="tt-lnav-cta-full">Start a Project</span>
		<span class="tt-lnav-cta-short" aria-hidden="true">Start</span>
		<?php echo trinity_tech_icon( 'arrow-right', 15 ); // phpcs:ignore WordPress.Security.EscapeOutput -- static SVG. ?>
	</a>
</div>
