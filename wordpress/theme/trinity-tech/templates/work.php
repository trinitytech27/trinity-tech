<?php
/**
 * /work (port of pages/WorkPage.tsx). Phase 2 lists the real published
 * projects; phase 3 restores the full layout, prototypes and scenes.
 *
 * @package TrinityTech\Theme
 */

defined( 'ABSPATH' ) || exit;

get_header();
?>
<section class="page wrap" data-section="Our Work">
	<span class="eyebrow">Selected work</span>
	<h1>Our Work</h1>
	<div class="tt-work-list" data-reveal-stagger>
		<?php foreach ( trinity_tech_site()['projects'] ?? array() as $tt_p ) : ?>
			<a class="tt-work-card" data-reveal href="<?php echo esc_url( trinity_tech_url( '/work/' . sanitize_title( (string) $tt_p['slug'] ) ) ); ?>">
				<span class="eyebrow"><?php echo esc_html( (string) ( $tt_p['category'] ?? '' ) ); ?></span>
				<h2><?php echo esc_html( (string) ( $tt_p['name'] ?? '' ) ); ?></h2>
				<p><?php echo esc_html( (string) ( $tt_p['short'] ?? '' ) ); ?></p>
			</a>
		<?php endforeach; ?>
	</div>
</section>
<?php
get_footer();
