<?php
/**
 * Logo + wordmark (port of Brand() in App.tsx).
 *
 * @package TrinityTech\Theme
 */

defined( 'ABSPATH' ) || exit;
?>
<a href="<?php echo esc_url( trinity_tech_url( '/' ) ); ?>" class="brand" aria-label="Trinity Tech home">
	<img src="<?php echo esc_url( trinity_tech_image( 'brand/trinity-emblem.webp' ) ); ?>" alt="" class="brand-logo-img" width="58" height="40">
	<span class="brand-copy">
		<span class="brand-title"><span class="bt-a">Trinity</span> <span class="bt-b">Tech</span></span>
		<span class="brand-sub">Build · Innovate · Transform</span>
	</span>
</a>
