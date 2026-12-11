<?php
/**
 * Document head and site header (port of the public shell in App.tsx).
 *
 * @package TrinityTech\Theme
 */

defined( 'ABSPATH' ) || exit;
?><!doctype html>
<html <?php language_attributes(); ?> data-route="<?php echo esc_attr( trinity_tech_route_path() ); ?>">
<head>
	<meta charset="<?php bloginfo( 'charset' ); ?>">
	<meta name="viewport" content="width=device-width, initial-scale=1">
	<meta name="theme-color" content="#050403">
	<link rel="icon" type="image/png" href="<?php echo esc_url( trinity_tech_image( 'media/favicon.png' ) ); ?>">
	<link rel="apple-touch-icon" href="<?php echo esc_url( trinity_tech_image( 'media/apple-touch-icon.png' ) ); ?>">
	<script>
		/* JS on: the page body waits (up to 3 s) for its React island instead of flashing the server-rendered copy. */
		document.documentElement.classList.add('tt-js');
		setTimeout(function () { document.documentElement.classList.add('tt-islands'); }, 3000);
	</script>
	<?php wp_head(); ?>
</head>
<body <?php body_class(); ?>>
<?php wp_body_open(); ?>
<a class="skip" href="#main">Skip to content</a>
<div class="scroll-progress" aria-hidden="true"></div>
<div class="tt-space-fallback" aria-hidden="true"></div>
<div id="tt-chrome"></div>
<header class="scrapbook-header">
	<div class="nav-wrap">
		<?php get_template_part( 'parts/brand' ); ?>
		<div class="tt-slot" data-island="label"></div>
		<div class="tt-slot" data-island="nav"><?php get_template_part( 'parts/site-nav' ); ?></div>
	</div>
</header>
<main id="main">
	<?php $tt_island = trinity_tech_island_page(); ?>
	<div class="route-view"<?php echo '' !== $tt_island ? ' data-island="page" data-page="' . esc_attr( $tt_island ) . '"' : ''; ?>>
