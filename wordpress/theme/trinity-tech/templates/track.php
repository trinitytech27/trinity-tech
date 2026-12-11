<?php
/**
 * /track (island: Track.tsx).
 *
 * Server-rendered copy for crawlers and visitors without JavaScript. With JS,
 * the build's app bundle replaces it with the React page (see header.php's
 * data-island="page" and wordpress/build/src/app.tsx).
 *
 * @package TrinityTech\Theme
 */

defined( 'ABSPATH' ) || exit;

get_header();
?>
<?php $tt_contact = trinity_tech_contact(); ?>
<section class="page wrap">
	<span class="eyebrow">Client Portal · Project Tracking</span>
	<h1>Track your project’s<br><em>journey to launch.</em></h1>
	<p>Project tracking needs JavaScript. You can also ask for an update at <a href="<?php echo esc_url( 'mailto:' . $tt_contact['email'] ); ?>"><?php echo esc_html( $tt_contact['email'] ); ?></a> with your tracking ID.</p>
</section>
<?php
get_footer();
