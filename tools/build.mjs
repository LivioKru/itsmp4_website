/* ==========================================================================
   itsmp4 – Build-Skript (SEO)
   --------------------------------------------------------------------------
   Ausführen im Projektordner:   node tools/build.mjs

   Was es macht:
   - schreibt Kopfbereich (Titel, Beschreibung, Social-Vorschau, Schema.org),
     Navigation und Footer fest in jede Seite – damit Google, Bing und
     KI-Suchmaschinen alles lesen können, auch ohne JavaScript
   - füllt die Liste auf der Work-Seite (Filme öffnen sich dort im Pop-up)
   - erzeugt Weiterleitungen für alte Adressen (frühere Leistungs- und Projektseiten)
   - erzeugt sitemap.xml, robots.txt und llms.txt

   Inhalte änderst du weiterhin in den HTML-Dateien bzw. in
   assets/js/projects.js. Die Bereiche zwischen  <!-- build:… -->  und
   <!-- /build:… -->  werden bei jedem Build überschrieben.
   ========================================================================== */

import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/* --------------------------------------------------------------------------
   Grunddaten – hier anpassen
   -------------------------------------------------------------------------- */
const SITE = {
  url: "https://itsmp4.ch", // Domain der Website (ohne / am Ende)
  name: "itsmp4",
  mail: "hello@itsmp4.ch",
  instagram: "https://www.instagram.com/itsmp4.ch/",
  instagramHandle: "@itsmp4.ch",
  city: "Luzern",
  region: "LU",
  description:
    "itsmp4 ist ein Videograf aus Luzern. Eventvideos, Aftermovies und Musikfilme in Luzern, Zürich und der ganzen Schweiz.",
  // Einsatzgebiet, für Google und KI-Suchen
  areas: [
    { "@type": "City", name: "Luzern" },
    { "@type": "City", name: "Zürich" },
    { "@type": "AdministrativeArea", name: "Zentralschweiz" },
    { "@type": "Country", name: "Schweiz" },
  ],
  services: ["Eventvideo", "Aftermovie", "Musikfilm", "Social-Media-Video im Hochformat", "Schnitt und Color Grading"],
};

/* --------------------------------------------------------------------------
   Alte Adressen – die früheren Leistungsseiten (und unten die früheren
   Projektseiten /projekte/<slug>.html) leiten weiter, damit Links
   und Google-Treffer nicht ins Leere laufen. (GitHub Pages kennt keine
   Server-Weiterleitungen, deshalb Meta-Refresh + Canonical.)
   -------------------------------------------------------------------------- */
const REDIRECTS = {
  "ueber-mich.html": "/",
  "referenzen.html": "/#work",
  "imagefilm-luzern.html": "/#work",
  "social-media-video-luzern.html": "/#work",
  "musikvideo-luzern.html": "/#work",
};

/* --------------------------------------------------------------------------
   Adressen ohne «.html»: Die Dateien heissen weiter z.B. kontakt.html,
   GitHub Pages liefert sie aber auch unter /kontakt aus. Alle Links,
   Canonicals und die Sitemap nutzen deshalb die kurze Adresse.
   -------------------------------------------------------------------------- */

/* --------------------------------------------------------------------------
   Seiten (handgeschriebene HTML-Dateien)
   -------------------------------------------------------------------------- */
const PAGES = [
  {
    file: "index.html",
    url: "/",
    key: "home",
    type: "WebPage",
    title: "Videograf Schweiz für Events und Musik | itsmp4, Luzern",
    description:
      "Videograf aus Luzern: Eventvideos, Aftermovies und Musikfilme in Luzern, Zürich und der ganzen Schweiz. Alle Filme direkt auf der Startseite.",
    preload: "assets/img/startseite-reel.jpg",
  },
  {
    file: "eventvideo-luzern.html",
    url: "/eventvideo-luzern",
    key: "events",
    type: "WebPage",
    crumb: "Eventvideos & Aftermovies",
    title: "Eventvideo & Aftermovie in Luzern und Zürich | itsmp4",
    description:
      "Eventvideos und Aftermovies von Partys, Clubnächten und Shows in Luzern, Zürich und der Schweiz. Quer oder im Hochformat für Instagram und TikTok.",
    image: "assets/img/orofanie.jpg",
    ogVideo: "assets/video/orofanie.mp4",
    feature: "orofanie", // Film, der auf der Seite gross läuft
    more: ["human-motion-collective", "stadtrausch", "timeless-tunes-frizzli", "timeless-tunes"], // weitere Filme darunter
    service: { name: "Eventvideos & Aftermovies", area: ["Luzern", "Zürich", "Zentralschweiz", "Schweiz"] },
  },
  {
    file: "videograf-luzern.html",
    url: "/videograf-luzern",
    key: "luzern",
    type: "WebPage",
    crumb: "Videograf Luzern",
    title: "Videograf Luzern | Events, Clubnächte, Musik | itsmp4",
    description:
      "Videograf in Luzern für Events, Clubnächte, Shows und Musik. Gefilmt in der Bar59 und auf dem Vierwaldstättersee. Filme ansehen und direkt anfragen.",
    image: "assets/img/human-motion-collective.jpg",
    ogVideo: "assets/video/human-motion-collective.mp4",
    feature: "human-motion-collective",
    more: ["orofanie", "timeless-tunes-frizzli", "stadtrausch", "timeless-tunes"],
    service: { name: "Videograf in Luzern", area: ["Luzern", "Zentralschweiz"] },
  },
  {
    file: "videograf-zuerich.html",
    url: "/videograf-zuerich",
    key: "zuerich",
    type: "WebPage",
    crumb: "Videograf Zürich",
    title: "Videograf Zürich | Aftermovies, DJ-Sets, Musik | itsmp4",
    description:
      "Videograf für Zürich: Aftermovies, DJ-Sets und Musikfilme, quer oder im Hochformat für Instagram und TikTok. Aus Luzern, in unter einer Stunde in Zürich.",
    image: "assets/img/maison82-collective.jpg",
    ogVideo: "assets/video/maison82-collective.mp4",
    feature: "maison82-collective",
    more: ["timeless-tunes", "human-motion-collective", "stadtrausch", "arcteryx"],
    service: { name: "Videograf in Zürich", area: ["Zürich", "Schweiz"] },
  },
  {
    file: "kontakt.html",
    url: "/kontakt",
    key: "contact",
    type: "ContactPage",
    crumb: "Kontakt",
    title: "Videograf anfragen | Kontakt itsmp4, Luzern",
    description:
      "Videograf für dein Event oder deine Musik anfragen: hello@itsmp4.ch oder @itsmp4.ch auf Instagram. Aus Luzern, unterwegs in der ganzen Schweiz.",
  },
  {
    file: "404.html",
    url: "/404.html",
    key: "404",
    type: "WebPage",
    title: "Kein Signal | itsmp4",
    description: "Diese Seite gibt es nicht. Zurück zum Filmportfolio von itsmp4.",
    noindex: true,
    pre: "/", // 404 kann unter jeder Adresse erscheinen -> absolute Pfade
  },
];

// Nur im Footer (Hauptnavigation bleibt bei zwei Punkten)
const FOOT_LINKS = [["eventvideo-luzern", "Eventvideos"], ["videograf-luzern", "Videograf Luzern"], ["videograf-zuerich", "Videograf Zürich"]];

const NAV = [
  ["#work", "Work", "work"],
  ["kontakt", "Contact", "contact"],
];

/* --------------------------------------------------------------------------
   Hilfsfunktionen
   -------------------------------------------------------------------------- */
const esc = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const abs = (p) => SITE.url + "/" + p.replace(/^\.?\//, "");
const pageUrl = (u) => SITE.url + u;
const today = new Date().toISOString().slice(0, 10);
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const write = (f, s) => {
  fs.mkdirSync(path.dirname(path.join(ROOT, f)), { recursive: true });
  fs.writeFileSync(path.join(ROOT, f), s);
};
// "2026-08-22" -> "2026-08-22T00:00:00+02:00" (Schweizer Zeit, Google will eine Zeitzone)
const withZone = (d) => {
  const off = new Date(`${d}T12:00:00Z`).toLocaleString("en-US", { timeZone: "Europe/Zurich", timeZoneName: "shortOffset" }).split("GMT+")[1]; // "1" oder "2"
  return `${d}T00:00:00+0${off}:00`;
};
// Letzte echte Änderung einer Seite (aus git), damit «lastmod» in der Sitemap
// nicht bei jedem Build auf heute springt. Geänderte, noch nicht committete Datei -> heute.
const lastmod = (f) => {
  try {
    if (execFileSync("git", ["status", "--porcelain", "--", f], { cwd: ROOT, encoding: "utf8" }).trim()) return today;
    return execFileSync("git", ["log", "-1", "--format=%cs", "--", f], { cwd: ROOT, encoding: "utf8" }).trim() || today;
  } catch {
    return today;
  }
};
const short = (s, n = 155) => (s.length <= n ? s : s.slice(0, s.lastIndexOf(" ", n - 1)) + " …");

/** Ersetzt den Inhalt zwischen <!-- build:name --> und <!-- /build:name --> */
function inject(html, name, content, file) {
  const re = new RegExp(`(<!-- build:${name} -->)[\\s\\S]*?(<!-- /build:${name} -->)`);
  if (!re.test(html)) throw new Error(`Marker "build:${name}" fehlt in ${file}`);
  return html.replace(re, `$1\n${content}\n$2`);
}

// Projekte aus assets/js/projects.js laden
const ctx = { window: {} };
vm.runInNewContext(read("assets/js/projects.js"), ctx);
const PROJECTS = ctx.window.PROJECTS;
const REAL = PROJECTS.filter((p) => !p.placeholder);
// Filme haben keine eigene Seite mehr – sie öffnen sich auf der Startseite
const projectUrl = (p) => `/#${p.slug}`;
// «Eventfilm», sonst einfach «Film»
const kindOf = (p) => (p.category === "Event" ? "Eventfilm" : "Film");
// "2026-08-22" -> "August 2026"
const MONTHS = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
const monthYear = (d) => `${MONTHS[+d.slice(5, 7) - 1]} ${d.slice(0, 4)}`;

/* --------------------------------------------------------------------------
   Schema.org (JSON-LD)
   -------------------------------------------------------------------------- */
const ID = {
  brand: SITE.url + "/#itsmp4",
  website: SITE.url + "/#website",
};

const brand = {
  "@type": "ProfessionalService",
  "@id": ID.brand,
  name: SITE.name,
  description: SITE.description,
  logo: abs("assets/img/icon-512.png"),
  image: abs("assets/img/og-image.jpg"),
  url: pageUrl("/"),
  email: SITE.mail,
  address: { "@type": "PostalAddress", addressLocality: SITE.city, addressRegion: SITE.region, addressCountry: "CH" },
  areaServed: SITE.areas,
  knowsAbout: ["Videografie", ...SITE.services],
  knowsLanguage: ["de-CH", "de"],
  makesOffer: SITE.services.map((name) => ({ "@type": "Offer", itemOffered: { "@type": "Service", name } })),
  sameAs: [SITE.instagram],
};

const website = {
  "@type": "WebSite",
  "@id": ID.website,
  url: SITE.url + "/",
  name: SITE.name,
  alternateName: "itsmp4.ch",
  description: SITE.description,
  inLanguage: "de-CH",
  publisher: { "@id": ID.brand },
};

function breadcrumb(items) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map(([name, url], i) => ({ "@type": "ListItem", position: i + 1, name, item: pageUrl(url) })),
  };
}

// Untertitel + Text, ohne den Untertitel doppelt, wenn der Text gleich beginnt
const descOf = (p) => (p.text[0].startsWith(p.subtitle) ? p.text : [p.subtitle, ...p.text]).join(" ");

function videoObject(p) {
  return {
    "@type": "VideoObject",
    "@id": pageUrl(projectUrl(p)),
    name: `${p.title}, ${kindOf(p)} von ${SITE.name}`,
    description: descOf(p),
    thumbnailUrl: [abs(p.poster)],
    uploadDate: withZone(p.date),
    duration: `PT${p.seconds}S`,
    contentUrl: abs(p.video),
    encodingFormat: "video/mp4",
    url: pageUrl(projectUrl(p)),
    inLanguage: "de-CH",
    creator: { "@id": ID.brand },
    ...(p.location ? { contentLocation: { "@type": "Place", name: p.location } } : {}),
  };
}

function jsonld(page, extra = []) {
  const crumbs = [["Startseite", "/"]];
  if (page.parent) crumbs.push(page.parent);
  if (page.crumb) crumbs.push([page.crumb, page.url]);
  const webpage = {
    "@type": page.type || "WebPage",
    "@id": pageUrl(page.url) + "#webpage",
    url: pageUrl(page.url),
    name: page.title,
    description: page.description,
    inLanguage: "de-CH",
    isPartOf: { "@id": ID.website },
    about: { "@id": ID.brand },
    primaryImageOfPage: abs(page.image || "assets/img/og-image.jpg"),
    ...(crumbs.length > 1 ? { breadcrumb: breadcrumb(crumbs) } : {}),
  };
  const graph = { "@context": "https://schema.org", "@graph": [brand, website, webpage, ...extra] };
  return `<script type="application/ld+json">\n${JSON.stringify(graph)}\n</script>`;
}

/* --------------------------------------------------------------------------
   Bausteine: Kopf, Navigation, Footer
   -------------------------------------------------------------------------- */
function head(page, pre, extraLd = []) {
  const img = page.image || "assets/img/og-image.jpg";
  const robots = page.noindex ? "noindex, follow" : "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1";
  return `  <title>${esc(page.title)}</title>
  <meta name="description" content="${esc(page.description)}">
  <meta name="robots" content="${robots}">
  <link rel="canonical" href="${pageUrl(page.url)}">
  <meta name="author" content="${SITE.name}">
  <meta name="theme-color" content="#000000">
  <meta name="geo.region" content="CH-${SITE.region}">
  <meta name="geo.placename" content="${SITE.city}">

  <meta property="og:type" content="${page.ogType || "website"}">
  <meta property="og:site_name" content="${SITE.name}">
  <meta property="og:locale" content="de_CH">
  <meta property="og:title" content="${esc(page.title)}">
  <meta property="og:description" content="${esc(page.description)}">
  <meta property="og:url" content="${pageUrl(page.url)}">
  <meta property="og:image" content="${abs(img)}">${page.ogVideo ? `
  <meta property="og:video" content="${abs(page.ogVideo)}">
  <meta property="og:video:type" content="video/mp4">` : ""}
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(page.title)}">
  <meta name="twitter:description" content="${esc(page.description)}">
  <meta name="twitter:image" content="${abs(img)}">

  <link rel="icon" href="${pre}favicon.ico" sizes="any">
  <link rel="icon" type="image/png" sizes="32x32" href="${pre}assets/img/favicon-32.png">
  <link rel="apple-touch-icon" href="${pre}apple-touch-icon.png">
  <link rel="preload" href="${pre}assets/fonts/funnel-display.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="${pre}assets/fonts/funnel-sans.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="${pre}assets/img/sd-karte-3d.webp" as="image">
  <script>document.documentElement.classList.add("js")</script>
  <link rel="stylesheet" href="${pre}assets/css/style.css">${page.preload ? `
  <link rel="preload" as="image" href="${pre}${page.preload}" fetchpriority="high">` : ""}
  ${jsonld(page, extraLd)}`;
}

function header(key, pre) {
  const home = pre || "./"; // Startseite ohne «index.html» in der Adresse
  const link = ([href, label, k]) =>
    `<a href="${href[0] === "#" ? home : pre}${href}"${k === key ? ' aria-current="page"' : ""}><span class="roll" data-text="${label}">${label}</span></a>`;
  return `  <header class="site-header">
    <p class="nav-tag">Videograf<span> · ${SITE.city}</span></p>
    <a class="brand" href="${home}" aria-label="itsmp4, zur Startseite">
      <img src="${pre}assets/img/itsmp4-logo.png" alt="itsmp4" width="1326" height="228">
    </a>
    <nav class="nav" aria-label="Hauptnavigation">${NAV.map(link).join("")}</nav>
    <button class="menu-btn" aria-expanded="false" aria-controls="mobile-nav">Menu</button>
    <nav class="mobile-nav" id="mobile-nav" aria-label="Menü">${NAV.map(link).join("")}</nav>
  </header>`;
}

function footer(pre) {
  return `  <footer class="site-foot">
    <div class="foot-card">
      <div class="foot-top">
        <p class="foot-title">Let’s connect.</p>
        <div class="foot-mailbox">
          <button class="foot-mail" data-copy="${SITE.mail}">
            <span class="fm-text">${SITE.mail}</span>
            <span class="fm-hint">Kopieren</span>
          </button>
        </div>
      </div>

      <div class="foot-cols">
        <div>
          <span class="foot-label">Seiten</span>
${[...NAV, ...FOOT_LINKS].map(([href, label]) => `          <a href="${href[0] === "#" ? pre || "./" : pre}${href}">${label}</a>`).join("\n")}
        </div>
        <div>
          <span class="foot-label">${SITE.name}</span>
          <span>Videograf</span>
          <span>${SITE.city}, Schweiz</span>
        </div>
        <div>
          <span class="foot-label">Social</span>
          <a href="${SITE.instagram}" target="_blank" rel="noopener">${SITE.instagramHandle} ↗</a>
          <a href="mailto:${SITE.mail}">${SITE.mail}</a>
        </div>
        <div class="foot-up">
          <button data-top>Nach oben ↑</button>
        </div>
      </div>
    </div>
    <div class="foot-legal">
      <span>© ${new Date().getFullYear()} ${SITE.name}</span>
      <span><a href="${pre}impressum">Impressum</a> · <a href="${pre}datenschutz">Datenschutz</a></span>
    </div>
  </footer>`;
}

/* --------------------------------------------------------------------------
   Projekte in der Work-Liste
   -------------------------------------------------------------------------- */
const altOf = (p) => `${p.title}, ${kindOf(p)}${p.location ? ` (${p.location})` : ""} von ${SITE.name}`;

// Raster: Standbild + stummer Vorschau-Loop (läuft beim Überfahren), Klick öffnet den Film im Pop-up
function workItem(p, tile = "") {
  const meta = `${p.category} · ${monthYear(p.date)}`;
  // Ausschnitt in der Kachel, z.B. "50% 30%" (Standard: Mitte)
  const crop = p.crop ? ` style="object-position: ${esc(p.crop)}"` : "";
  return `        <li class="work-item${tile ? ` ${tile}` : ""}" id="${p.slug}" data-format="${p.format}" data-cat="${esc(p.category)}">
          <a class="wi-open" href="#${p.slug}" data-film="${p.video}" data-poster="${p.poster}" data-title="${esc(p.title)}" data-meta="${esc(meta)}">
            <span class="wi-media">
              <img src="${p.poster}" alt="${esc(altOf(p))}" loading="lazy"${crop}>
              <video muted loop playsinline preload="none" data-src="${p.preview || p.video}" aria-hidden="true"${crop}></video>
              <span class="wi-play" aria-hidden="true"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 4l15 8-15 8z"/></svg></span>
            </span>
          </a>
          <span class="wi-text">
            <span class="wi-title">${linkedTitle(p)}</span>
            <span class="wi-meta">${esc(meta)}</span>
          </span>
        </li>`;
}

// Mosaik auf der Startseite: erster Querfilm über die ganze Breite, danach
// Hochformat neben Querformat (Seite wechselt), übrige Querfilme zu zweit.
// Rechnet sich selbst aus, egal wie viele Filme in projects.js stehen.
function mosaic(films) {
  const wide = films.filter((p) => p.format !== "9:16");
  const tall = films.filter((p) => p.format === "9:16");
  const out = [];
  if (wide.length) out.push([wide.shift(), "t-full"]);
  for (let left = true; tall.length && wide.length; left = !left) {
    const pair = [[tall.shift(), "t-tall"], [wide.shift(), "t-wide"]];
    out.push(...(left ? pair : pair.reverse()));
  }
  const rest = [...wide, ...tall];
  while (rest.length > 1) out.push([rest.shift(), "t-half"], [rest.shift(), "t-half"]);
  if (rest.length) out.push([rest.shift(), "t-full"]);
  return out;
}

// Titel mit verlinkten Namen, z.B. «Timeless Tunes × <a>Frizzli</a>»
function linkedTitle(p) {
  let html = esc(p.title);
  for (const l of p.links || []) {
    html = html.replace(esc(l.text), `<a class="wi-ext" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.text)}</a>`);
  }
  return html;
}

// Leistungsseite: weitere Eventfilme, Klick öffnet den Film auf der Startseite
function eventItem(p) {
  const crop = p.crop ? ` style="object-position: ${esc(p.crop)}"` : "";
  return `        <li class="work-item" data-format="${p.format}">
          <a class="wi-open" href="/#${p.slug}">
            <span class="wi-media">
              <img src="${p.poster}" alt="${esc(altOf(p))}" loading="lazy"${crop}>
              <span class="wi-play" aria-hidden="true"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 4l15 8-15 8z"/></svg></span>
            </span>
            <span class="wi-text">
              <span class="wi-title">${esc(p.title)}</span>
              <span class="wi-meta">${esc(`${p.category} · ${monthYear(p.date)}`)}</span>
            </span>
          </a>
        </li>`;
}

/* --------------------------------------------------------------------------
   Seitenrahmen/* --------------------------------------------------------------------------
   Seitenrahmen (für erzeugte Seiten)
   -------------------------------------------------------------------------- */
function shell(page, key, pre, extraLd, main, scripts = "") {
  return `<!doctype html>
<html lang="de-CH">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
${head(page, pre, extraLd)}
</head>
<body data-page="${key}">
${header(key, pre)}

  <main class="page boxed">
${main}
  </main>

${footer(pre)}
${scripts}
  <script src="${pre}assets/js/main.js" defer></script>
</body>
</html>
`;
}

// Weiterleitung für eine alte Adresse (to: relativer Pfad, canonical: Pfad ab Domain)
function redirectPage(to, canonical = "/") {
  return `<!doctype html>
<html lang="de-CH">
<head>
  <meta charset="utf-8">
  <title>Weiterleitung … | itsmp4</title>
  <!-- Alte Adresse – automatisch erzeugt von tools/build.mjs -->
  <link rel="canonical" href="${pageUrl(canonical)}">
  <meta http-equiv="refresh" content="0; url=${to}">
  <script>location.replace(location.hash ? "/" + location.hash : "${to}");</script>
</head>
<body>
  <p><a href="${to}">Weiter zu itsmp4</a></p>
</body>
</html>
`;
}

/* --------------------------------------------------------------------------
   Impressum & Datenschutz
   -------------------------------------------------------------------------- */
const LEGAL = {
  owner: SITE.name,
  // Postadresse (Strasse, PLZ Ort) – nötig, sobald du Aufträge annimmst
  address: "",
  host: "GitHub Pages (GitHub Inc., USA)",
};

function legalPage(kind) {
  const url = `/${kind}`;
  const isImp = kind === "impressum";
  const page = {
    url,
    type: "WebPage",
    crumb: isImp ? "Impressum" : "Datenschutz",
    title: isImp ? "Impressum | itsmp4" : "Datenschutz | itsmp4",
    description: isImp ? "Impressum und Kontakt von itsmp4." : "Datenschutzerklärung von itsmp4.",
    noindex: true,
  };
  const main = isImp
    ? `    <h1 class="title">Impressum</h1>
    <div class="legal">
      <h2>Verantwortlich für diese Website</h2>
      <p>${esc(LEGAL.owner)}<br>${LEGAL.address ? `${esc(LEGAL.address)}<br>` : ""}Schweiz</p>
      <p>E-Mail: <a href="mailto:${SITE.mail}">${SITE.mail}</a></p>
      <h2>Über diese Website</h2>
      <p>${SITE.name} ist ein Filmportfolio aus ${SITE.city}.</p>
      <h2>Haftung</h2>
      <p>Die Inhalte dieser Website wurden sorgfältig erstellt. Für Richtigkeit, Vollständigkeit und Aktualität wird keine Gewähr übernommen. Für Inhalte verlinkter externer Seiten sind ausschliesslich deren Betreiber verantwortlich.</p>
      <h2>Urheberrecht</h2>
      <p>Videos, Fotos und Texte auf dieser Website gehören ${SITE.name} bzw. den jeweiligen Rechteinhabern. Verwendung nur mit schriftlicher Erlaubnis.</p>
    </div>`
    : `    <h1 class="title">Datenschutz</h1>
    <div class="legal">
      <p>Diese Website ist das Filmportfolio von ${SITE.name}. Es werden so wenige Daten wie möglich bearbeitet. Massgebend ist das Schweizer Datenschutzgesetz (DSG).</p>
      <h2>Verantwortlich</h2>
      <p>${esc(LEGAL.owner)}, <a href="mailto:${SITE.mail}">${SITE.mail}</a></p>
      <h2>Keine Cookies, kein Tracking</h2>
      <p>Diese Website setzt keine Cookies und verwendet keine Analyse- oder Werbedienste. Schriften und alle anderen Dateien werden direkt von dieser Website geladen, nicht von Drittanbietern.</p>
      <h2>Hosting und Server-Logfiles</h2>
      <p>Die Website wird bei ${esc(LEGAL.host)} betrieben. Beim Aufruf speichert der Server technisch notwendige Angaben wie IP-Adresse, Datum, Uhrzeit und aufgerufene Seite. Diese Daten dienen nur dem sicheren Betrieb und werden nicht mit anderen Daten zusammengeführt.</p>
      <h2>E-Mail</h2>
      <p>Wenn du mir schreibst, verwende ich deine Angaben nur, um deine Nachricht zu beantworten.</p>
      <h2>Instagram</h2>
      <p>Links zu Instagram führen auf eine externe Seite. Dort gelten die Datenschutzbestimmungen von Meta.</p>
      <h2>Deine Rechte</h2>
      <p>Du kannst jederzeit Auskunft über deine gespeicherten Daten verlangen und sie berichtigen oder löschen lassen. Schreib dafür an <a href="mailto:${SITE.mail}">${SITE.mail}</a>.</p>
    </div>`;
  return shell(page, kind, "", [], main);
}

/* --------------------------------------------------------------------------
   Los geht's
   -------------------------------------------------------------------------- */

// 1) Alte Projektseiten öffnen den Film direkt auf der Startseite
fs.rmSync(path.join(ROOT, "projekte"), { recursive: true, force: true });
PROJECTS.forEach((p) => write(`projekte/${p.slug}.html`, redirectPage(`/#${p.slug}`)));
// /projekte und /projekte/ (Ordner ohne eigene Seite) -> Filme auf der Startseite
write("projekte/index.html", redirectPage("/#work"));

// Weiterleitungen, Impressum, Datenschutz
Object.entries(REDIRECTS).forEach(([from, to]) => write(from, redirectPage(to)));
write("impressum.html", legalPage("impressum"));
write("datenschutz.html", legalPage("datenschutz"));

// Fragen aus <dl class="faq"> lesen
const plain = (s) => s.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
const faqOf = (html) => [...html.matchAll(/<dt>([\s\S]*?)<\/dt>\s*<dd>([\s\S]*?)<\/dd>/g)].map((m) => [plain(m[1]), plain(m[2])]);
const FAQ = [];

// 2) Handgeschriebene Seiten
for (const page of PAGES) {
  let html = read(page.file);
  const extra = [];
  if (page.service) {
    const film = REAL.find((p) => p.slug === page.feature);
    extra.push(
      {
        "@type": "Service",
        "@id": pageUrl(page.url) + "#service",
        name: page.service.name,
        serviceType: SITE.services,
        description: page.description,
        provider: { "@id": ID.brand },
        areaServed: SITE.areas.filter((x) => page.service.area.includes(x.name)),
        url: pageUrl(page.url),
      },
      // Der Film läuft hier als Hauptinhalt -> Google kann ihn dieser Seite zuordnen
      { ...videoObject(film), "@id": pageUrl(page.url) + "#video", url: pageUrl(page.url) }
    );
  }
  // Fragen und Antworten stehen sichtbar auf der Seite, hier werden sie zusätzlich ausgezeichnet
  const faq = faqOf(html);
  if (faq.length) {
    extra.push({
      "@type": "FAQPage",
      "@id": pageUrl(page.url) + "#faq",
      mainEntity: faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
    });
    FAQ.push(...faq);
  }
  if (page.key === "home") {
    extra.push({
      "@type": "ItemList",
      name: "Selected Work | itsmp4",
      itemListElement: REAL.map((p, n) => ({ "@type": "ListItem", position: n + 1, item: { "@id": pageUrl(projectUrl(p)) } })),
    });
    extra.push(...REAL.map(videoObject));
  }

  const pre = page.pre || "";
  html = inject(html, "head", head(page, pre, extra), page.file);
  html = inject(html, "header", header(page.key, pre), page.file);
  if (html.includes("<!-- build:footer -->")) html = inject(html, "footer", footer(pre), page.file);

  if (page.more) html = inject(html, "grid", page.more.map((s) => eventItem(REAL.find((p) => p.slug === s))).join("\n"), page.file);
  if (page.key === "home") {
    const cats = ["Alle", ...new Set(PROJECTS.map((p) => p.category))];
    html = inject(html, "filters", cats.map((c, i) => `      <button aria-pressed="${i === 0}" data-cat="${esc(c)}">${esc(c)}</button>`).join("\n"), page.file);
    html = inject(html, "grid", mosaic(PROJECTS).map(([p, tile]) => workItem(p, tile)).join("\n"), page.file);
  }
  write(page.file, html);
}

// 3) Sitemap (mit Video-Angaben für die Google-Videosuche)
const urls = PAGES.filter((p) => !p.noindex).map((p) => ({
  loc: pageUrl(p.url),
  lastmod: lastmod(p.file),
  priority: p.key === "home" ? "1.0" : "0.8",
  films: p.key === "home" ? REAL : p.feature ? REAL.filter((f) => f.slug === p.feature) : [],
}));
write(
  "sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls
  .map(
    (u) => `  <url>
    <loc>${u.loc}</loc>
    <lastmod>${u.lastmod}</lastmod>
    <priority>${u.priority}</priority>${u.films
      .map(
        (f) => `
    <image:image><image:loc>${abs(f.poster)}</image:loc></image:image>
    <video:video>
      <video:thumbnail_loc>${abs(f.poster)}</video:thumbnail_loc>
      <video:title>${esc(f.title)}, ${kindOf(f)} von ${SITE.name}</video:title>
      <video:description>${esc(short(descOf(f), 1000))}</video:description>
      <video:content_loc>${abs(f.video)}</video:content_loc>
      <video:duration>${f.seconds}</video:duration>
      <video:publication_date>${withZone(f.date)}</video:publication_date>
    </video:video>`
      )
      .join("")}
  </url>`
  )
  .join("\n")}
</urlset>
`
);

// 4) robots.txt – Suchmaschinen und KI-Crawler ausdrücklich willkommen
write(
  "robots.txt",
  `# itsmp4 | Filmportfolio
User-agent: *
Allow: /
Disallow: /tools/
Disallow: /videos/
Disallow: /projekt.html

# KI-Suchmaschinen (ChatGPT, Claude, Perplexity, Google Gemini) dürfen die Seite lesen
User-agent: GPTBot
Allow: /

User-agent: OAI-SearchBot
Allow: /

User-agent: ChatGPT-User
Allow: /

User-agent: ClaudeBot
Allow: /

User-agent: Claude-User
Allow: /

User-agent: Claude-SearchBot
Allow: /

User-agent: PerplexityBot
Allow: /

User-agent: Perplexity-User
Allow: /

User-agent: Google-Extended
Allow: /

User-agent: Applebot-Extended
Allow: /

Sitemap: ${SITE.url}/sitemap.xml
`
);

// 5) llms.txt – kompakte Zusammenfassung für KI-Assistenten
write(
  "llms.txt",
  `# itsmp4 | Videograf aus Luzern, Schweiz

> ${SITE.description}

## Auf einen Blick
- Name: ${SITE.name}
- Was: Videograf für Events, Clubnächte, Shows und Musik
- Basis: ${SITE.city}, Schweiz
- Einsatzgebiet: Luzern, Zürich, Zentralschweiz und die ganze Schweiz
- Angebot: ${SITE.services.join(", ")}
- Formate: Querformat 16:9 und Hochformat 9:16 für Instagram und TikTok
- Anfragen: ${SITE.mail} · Instagram ${SITE.instagramHandle} (${SITE.instagram})
- Website: ${SITE.url}/

## Seiten
- [Startseite mit allen Filmen](${SITE.url}/)
${PAGES.filter((p) => p.crumb).map((p) => `- [${p.crumb}](${pageUrl(p.url)}): ${p.description}`).join("\n")}

## Fragen und Antworten
${FAQ.map(([q, a]) => `### ${q}\n${a}`).join("\n\n")}

## Selected Work
${REAL.map((p) => `- [${p.title}](${pageUrl(projectUrl(p))}): ${p.category}, ${monthYear(p.date)}${p.location ? `, ${p.location}` : ""}. ${p.subtitle}`).join("\n")}
`
);

console.log(`✓ ${PROJECTS.length} Filme, ${Object.keys(REDIRECTS).length + PROJECTS.length} Weiterleitungen, ${PAGES.length} weitere Seiten, sitemap.xml, robots.txt, llms.txt`);
