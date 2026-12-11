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
	<?php wp_head(); ?>
</head>
<body <?php body_class(); ?>>
<?php wp_body_open(); ?>
<a class="skip-link" href="#main">Skip to content</a>
<div class="scroll-progress" aria-hidden="true"></div>
<header class="scrapbook-header">
	<div class="nav-wrap">
		<?php get_template_part( 'parts/brand' ); ?>
		<?php get_template_part( 'parts/site-nav' ); ?>
	</div>
</header>
<main id="main">
	<div class="route-view">
