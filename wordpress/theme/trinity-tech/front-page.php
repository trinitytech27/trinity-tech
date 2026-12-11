<?php
/**
 * Home (port of Home.tsx). Phase 3 renders, in order: intro overlay,
 * HeroFrame (Fuji), ToolsJourney (WebGL glass lens), ProjectQueue, Statement,
 * LayerStack, TeamAtom, BookingWave and the homepage AI console.
 *
 * @package TrinityTech\Theme
 */

defined( 'ABSPATH' ) || exit;

get_header();
?>
<section class="page wrap" data-section="Home">
	<h1>Trinity Tech</h1>
	<p class="lede">Your Vision. Our Code. Infinite Possibilities.</p>
	<a class="button" href="<?php echo esc_url( trinity_tech_url( '/project' ) ); ?>">Start a conversation <?php echo trinity_tech_icon( 'arrow-up-right' ); // phpcs:ignore WordPress.Security.EscapeOutput -- static SVG. ?></a>
</section>
<?php
get_footer();
