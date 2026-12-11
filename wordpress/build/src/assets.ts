/**
 * The React site serves its images from the web root (/brand/..., /media/...).
 * In WordPress they live in the theme's assets/images/ folder, next to js/.
 * Compiled chunks sit in assets/js/, so this resolves to the right theme URL
 * wherever WordPress is installed.
 */
export const IMG_BASE = new URL(/* @vite-ignore */ "../images/", import.meta.url).href;
