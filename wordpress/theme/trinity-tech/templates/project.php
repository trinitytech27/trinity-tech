<?php
/**
 * /project (island: Contact.tsx, the five-step booking wizard).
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
<?php trinity_tech_fallback_hero( 'Start a Project', "Let's build", 'your website.', 'Five easy steps — choose what you need and get an honest proposal with your tracking ID.' ); ?>
<section class="tt-section wrap" aria-label="Enquire without the form">
	<p>The project planner needs JavaScript. You can also email <a href="<?php echo esc_url( 'mailto:' . $tt_contact['email'] ); ?>"><?php echo esc_html( $tt_contact['email'] ); ?></a> or message us on <a href="<?php echo esc_url( $tt_contact['whatsappHref'] ); ?>" rel="noreferrer">WhatsApp</a>.</p>
</section>
<?php
get_footer();
