<?php
/**
 * /privacy (verbatim port of Privacy in App.tsx).
 * Before cutover the hosting sentence must be updated (Vercel will no longer
 * host the site); that wording is the owner's decision.
 *
 * @package TrinityTech\Theme
 */

defined( 'ABSPATH' ) || exit;

$tt_contact = trinity_tech_contact();
get_header();
?>
<section class="page wrap prose">
	<span class="eyebrow">Your information</span>
	<h1>Privacy, clearly.</h1>
	<p>When you submit a project enquiry, Trinity Tech uses your contact details and project requirements to respond and discuss the requested work. Please do not submit passwords, payment details or confidential documents.</p>
	<h2>Storage and service providers</h2>
	<p>Submitted enquiries are stored in a private Supabase database when configured. Vercel hosts the website. If AI mode is enabled, your assistant question is sent to the configured AI provider; FAQ mode does not require a model provider. The assistant identifies its mode.</p>
	<h2>Your choices</h2>
	<p>Owner authentication uses authentication storage and a secure session cookie. We do not use advertising cookies or sell enquiry details.</p>
	<h2>Contact and deletion</h2>
	<p>Ask about your enquiry or request deletion at <a href="<?php echo esc_url( 'mailto:' . $tt_contact['email'] ); ?>"><?php echo esc_html( $tt_contact['email'] ); ?></a>. Information is retained only as needed for the enquiry and any subsequent business relationship.</p>
</section>
<?php
get_footer();
