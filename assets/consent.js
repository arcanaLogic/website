(() => {
  'use strict';

  const banner = document.querySelector('#cookie-banner');
  const dialog = document.querySelector('#cookie-dialog');
  const footer = document.querySelector('[data-cookie-preferences]');
  const checkbox = document.querySelector('#cookie-analytics');
  const storageKey = 'arcanalogic.consent';
  const version = 1;
  const maxAge = 15552000000; // 180 days without renewal on page views.
  const measurement = 'G-ZMNFM5M1T5';
  const disableKey = 'ga-disable-' + measurement;
  const production = location.origin === 'https://arcanalogic.app';
  const loopback = ['localhost', '127.0.0.1'].includes(location.hostname);
  const localPreview = loopback && banner.dataset.analyticsPreview === 'true';
  const previewKey = 'arcanalogic.gtm-preview';
  const enabled = banner.dataset.analyticsEnabled === 'true' && production;
  const denied = {
    analytics_storage: 'denied', ad_storage: 'denied',
    ad_user_data: 'denied', ad_personalization: 'denied',
  };
  const layer = window.dataLayer = window.dataLayer || [];
  const command = function () { layer.push(arguments); };
  const language = document.documentElement.lang;
  let active = false;
  let tagRequested = false;
  let previousFocus;
  let expiryTimer;
  let choice = readChoice();

  window[disableKey] = true;
  command('consent', 'default', denied);
  footer.hidden = false;
  banner.hidden = Boolean(choice);

  function readChoice() {
    try {
      const value = JSON.parse(localStorage.getItem(storageKey));
      const age = Date.now() - value?.date;
      if (value?.version === version && Number.isFinite(age) && age >= 0 && age < maxAge
          && typeof value.analytics === 'boolean' && Array.isArray(value.categories)
          && value.categories.join(',') === (value.analytics ? 'necessary,analytics' : 'necessary')) {
        return value;
      }
    } catch {
      // Storage can be blocked or the saved value can be malformed.
    }
    return null;
  }

  function expireCookies() {
    if (!production && !localPreview) return;
    const domains = ['', location.hostname];
    for (const entry of document.cookie.split(';')) {
      const name = entry.trim().split('=')[0];
      if (name !== '_ga' && name !== '_ga_' + measurement.slice(2)) continue;
      for (const domain of new Set(domains)) {
        document.cookie = name + '=; Max-Age=0; Path=/' + (domain ? '; Domain=' + domain : '');
      }
    }
  }

  function stop() {
    active = false;
    window[disableKey] = true;
    clearTimeout(expiryTimer);
    expireCookies();
    if (tagRequested) {
      command('consent', 'update', denied);
      location.reload();
    }
  }

  function scheduleExpiry() {
    clearTimeout(expiryTimer);
    const remaining = choice.date + maxAge - Date.now();
    expiryTimer = setTimeout(() => {
      if (Date.now() - choice.date >= maxAge) {
        choice = null;
        banner.hidden = false;
        stop();
      } else {
        scheduleExpiry();
      }
    }, Math.min(2147483647, Math.max(0, remaining)));
  }

  function debugSession() {
    if (!localPreview) return false;
    const tagged = new URL(location.href).searchParams.has('gtm_debug');
    try {
      if (tagged) sessionStorage.setItem(previewKey, 'true');
      return sessionStorage.getItem(previewKey) === 'true';
    } catch {
      return tagged;
    }
  }

  function start() {
    if (tagRequested || !choice?.analytics) return;
    const debug = debugSession();
    if (!enabled && !debug) return;
    active = true;
    tagRequested = true;
    window[disableKey] = false;
    command('consent', 'update', { ...denied, analytics_storage: 'granted' });
    // Avoid sending arbitrary query strings and paths from referring websites.
    let referrer = '';
    try { referrer = new URL(document.referrer).origin; } catch { /* Direct visit. */ }
    command('set', {
      page_location: location.origin + location.pathname,
      page_referrer: referrer,
      site_language: language,
      cookie_expires: maxAge / 1000,
      cookie_update: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      send_page_view: true,
      ...(debug ? { debug_mode: true, traffic_type: 'arc_local_debug' } : {}),
    });
    layer.push({ site_language: language });
    layer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    const script = document.createElement('script');
    script.src = 'https://www.googletagmanager.com/gtm.js?id=GTM-P6BNTDW6';
    script.async = true;
    script.referrerPolicy = 'no-referrer';
    document.head.append(script);
    observer?.observePlans();
  }

  function choose(analytics) {
    choice = {
      version, date: Date.now(), analytics,
      categories: analytics ? ['necessary', 'analytics'] : ['necessary'],
    };
    try {
      localStorage.setItem(storageKey, JSON.stringify(choice));
    } catch {
      try { localStorage.removeItem(storageKey); } catch { /* Use the choice in this page only. */ }
    }
    banner.hidden = true;
    if (dialog.open) dialog.close();
    if (analytics) {
      scheduleExpiry();
      start();
    } else {
      stop();
    }
  }

  function showPreferences() {
    previousFocus = document.activeElement;
    checkbox.checked = Boolean(choice?.analytics);
    dialog.showModal();
  }

  function emit(event, params) {
    if (!active || !choice?.analytics) return;
    if (Date.now() - choice.date >= maxAge) {
      choice = null;
      banner.hidden = false;
      stop();
      return;
    }
    layer.push({ event, site_language: language, ...params });
  }

  document.addEventListener('click', (event) => {
    const action = event.target.closest('[data-cookie-action]');
    if (action) {
      switch (action.dataset.cookieAction) {
        case 'accept': choose(true); break;
        case 'reject': choose(false); break;
        case 'save': choose(checkbox.checked); break;
        case 'configure': showPreferences(); break;
        case 'close': dialog.close(); break;
      }
      return;
    }
    const link = event.target.closest('a');
    if (!link || event.defaultPrevented) return;
    if (link.dataset.download) {
      emit('google_play_click', { cta_location: link.dataset.download, target_platform: 'android' });
    } else if (link.dataset.galleryItem) {
      emit('gallery_interaction', { gallery_item: link.dataset.galleryItem });
    } else if (link.dataset.siteLanguage && link.dataset.siteLanguage !== language) {
      emit('language_change', { site_language: link.dataset.siteLanguage, previous_language: language });
    }
  });

  dialog.addEventListener('close', () => {
    (previousFocus?.closest('[hidden]') ? footer : previousFocus)?.focus();
  });
  document.addEventListener('toggle', (event) => {
    if (event.target.open && event.target.dataset.faq) {
      emit('faq_open', { faq_id: event.target.dataset.faq });
    }
  }, true);

  const observer = 'IntersectionObserver' in window ? (() => {
    const seen = new Set();
    const intersection = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const name = entry.target.dataset.plan;
        if (active && entry.intersectionRatio >= 0.5 && !seen.has(name)) {
          seen.add(name);
          intersection.unobserve(entry.target);
          emit('plan_view', { plan_name: name });
        }
      }
    }, { threshold: 0.5 });
    return { observePlans: () => document.querySelectorAll('[data-plan]').forEach((plan) => intersection.observe(plan)) };
  })() : null;

  addEventListener('storage', (event) => {
    if (event.key !== storageKey && event.key !== null) return;
    choice = readChoice();
    banner.hidden = Boolean(choice);
    if (choice?.analytics) {
      scheduleExpiry();
      start();
    } else {
      stop();
    }
  });

  addEventListener('pageshow', (event) => {
    if (!event.persisted) return;
    choice = readChoice();
    banner.hidden = Boolean(choice);
    if (choice?.analytics) {
      scheduleExpiry();
      start();
    } else {
      stop();
    }
  });

  if (choice?.analytics) {
    scheduleExpiry();
    start();
  } else {
    stop();
  }

  // Local preview serves the generated legal artefact alongside Website.
  if (loopback) {
    for (const link of document.querySelectorAll('[data-cookie-policy]')) {
      link.href = '/legal/' + language + '/cookies/';
    }
  }
})();
