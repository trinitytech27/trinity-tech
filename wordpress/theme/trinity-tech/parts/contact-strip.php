<?php
/**
 * "Your project starts here" strip shown on every page except /contact
 * (port of ContactStrip in pages/Shared.tsx). Phase 3 restores the emblem
 * coin animation and the back-to-top action.
 *
 * @package TrinityTech\Theme
 */

defined( 'ABSPATH' ) || exit;

$tt_contact = trinity_tech_contact();
?>
<section class="tt-cshow" data-section="Get in Touch" data-stars="icon:handshake@top" aria-label="Contact Trinity Tech">
	<div class="tt-cshow-bg" aria-hidden="true"></div>
	<div class="wrap tt-cshow-inner">
		<div class="tt-cshow-copy" data-reveal="from-left">
			<span class="tt-eyebrow">Let&apos;s Work Together</span>
			<h2 class="tt-display">Your project <span class="tt-gradient-text">starts here.</span></h2>
			<p class="tt-lede">Talk to us directly — or start your project in five easy steps and get a tracking ID to follow every stage.</p>
			<div class="tt-cshow-actions">
				<a href="<?php echo esc_url( trinity_tech_url( '/project' ) ); ?>" class="tt-btn tt-btn-primary">Start a Project <?php echo trinity_tech_icon( 'arrow-right', 18 ); // phpcs:ignore WordPress.Security.EscapeOutput -- static SVG. ?></a>
				<?php if ( '' !== $tt_contact['email'] ) : ?>
					<a href="<?php echo esc_url( 'mailto:' . $tt_contact['email'] ); ?>" class="tt-btn tt-btn-ghost"><?php echo esc_html( $tt_contact['email'] ); ?></a>
				<?php endif; ?>
			</div>
		</div>
	</div>
</section>
