<?php
/**
 * /services (island: pages/ServicesPage.tsx).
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
<?php trinity_tech_fallback_hero( 'Services', 'Everything you need to', 'grow online.', 'From your first website to a complete digital platform — designed with care, built on modern technology and made to perform.' ); ?>
<section class="tt-section wrap" aria-label="What we do">
	<?php foreach ( (array) trinity_tech_content( 'pillars' ) as $tt_pillar ) : ?>
		<article class="tt-fallback-block">
			<h2><?php echo esc_html( (string) ( $tt_pillar['title'] ?? '' ) ); ?></h2>
			<p><?php echo esc_html( (string) ( $tt_pillar['desc'] ?? '' ) ); ?></p>
			<ul>
				<?php foreach ( (array) ( $tt_pillar['items'] ?? array() ) as $tt_item ) : ?>
					<li><?php echo esc_html( (string) $tt_item ); ?></li>
				<?php endforeach; ?>
			</ul>
		</article>
	<?php endforeach; ?>
</section>
<section class="tt-section wrap" aria-label="How we work">
	<h2>How we work</h2>
	<?php trinity_tech_fallback_cards( (array) trinity_tech_content( 'steps' ) ); ?>
	<h2>Every project includes</h2>
	<?php trinity_tech_fallback_cards( (array) trinity_tech_content( 'deliverables' ) ); ?>
</section>
<?php
get_footer();
