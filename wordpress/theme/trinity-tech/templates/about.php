<?php
/**
 * /about (island: pages/AboutPage.tsx).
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
<?php
$tt_brand = (array) trinity_tech_content( 'brand' );
trinity_tech_fallback_hero( 'About Us', 'Your digital partner,', 'from idea to impact.', 'Trinity Tech is a modern web development and digital solutions brand helping businesses, startups, entrepreneurs and individuals build a strong online presence.' );
?>
<section class="tt-section wrap" aria-label="Mission">
	<?php if ( ! empty( $tt_brand['mission'] ) ) : ?>
		<h2>Our mission</h2>
		<p><?php echo esc_html( (string) $tt_brand['mission'] ); ?></p>
	<?php endif; ?>
	<h2>Who we work with</h2>
	<ul>
		<?php foreach ( (array) trinity_tech_content( 'audiences' ) as $tt_audience ) : ?>
			<li><?php echo esc_html( (string) $tt_audience ); ?></li>
		<?php endforeach; ?>
	</ul>
	<h2>What we value</h2>
	<?php trinity_tech_fallback_cards( (array) trinity_tech_content( 'values' ) ); ?>
</section>
<section class="tt-section wrap" aria-label="Team">
	<h2>The team</h2>
	<?php trinity_tech_fallback_cards( (array) trinity_tech_content( 'team' ), 'name', 'bio' ); ?>
</section>
<?php
get_footer();
