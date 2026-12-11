<?php
/**
 * /work/{slug} (port of CaseStudy in App.tsx). routes.php has already
 * returned a 404 for unknown, unpublished or retired slugs.
 * Phase 3: device mock-ups (Device component) and scroll reveals.
 *
 * @package TrinityTech\Theme
 */

defined( 'ABSPATH' ) || exit;

$tt_p = trinity_tech_current_project();
get_header();
?>
<article class="page wrap case">
	<a class="text-link" href="<?php echo esc_url( trinity_tech_url( '/work' ) ); ?>">← All work</a>
	<div class="case-heading">
		<span class="eyebrow"><?php echo esc_html( (string) ( $tt_p['category'] ?? '' ) ); ?></span>
		<h1><?php echo esc_html( (string) ( $tt_p['name'] ?? '' ) ); ?></h1>
		<p class="lede"><?php echo esc_html( (string) ( $tt_p['headline'] ?? '' ) ); ?></p>
		<a class="button" href="<?php echo esc_url( (string) ( $tt_p['url'] ?? '' ) ); ?>" target="_blank" rel="noreferrer">Visit Live Site <?php echo trinity_tech_icon( 'arrow-up-right' ); // phpcs:ignore WordPress.Security.EscapeOutput -- static SVG. ?></a>
	</div>
	<section class="case-story" data-reveal>
		<div>
			<span class="eyebrow">Experience overview</span>
			<h2><?php echo esc_html( (string) ( $tt_p['headline'] ?? '' ) ); ?></h2>
		</div>
		<div>
			<p><?php echo esc_html( (string) ( $tt_p['story'] ?? '' ) ); ?></p>
			<h3>Inside the interface</h3>
			<?php foreach ( (array) ( $tt_p['features'] ?? array() ) as $tt_i => $tt_feature ) : ?>
				<div class="feature-line"><span>0<?php echo (int) $tt_i + 1; ?></span><?php echo esc_html( (string) $tt_feature ); ?></div>
			<?php endforeach; ?>
			<p class="verification-note"><?php echo esc_html( (string) ( $tt_p['note'] ?? '' ) ); ?></p>
		</div>
	</section>
	<a class="button" href="<?php echo esc_url( add_query_arg( 'category', rawurlencode( (string) ( $tt_p['category'] ?? '' ) ), trinity_tech_url( '/project' ) ) ); ?>">Discuss a similar project <?php echo trinity_tech_icon( 'arrow-up-right' ); // phpcs:ignore WordPress.Security.EscapeOutput -- static SVG. ?></a>
</article>
<?php
get_footer();
