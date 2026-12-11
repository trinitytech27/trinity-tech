<?php
/**
 * Contact strip + site footer (port of ContactStrip and Footer).
 *
 * @package TrinityTech\Theme
 */

defined( 'ABSPATH' ) || exit;

$tt_contact = trinity_tech_contact();
?>
	</div><!-- .route-view -->
	<?php
	if ( 'contact' !== trinity_tech_page() ) {
		echo '<div class="tt-slot" data-island="contact-strip">';
		get_template_part( 'parts/contact-strip' );
		echo '</div>';
	}
	?>
</main>
<footer class="tt-footer">
	<div class="wrap tt-footer-grid">
		<div class="tt-footer-brand">
			<?php get_template_part( 'parts/brand' ); ?>
			<p>Your Vision. Our Technology. Infinite Possibilities.</p>
			<a href="<?php echo esc_url( trinity_tech_url( '/project' ) ); ?>" class="tt-btn tt-btn-primary sm">
				Start Your Project <?php echo trinity_tech_icon( 'arrow-right', 16 ); // phpcs:ignore WordPress.Security.EscapeOutput -- static SVG. ?>
			</a>
		</div>
		<nav class="tt-footer-col" aria-label="Footer">
			<b>Explore</b>
			<a href="<?php echo esc_url( trinity_tech_url( '/' ) ); ?>">Home</a>
			<a href="<?php echo esc_url( trinity_tech_url( '/work' ) ); ?>">Work</a>
			<a href="<?php echo esc_url( trinity_tech_url( '/services' ) ); ?>">Services</a>
			<a href="<?php echo esc_url( trinity_tech_url( '/about' ) ); ?>">About</a>
			<a href="<?php echo esc_url( trinity_tech_url( '/contact' ) ); ?>">Contact</a>
		</nav>
		<nav class="tt-footer-col" aria-label="Projects">
			<b>Projects</b>
			<a href="<?php echo esc_url( trinity_tech_url( '/project' ) ); ?>">Start a Project</a>
			<a href="<?php echo esc_url( trinity_tech_url( '/track' ) ); ?>">Track Project</a>
			<a href="<?php echo esc_url( trinity_tech_url( '/privacy' ) ); ?>">Privacy</a>
		</nav>
		<?php if ( '' !== $tt_contact['email'] ) : ?>
		<div class="tt-footer-col">
			<b>Contact</b>
			<a href="<?php echo esc_url( 'mailto:' . $tt_contact['email'] ); ?>"><span>Email</span><?php echo esc_html( $tt_contact['email'] ); ?></a>
			<a href="<?php echo esc_url( $tt_contact['phoneHref'], array( 'tel' ) ); ?>"><span>Call</span><?php echo esc_html( $tt_contact['phone'] ); ?></a>
			<a href="<?php echo esc_url( $tt_contact['whatsappHref'] ); ?>" target="_blank" rel="noreferrer"><span>WhatsApp</span><?php echo esc_html( $tt_contact['whatsapp'] ); ?></a>
		</div>
		<?php endif; ?>
	</div>
	<div class="wrap tt-footer-base">
		<small>&copy; <?php echo esc_html( gmdate( 'Y' ) ); ?> Trinity Tech. All rights reserved.</small>
		<small>Build. Innovate. Transform.</small>
	</div>
</footer>
<script type="application/json" id="tt-site"><?php echo wp_json_encode( trinity_tech_site(), JSON_HEX_TAG | JSON_HEX_AMP | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE ); ?></script>
<?php wp_footer(); ?>
</body>
</html>
