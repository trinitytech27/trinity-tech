<?php
/**
 * /contact (island: pages/ContactPage.tsx).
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
<?php trinity_tech_fallback_hero( 'Contact', "Let's talk about", 'your project.' ); ?>
<section class="tt-section wrap" aria-label="Contact details">
	<ul>
		<li>Email: <a href="<?php echo esc_url( 'mailto:' . $tt_contact['email'] ); ?>"><?php echo esc_html( $tt_contact['email'] ); ?></a></li>
		<li>Call: <a href="<?php echo esc_url( $tt_contact['phoneHref'], array( 'tel' ) ); ?>"><?php echo esc_html( $tt_contact['phone'] ); ?></a></li>
		<li>WhatsApp: <a href="<?php echo esc_url( $tt_contact['whatsappHref'] ); ?>" rel="noreferrer"><?php echo esc_html( $tt_contact['whatsapp'] ); ?></a></li>
	</ul>
</section>
<section class="tt-section wrap" aria-label="Questions clients ask">
	<h2>Questions clients ask.</h2>
	<?php trinity_tech_fallback_cards( (array) trinity_tech_content( 'publicFaqs' ), 'q', 'a' ); ?>
</section>
<?php
get_footer();
