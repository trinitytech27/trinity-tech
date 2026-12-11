<?php
/**
 * Home (island: Home.tsx via App.tsx's Home, with HeroFrame, ToolsJourney,
 * the scenes and the homepage AI console).
 *
 * Server-rendered copy for crawlers and visitors without JavaScript; the app
 * bundle replaces it with the React page.
 *
 * @package TrinityTech\Theme
 */

defined( 'ABSPATH' ) || exit;

$tt_site = trinity_tech_site();
get_header();
?>
<section class="page wrap" data-section="Trinity Tech">
	<span class="eyebrow">Web Development &amp; Digital Solutions</span>
	<h1>Trinity Tech — Web Development &amp; Digital Solutions</h1>
	<p class="lede">We turn ideas into fast, beautiful websites and digital products that help businesses, startups and creators grow online. Tell us the vision. We’ll write the code.</p>
	<p>
		<a class="button" href="<?php echo esc_url( trinity_tech_url( '/project' ) ); ?>">Start Your Project <?php echo trinity_tech_icon( 'arrow-up-right' ); // phpcs:ignore WordPress.Security.EscapeOutput -- static SVG. ?></a>
		<a class="button secondary" href="<?php echo esc_url( trinity_tech_url( '/work' ) ); ?>">Explore Our Work</a>
	</p>
</section>
<section class="tt-section wrap" data-section="Our Work" aria-label="Recent work">
	<h2>Recent work</h2>
	<ul class="tt-fallback-list">
		<?php foreach ( $tt_site['projects'] ?? array() as $tt_p ) : ?>
			<li>
				<h3><a href="<?php echo esc_url( trinity_tech_url( '/work/' . sanitize_title( (string) $tt_p['slug'] ) ) ); ?>"><?php echo esc_html( (string) ( $tt_p['name'] ?? '' ) ); ?></a></h3>
				<p><?php echo esc_html( (string) ( $tt_p['category'] ?? '' ) ); ?></p>
			</li>
		<?php endforeach; ?>
	</ul>
</section>
<section class="tt-section wrap" data-section="Services" aria-label="What we do">
	<h2>What we do</h2>
	<?php trinity_tech_fallback_cards( (array) trinity_tech_content( 'pillars' ) ); ?>
</section>
<?php
get_footer();
