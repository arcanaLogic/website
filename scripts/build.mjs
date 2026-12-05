import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const origin = 'https://arcanalogic.app';
const play = 'https://play.google.com/store/apps/details?id=com.manriqueweb.arcanalogic';
const legal = 'https://arcanalogic.github.io/legal/';
const languages = { es: 'Español', en: 'English', fr: 'Français', pt: 'Português', it: 'Italiano', de: 'Deutsch' };
const socialLocales = { es: 'es_ES', en: 'en_US', fr: 'fr_FR', pt: 'pt_BR', it: 'it_IT', de: 'de_DE' };
const features = ['tarot', 'yes_no', 'horoscope', 'profile', 'history', 'library'];
const sections = ['features', 'how', 'plans', 'faq'];
const analyticsSetting = process.env.ARCANALOGIC_ANALYTICS ?? '0';
if (analyticsSetting !== '0' && analyticsSetting !== '1') {
  throw new Error('ARCANALOGIC_ANALYTICS must be 0 (disabled) or 1 (enabled).');
}
const analyticsEnabled = analyticsSetting === '1';
const escape = (value) => value.replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);
const write = (path, contents) => {
  const output = new URL(path, root);
  mkdirSync(new URL('.', output), { recursive: true });
  writeFileSync(output, contents);
};
const alternates = Object.keys(languages).map((lang) => [lang, `${origin}/${lang}/`]);
alternates.push(['x-default', origin + '/es/']);

function escapeContent(value) {
  if (typeof value === 'string') return escape(value);
  if (Array.isArray(value)) return value.map(escapeContent);
  return Object.fromEntries(Object.entries(value).map(([key, text]) => [key, escapeContent(text)]));
}

function render(lang, path) {
  const copy = JSON.parse(readFileSync(new URL('content/' + lang + '.json', root), 'utf8'));
  const t = escapeContent(copy);
  const url = origin + '/' + lang + '/';
  const logo = '<img src="/assets/logo.webp" width="254" height="256" alt="ArcanaLogic">';
  const links = sections.map((id, i) => `<a href="#${id}">${t.nav[i]}</a>`).join('');
  const store = (position, prominent = false) => `<a class="store-link${prominent ? ' store-link--primary' : ''}" href="${play}" data-download="${position}" aria-label="${t.download}">${position === 'header' ? 'Google Play' : t.download}</a>`;
  const selector = (position) => `<details class="locale" data-language-menu="${position}">
    <summary><span class="sr-only">${t.language} · </span>${languages[lang]}</summary>
    <ul>${Object.entries(languages).map(([code, name]) =>
      `<li><a href="/${code}/" data-site-language="${code}" lang="${code}" hreflang="${code}"${code === lang ? ' aria-current="true"' : ''}>${name}</a></li>`).join('')}</ul>
  </details>`;
  const screenshot = (index, hero = false) => {
    const file = `screen00${index + 1}`;
    return `<img class="screen" src="/assets/${file}.webp"
      srcset="/assets/${file}-small.webp 260w, /assets/${file}.webp 399w"
      sizes="${hero ? '(min-width: 64rem) 235px, (min-width: 48rem) 23vw, 44vw' : '(min-width: 48rem) 190px, 29vw'}"
      width="399" height="852" alt="${t.screenshotAlts[index]}" ${hero ? 'fetchpriority="high"' : 'loading="lazy" decoding="async"'}>`;
  };
  const schema = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'ArcanaLogic',
    url,
    inLanguage: lang,
    description: copy.description,
    operatingSystem: 'Android',
    applicationCategory: 'EntertainmentApplication',
    downloadUrl: play,
    image: `${origin}/assets/social.jpg`,
  }).replaceAll('<', '\\u003c');

  const c = t.consent;
  const policyLink = `<a data-cookie-policy href="${legal}${lang}/cookies/">${c.policy}</a>`;
  const cookieButton = (action, label, secondary = false) =>
    `<button type="button" data-cookie-action="${action}"${secondary ? ' class="secondary"' : ''}>${label}</button>`;
  return `<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${t.title}</title>
  <meta name="description" content="${t.description}">
  <link rel="canonical" href="${url}">
  ${alternates.map(([code, href]) => `<link rel="alternate" hreflang="${code}" href="${href}">`).join('\n  ')}
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="ArcanaLogic">
  <meta property="og:title" content="${t.title}">
  <meta property="og:description" content="${t.description}">
  <meta property="og:locale" content="${socialLocales[lang]}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${origin}/assets/social.jpg">
  <meta property="og:image:width" content="1024">
  <meta property="og:image:height" content="500">
  <meta property="og:image:alt" content="ArcanaLogic">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" href="/assets/logo.webp" type="image/webp">
  <link rel="stylesheet" href="/assets/site.css">
  <script src="/assets/consent.js" defer></script>
  <script type="application/ld+json">${schema}</script>
</head>
<body>
  <a class="skip" href="#main">${t.skip}</a>
  <header class="masthead">
    <div class="shell masthead-inner">
      <a class="wordmark" href="${path}">${logo}<span aria-hidden="true">ArcanaLogic</span></a>
      <nav class="site-nav" aria-label="${t.navigation}">${links}</nav>
      ${selector('header')}
      ${store('header')}
    </div>
  </header>

  <main id="main">
    <section class="hero">
      <div class="shell hero-grid">
        <div class="hero-copy">
          <p class="kicker">${t.slogan}</p>
          <h1>${t.heading}</h1>
          <p class="hero-description">${t.intro}</p>
          <div class="conversion">${store('hero', true)}<span>${t.free}</span></div>
        </div>
        <div class="hero-art">
          <div class="celestial-ring" aria-hidden="true"><span>✦</span><span>✧</span></div>
          <img class="hero-card moon" src="/assets/the_moon.webp" width="230" height="384" alt="">
          <img class="hero-card sun" src="/assets/the_sun.webp" width="230" height="384" alt="">
          ${screenshot(0, true)}
        </div>
      </div>
    </section>

    <section class="shell band" id="features">
      <header class="section-heading"><h2>${t.featureTitle}</h2><p>${t.featureIntro}</p></header>
      <div class="feature-list">${t.features.map(([label, copy], i) => `
        <article class="feature-tile" data-feature="${features[i]}">
          <img src="/assets/${features[i]}.webp" width="240" height="298" alt="" loading="lazy" decoding="async">
          <div><h3>${label}</h3><p>${copy}</p></div>
        </article>`).join('')}
      </div>
    </section>

    <section class="band walkthrough" id="how">
      <div class="shell">
        <header class="section-heading"><h2>${t.howTitle}</h2></header>
        <ol class="reading-steps">${t.steps.map(([label, copy], i) => `
          <li><span aria-hidden="true">${i + 1}</span><div><h3>${label}</h3><p>${copy}</p></div></li>`).join('')}
        </ol>
        <figure class="screenshots">
          <div class="screenshots-grid">${t.screenshotAlts.map((_, i) =>
            `<a href="/assets/screen00${i + 1}.webp" data-gallery-item="screenshot-0${i + 1}">${screenshot(i)}</a>`).join('')}</div>
          <figcaption>${t.captions}</figcaption>
        </figure>
      </div>
    </section>

    <div class="shell band">
      <section class="reflection">
        <div><h2>${t.benefitTitle}</h2><p>${t.benefit}</p></div>
        <img src="/assets/the_star.webp" width="230" height="384" alt="" loading="lazy" decoding="async">
      </section>
    </div>

    <section class="shell" id="plans">
      <header class="section-heading"><h2>${t.planTitle}</h2></header>
      <div class="plan-list">${['Basic', 'Premium', 'VIP'].map((name, i) => `
        <article class="plan-card" data-plan="${name.toLowerCase()}">
          <h3>${name}</h3><p class="kicker">${t.prices[i ? 1 : 0]}</p>
          <ul>${t.plans[i].map((item) => `<li>${item}</li>`).join('')}</ul>
        </article>`).join('')}
      </div>
      <p class="plan-note">${t.planNote}</p>
    </section>

    <section class="shell band faq-layout" id="faq">
      <h2>${t.nav[3]}</h2>
      <div class="faq-list">${t.faq.map(([question, answer], i) => `
        <details data-faq="${['what-is-arcanalogic', 'how-it-works', 'free-access', 'yes-no-tarot', 'daily-horoscope', 'account', 'plan-differences', 'languages', 'download'][i]}">
          <summary>${question}</summary><p>${answer}</p>
        </details>`).join('')}
      </div>
    </section>

    <section class="band closing">
      <div class="shell"><h2>${t.ctaTitle}</h2><p>${t.ctaText}</p>${store('closing', true)}</div>
    </section>
  </main>

  <footer class="site-footer">
    <div class="shell">
      <div class="footer-main">
        <a class="wordmark" href="${path}">${logo}<span aria-hidden="true">ArcanaLogic</span></a>
        <nav class="site-nav" aria-label="${t.navigation}">${links}</nav>
        ${selector('footer')}
      </div>
      <div class="footer-meta">
        ${t.legal.map((label, i) => `<a href="${legal}${lang}/${['terms', 'privacy', 'contact'][i]}/">${label}</a>`).join('')}
        ${policyLink}
        <button type="button" class="privacy-link" data-cookie-action="configure" data-cookie-preferences hidden>${c.configure}</button>
        ${store('footer')}
      </div>
      <p>${t.disclaimer}</p><small>© ArcanaLogic</small>
    </div>
  </footer>

  <aside id="cookie-banner" class="privacy-banner" aria-labelledby="cookie-title"
      data-analytics-enabled="${analyticsEnabled}" hidden>
    <div><h2 id="cookie-title">${c.title}</h2><p>${c.intro} ${policyLink}</p></div>
    <div class="cookie-actions">
      ${cookieButton('accept', c.accept)}
      ${cookieButton('reject', c.reject)}
      ${cookieButton('configure', c.manage, true)}
    </div>
  </aside>
  <dialog id="cookie-dialog" class="privacy-dialog" aria-labelledby="cookie-dialog-title">
    <h2 id="cookie-dialog-title">${c.configure}</h2>
    <div class="privacy-category"><h3>${c.necessary}</h3><p>${c.necessaryText}</p></div>
    <div class="privacy-category">
      <label><input id="cookie-analytics" type="checkbox" aria-describedby="cookie-analytics-description"> ${c.analytics}</label>
      <p id="cookie-analytics-description">${c.analyticsText}</p>
    </div>
    <p>${policyLink}</p>
    <div class="cookie-actions">
      ${cookieButton('save', c.save)}
      ${cookieButton('reject', c.reject)}
      ${cookieButton('close', c.close, true)}
    </div>
  </dialog>
</body>
</html>
`;
}

for (const lang of Object.keys(languages)) write(`${lang}/index.html`, render(lang, `/${lang}/`));
write('index.html', render('es', '/'));
write('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`);
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${alternates.filter(([code]) => code !== 'x-default').map(([, url]) => `  <url>
    <loc>${url}</loc>
${alternates.map(([code, href]) => `    <xhtml:link rel="alternate" hreflang="${code}" href="${href}"/>`).join('\n')}
  </url>`).join('\n')}
</urlset>
`);
