/**
 * Loaded on every public page: the site's design CSS (same files and order as
 * src/main.tsx), Lenis + GSAP smooth scrolling, scroll reveals, the header
 * scroll state and the cursor water ripple.
 */
import "../../../src/style.css";
import "../../../src/editorial.css";
import "../../../src/theme.css";
import "../../../src/showcase.css";
import "../../../src/space.css";
import "../../../src/scenes.css";
import "../../../src/upgrades.css";
import "../../../src/brand.css";
import "../../../src/intro.css";
import "../../../src/components/site-nav.css";
import "./wp-glue.css";

import { initSmoothScroll } from "../../../src/scroll";
import { installWaterRipple } from "../../../src/waterRipple";
import { startScrollReveal, startScrollState } from "./motion";

installWaterRipple();
initSmoothScroll();
startScrollState();
startScrollReveal();
