<?php
/**
 * Real 404 (port of NotFound in App.tsx).
 *
 * @package TrinityTech\Theme
 */

defined( 'ABSPATH' ) || exit;

get_header();
?>
<section class="page wrap">
	<span class="eyebrow">404 / A little off course</span>
	<h1>Let’s get you<br><em>back to the good stuff.</em></h1>
	<a class="button" href="<?php echo esc_url( trinity_tech_url( '/' ) ); ?>">Back to home <?php echo trinity_tech_icon( 'arrow-up-right' ); // phpcs:ignore WordPress.Security.EscapeOutput -- static SVG. ?></a>
</section>
<?php
get_footer();
