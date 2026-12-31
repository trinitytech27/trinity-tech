import fs from "node:fs/promises";
import defaults from "../server/seed.json" with { type: "json" };
import leadership from "../src/leadership.json" with { type: "json" };

let seed = defaults;
if (process.env.STUDIO_EDGE_URL && process.env.STUDIO_EDGE_ANON_KEY) {
  try {
    const response = await fetch(process.env.STUDIO_EDGE_URL + "/api/site", {
      headers: { Authorization: "Bearer " + process.env.STUDIO_EDGE_ANON_KEY },
      signal: AbortSignal.timeout(15000),
    });
    if (response.ok) {
      seed = (await response.json()).site;
    }
  } catch {
    /* fallback to local seed defaults */
  }
}

const html = await fs.readFile("dist/index.html", "utf8");
const escape = (s) =>
  String(s || "")
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");

const isPreview = process.env.VERCEL_ENV === "preview";
// canonical links, sitemap and structured data always use the www domain
const origin = "https://www.trinitytechin.com";
const HOME_TITLE = "Trinity Tech | Web & App Development in Narasaraopet";
const LOCATION = "Based in Narasaraopet, Palnadu, Andhra Pradesh.";
const WHAT_WE_DO = "Trinity Tech is a web and app development company based in Narasaraopet, Andhra Pradesh. We build business websites, online stores, booking platforms and custom web apps.";
const localDescription = (text) => /Narasaraopet(?:a)?/i.test(String(text || "")) ? String(text) : LOCATION + " " + String(text || "");
const CONTACT_EMAIL = "trinitytech27@gmail.com";
const CONTACT_PHONE = "+91 70754 52718";
const CONTACT_TEL = "+917075452718";
const orgRef = { "@type": "Organization", "@id": origin + "/#organization", name: "Trinity Tech", url: origin + "/" };
const profileUrl = (m) => origin + "/about/" + m.slug;
const personRef = (m) => ({ "@type": "Person", "@id": profileUrl(m) + "#person", name: m.name, jobTitle: m.role, url: profileUrl(m) });

// Readable text placed inside #root, so it is in the initial HTML; React replaces it on load.
const block = (inner) =>
  '<div class="tt-prerender" style="max-width:860px;margin:0 auto;padding:120px 24px 64px;color:#f4ecff;font-family:Inter,system-ui,sans-serif;line-height:1.6">' + inner + "</div>";
const leadershipList =
  '<h2>Leadership</h2><ul>' +
  leadership.map((m) => `<li><a href="/about/${m.slug}" style="color:inherit">${escape(m.name)}</a> — ${escape(m.role)}</li>`).join("") +
  "</ul>";

const contactBlock =
  '<h2>Business contact details</h2><p>' + LOCATION + '</p><p>Email: <a href="mailto:' + CONTACT_EMAIL + '">' + CONTACT_EMAIL + '</a> · Phone: <a href="tel:' + CONTACT_TEL + '">' + CONTACT_PHONE + '</a></p><p><a href="/contact">Contact and enquiries</a> · <a href="/about#leadership">Meet our leadership</a></p>';

// Only records visible in the public portfolio belong in crawlable pages.
const publicProjects = (seed.projects || []).filter((p) => p.published);
const publicProjectLink = (p) => {
  try {
    const u = new URL(p.url);
    return u.protocol === "https:" || u.protocol === "http:" ? escape(u.href) : "";
  } catch {
    return "";
  }
};
const projectList = '<ul>' + publicProjects.map((p) =>
  '<li><a href="/work/' + escape(p.slug) + '">' + escape(p.name) + '</a>: ' + escape(p.summary) + '</li>'
).join("") + '</ul>';

const pages = [
  ["", HOME_TITLE, localDescription(seed.seoDescription || WHAT_WE_DO)],
  ["work", "Our Work", "Explore live websites and web applications built by Trinity Tech including StarX Live, TicketX, ABPS Books and StarX Connect."],
  ["about", "About", localDescription(seed.about)],
  ["services", "Services", "Web development, UI/UX design, custom web applications, e-commerce storefronts, and interactive digital experiences."],
  ["project", "Start a Project", "Choose your website type, select your features, and start your tailored web project with Trinity Tech."],
  ["contact", "Contact", "Contact Trinity Tech in Narasaraopet, Andhra Pradesh, for tailored web development, online stores, booking platforms and web apps."],
  ["track", "Track Your Project", "Check live project status, milestones, and development updates for your Trinity Tech project."],
  ["privacy", "Privacy", "Learn how customer enquiries and visitor privacy are respected and stored securely at Trinity Tech."],
  ...leadership.map((m) => ["about/" + m.slug, m.pageTitle, m.name + " is the " + m.role + " of Trinity Tech. " + m.bio, null, m]),
  ...publicProjects.map((p) => [
    "work/" + p.slug,
    p.name,
    p.summary + " " + p.headline,
    p,
  ]),
];

// Generate pre-rendered static routes with rich SEO metadata
for (const [path, rawTitle, desc, projectData, person] of pages) {
  const title = /Trinity Tech/.test(rawTitle) ? rawTitle : rawTitle + " | Trinity Tech";
  let out = html.replace(/<title>.*?<\/title>/, "<title>" + escape(title) + "</title>");

  // The base index contains one description; replace it with the route-specific one.
  out = out.replace(/<meta\s+name=["\']description["\'][^>]*>/gi, "");

  const canonicalUrl = origin + (path ? "/" + path : "/");
  const imageUrl = projectData?.image
    ? (projectData.image.startsWith("http") ? projectData.image : origin + projectData.image)
    : origin + "/media/trinity-logo.png";

  const robotsTag = isPreview
    ? '<meta name="robots" content="noindex,nofollow"/>'
    : '<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1"/>';

  // Structured Data Schema.org
  let structuredData = "";
  if (!path) {
    // Homepage: Organization + ProfessionalService
    structuredData = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "Organization",
      "@id": origin + "/#organization",
      "name": "Trinity Tech",
      "url": origin + "/",
      "logo": origin + "/media/trinity-logo.png",
      "image": origin + "/media/trinity-logo.png",
      "description": WHAT_WE_DO,
      "address": {
        "@type": "PostalAddress",
        "addressLocality": "Narasaraopet",
        "addressRegion": "Andhra Pradesh",
        "postalCode": "522601",
        "addressCountry": "IN"
      },
      "email": CONTACT_EMAIL,
      "telephone": CONTACT_PHONE,
      "contactPoint": {
        "@type": "ContactPoint",
        "contactType": "business enquiries",
        "email": CONTACT_EMAIL,
        "telephone": CONTACT_TEL
      },
      "founder": leadership.filter((m) => /founder/i.test(m.role)).map(personRef),
      "employee": leadership.map(personRef),
      "sameAs": [
        "https://www.instagram.com/trinitytechin.com_/",
        "https://www.linkedin.com/company/trinitytechin/"
      ]
    });
  } else if (path === "about" || path === "contact") {
    structuredData = JSON.stringify({
      "@context": "https://schema.org",
      "@type": path === "about" ? "AboutPage" : "ContactPage",
      "@id": canonicalUrl + "#webpage",
      "url": canonicalUrl,
      "name": title,
      "description": desc,
      "about": orgRef
    });
  } else if (person) {
    structuredData = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "ProfilePage",
      "url": canonicalUrl,
      "name": person.pageTitle,
      "mainEntity": {
        ...personRef(person),
        "sameAs": [person.linkedin],
        "description": person.bio,
        "knowsAbout": person.focus,
        "worksFor": { "@type": "Organization", "@id": origin + "/#organization", "name": "Trinity Tech", "url": origin + "/" },
      },
    });
  } else if (projectData) {
    // Project case study: CreativeWork
    structuredData = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "CreativeWork",
      "name": projectData.name,
      "headline": projectData.headline,
      "description": projectData.summary,
      "url": canonicalUrl,
      "image": imageUrl,
      "creator": orgRef
    });
  }

  const meta =
    `<meta name="description" content="${escape(desc)}"/>` +
    robotsTag +
    `<link rel="canonical" href="${canonicalUrl}"/>` +
    `<meta property="og:title" content="${escape(title)}"/>` +
    `<meta property="og:description" content="${escape(desc)}"/>` +
    `<meta property="og:type" content="website"/>` +
    `<meta property="og:url" content="${canonicalUrl}"/>` +
    `<meta property="og:image" content="${imageUrl}"/>` +
    `<meta property="og:site_name" content="Trinity Tech"/>` +
    `<meta name="twitter:card" content="summary_large_image"/>` +
    `<meta name="twitter:title" content="${escape(title)}"/>` +
    `<meta name="twitter:description" content="${escape(desc)}"/>` +
    `<meta name="twitter:image" content="${imageUrl}"/>` +
    (structuredData ? `<script type="application/ld+json">${structuredData}</script>` : "");

  out = out.replace("</head>", meta + "</head>");

  let body = "";
  if (!path) {
    body = block(
      "<h1>Trinity Tech</h1><p>" + WHAT_WE_DO + '</p><p><a href="/work" style="color:inherit">See our live work and case studies</a>: ' +
        publicProjects.map((p) => `<a href="/work/${p.slug}" style="color:inherit">${escape(p.name)}</a>`).join(", ") +
        ".</p>" + leadershipList + contactBlock,
    );
  } else if (path === "about") {
    body = block("<h1>About Trinity Tech</h1><p>" + escape(localDescription(seed.about)) + "</p>" + leadershipList + contactBlock);
  } else if (path === "work") {
    body = block("<h1>Our Work — Trinity Tech</h1><p>Explore the live projects presented in our portfolio.</p>" + projectList);
  } else if (path === "contact") {
    body = block("<h1>Contact Trinity Tech</h1><p>" + escape(desc) + "</p>" + contactBlock);
  } else if (person) {
    body = block(
      `<h1>${escape(person.name)}</h1><p><strong>${escape(person.role)}, Trinity Tech</strong></p><p>${escape(person.bio)}</p><ul>` +
        person.focus.map((f) => "<li>" + escape(f) + "</li>").join("") +
        '</ul><p><a href="' + person.linkedin + '" rel="noopener noreferrer" style="color:inherit">' + escape(person.name) + ' on LinkedIn</a></p><p><a href="/about#leadership" style="color:inherit">Leadership</a> · <a href="/work" style="color:inherit">Our work</a></p>',
    );
  } else if (projectData) {
    const live = publicProjectLink(projectData);
    body = block(
      '<h1>' + escape(projectData.name) + '</h1><p>' + escape(projectData.headline) + '</p><p>' + escape(projectData.summary) + '</p>' +
      '<h2>Project overview</h2><p>' + escape(projectData.story) + '</p><h2>Features</h2><ul>' +
      (Array.isArray(projectData.features) ? projectData.features.map((f) => '<li>' + escape(f) + '</li>').join("") : "") + '</ul>' +
      (projectData.note ? '<h2>Verification note</h2><p>' + escape(projectData.note) + '</p>' : '') +
      (live ? '<p><a href="' + live + '" rel="noopener noreferrer">View the public demo</a></p>' : '') +
      '<p><a href="/work">Trinity Tech portfolio</a> · <a href="/contact">Contact Trinity Tech</a></p>'
    );
  }
  if (body) out = out.replace('<div id="root"></div>', '<div id="root">' + body + "</div>");
  await fs.mkdir("dist/" + path, { recursive: true });
  await fs.writeFile("dist/" + (path ? path + "/" : "") + "index.html", out);
}

// Generate private /spideyy entry with strict noindex
const spideyyHtml = html.replace(
  /<title>.*?<\/title>/,
  "<title>spideyy — Private Access — Trinity Tech</title>",
).replace(
  "</head>",
  '<meta name="robots" content="noindex,nofollow,noarchive"/><link rel="canonical" href="' + origin + '/spideyy"/></head>'
);
await fs.mkdir("dist/spideyy", { recursive: true });
await fs.writeFile("dist/spideyy/index.html", spideyyHtml);

// Generate robots.txt
const robotsTxt = isPreview
  ? "User-agent: *\nDisallow: /\n"
  : `User-agent: *
Allow: /
Disallow: /spideyy
Disallow: /admin
Disallow: /api/

Sitemap: ${origin}/sitemap.xml
`;
await fs.writeFile("dist/robots.txt", robotsTxt);

// Generate sitemap.xml for public pages only
const sitemapXml =
  '<?xml version="1.0" encoding="UTF-8"?>\n' +
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  pages
    .map(([p]) => `  <url>\n    <loc>${origin}${p ? "/" + p : "/"}</loc>\n    <changefreq>monthly</changefreq>\n    <priority>${p === "" ? "1.0" : p.startsWith("work/") || p.startsWith("about/") ? "0.8" : "0.7"}</priority>\n  </url>`)
    .join("\n") +
  "\n</urlset>";

await fs.writeFile("dist/sitemap.xml", sitemapXml);
console.log("SEO export complete: routes, robots.txt, and sitemap.xml generated successfully.");
