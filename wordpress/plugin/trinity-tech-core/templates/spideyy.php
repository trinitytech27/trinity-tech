<?php
/**
 * /spideyy shell. Deliberately minimal: no theme chrome, no WordPress head
 * output, nothing private in the HTML.
 *
 * @package TrinityTech\Core
 *
 * @var array{js:string,css:string[]}|null $bundle Set by Spideyy::maybe_render().
 */

declare(strict_types=1);

defined( 'ABSPATH' ) || exit;
?><!doctype html>
<html lang="en">
<head>
	<meta charset="utf-8">
	<meta name="viewport" content="width=device-width, initial-scale=1">
	<meta name="robots" content="noindex,nofollow,noarchive">
	<meta name="theme-color" content="#050403">
	<title>spideyy — Private Access — Trinity Tech</title>
	<link rel="canonical" href="<?php echo esc_url( home_url( '/spideyy' ) ); ?>">
	<?php if ( $bundle ) : ?>
		<?php foreach ( $bundle['css'] as $css ) : ?>
			<link rel="stylesheet" href="<?php echo esc_url( $css ); ?>">
		<?php endforeach; ?>
	<?php endif; ?>
</head>
<body class="tt-admin">
	<div id="spideyy-root">
		<?php if ( ! $bundle ) : ?>
			<main style="font-family:system-ui,sans-serif;max-width:32rem;margin:15vh auto;padding:0 1.5rem;color:#e9e4ff;background:#0b0820;">
				<h1 style="font-size:1.25rem;">Trinity Tech — Admin Workspace</h1>
				<p>The owner dashboard is being migrated. Please use the current site for now.</p>
			</main>
		<?php endif; ?>
	</div>
	<?php if ( $bundle ) : ?>
		<script type="module" src="<?php echo esc_url( $bundle['js'] ); ?>"></script>
	<?php endif; ?>
</body>
</html>
