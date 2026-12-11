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
	array( 'Home', '/', 'house' ),
	array( 'Work', '/work', 'briefcase' ),
	array( 'Services', '/services', 'layers' ),
	array( 'About', '/about', 'users' ),
	array( 'Contact', '/contact', 'send' ),
	array( 'Track Project', '/track', 'radar' ),
);
$tt_path   = trinity_tech_route_path();
?>
<div class="tt-lnav">
	<span class="tt-lnav-pill">
	<nav class="nimbus-nav" data-tone="dark" aria-label="Main">
		<?php foreach ( $tt_routes as $tt_route ) : ?>
			<?php
			$tt_active = '/' === $tt_route[1] ? '/' === $tt_path : ( $tt_path === $tt_route[1] || 0 === strpos( $tt_path, $tt_route[1] . '/' ) );
			?>
			<a class="nimbus-item" href="<?php echo esc_url( trinity_tech_url( $tt_route[1] ) ); ?>" aria-label="<?php echo esc_attr( $tt_route[0] ); ?>"<?php echo $tt_active ? ' aria-current="page"' : ''; ?>><span class="nv-ico"><?php echo trinity_tech_icon( $tt_route[2], 18, 1.8 ); // phpcs:ignore WordPress.Security.EscapeOutput -- static SVG. ?></span><span class="nimbus-label"><?php echo esc_html( $tt_route[0] ); ?></span></a>
		<?php endforeach; ?>
	</nav>
	</span>
	<a href="<?php echo esc_url( trinity_tech_url( '/project' ) ); ?>" class="nav-cta-btn" aria-label="Start a Project">
		<span class="tt-lnav-cta-full">Start a Project</span>
		<span class="tt-lnav-cta-short" aria-hidden="true">Start</span>
		<?php echo trinity_tech_icon( 'arrow-right', 15 ); // phpcs:ignore WordPress.Security.EscapeOutput -- static SVG. ?>
	</a>
</div>
