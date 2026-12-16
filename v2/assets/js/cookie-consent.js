(function () {
  'use strict';

  var STORAGE_KEY = 'cookie-consent-v1';
  var banner = document.querySelector('[data-cookie-banner]');
  var panel = document.querySelector('[data-cookie-settings-panel]');
  var toggle = panel ? panel.querySelector('[data-cookie-analytics-toggle]') : null;
  var lastFocus = null;

  function readConsent() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      var value = JSON.parse(raw);
      if (!value || typeof value.analytics !== 'boolean') return null;
      return value;
    } catch (error) {
      return null;
    }
  }

  function writeConsent(analytics) {
    var consent = {
      necessary: true,
      analytics: !!analytics,
      updatedAt: new Date().toISOString()
    };
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(consent));
    } catch (error) {
      /* Если localStorage недоступен, выбор действует до перезагрузки страницы. */
    }
    return consent;
  }

  function clearAnalyticsCookies() {
    var names = ['_ym_uid', '_ym_d', '_ym_isad', '_ym_vishe', '_ym_host'];
    var host = window.location.hostname;
    var parts = host.split('.');
    var domains = ['', host];
    var i;
    for (i = 0; i < parts.length - 1; i += 1) {
      domains.push('.' + parts.slice(i).join('.'));
    }
    names.forEach(function (name) {
      domains.forEach(function (domain) {
        document.cookie =
          name + '=; Max-Age=0; path=/' + (domain ? '; domain=' + domain : '') + '; SameSite=Lax';
      });
    });
  }

  function loadMetrika() {
    if (window.__cookieYmLoaded || window.__ymDisabled) return;
    var counterId = window.YM_COUNTER_ID || window.yandexMetrikaCounterId;
    if (!counterId) return;
    window.__cookieYmLoaded = true;
    (function (m, e, t, r, i, k, a) {
      m[i] = m[i] || function () { (m[i].a = m[i].a || []).push(arguments); };
      m[i].l = 1 * new Date();
      k = e.createElement(t);
      a = e.getElementsByTagName(t)[0];
      k.async = 1;
      k.src = r;
      a.parentNode.insertBefore(k, a);
    })(window, document, 'script', 'https://mc.yandex.ru/metrika/tag.js', 'ym');
    window.ym(counterId, 'init', {
      clickmap: true,
      trackLinks: true,
      accurateTrackBounce: true,
      webvisor: true
    });
  }

  function applyConsent(consent) {
    window.__cookieConsent = consent;
    if (consent && consent.analytics) {
      loadMetrika();
    } else if (window.__cookieYmLoaded) {
      window.__ymDisabled = true;
      clearAnalyticsCookies();
    }
    document.dispatchEvent(new CustomEvent('cookie-consent-change', { detail: consent }));
  }

  function sendGoal(goalName) {
    if (!window.__cookieConsent || !window.__cookieConsent.analytics) return;
    if (typeof window.ym !== 'function' || !window.YM_COUNTER_ID) return;
    window.ym(window.YM_COUNTER_ID, 'reachGoal', goalName);
  }

  function trackOutboundClick(event) {
    var target = event.target;
    if (!target || !target.closest) return;
    var link = target.closest('a[href]');
    if (!link) return;
    var href = link.getAttribute('href') || '';
    if (/dikidi\.net/i.test(href)) {
      sendGoal('dikidi_click');
    } else if (/(?:\/\/|\.)(?:max\.ru|t\.me)(?:\/|$)/i.test(href)) {
      sendGoal('messenger_click');
    }
  }

  function showBanner() {
    if (!banner) return;
    banner.hidden = false;
    document.body.classList.add('cookie-banner-open');
  }

  function hideBanner() {
    if (!banner) return;
    banner.hidden = true;
    document.body.classList.remove('cookie-banner-open');
  }

  function openSettings() {
    if (!panel) return;
    lastFocus = document.activeElement;
    var consent = readConsent();
    if (toggle) toggle.checked = !!(consent && consent.analytics);
    panel.hidden = false;
    var closeButton = panel.querySelector('[data-cookie-close-settings]');
    if (closeButton) closeButton.focus();
  }

  function closeSettings() {
    if (!panel || panel.hidden) return;
    panel.hidden = true;
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
  }

  function saveChoice(analytics) {
    var consent = writeConsent(analytics);
    hideBanner();
    applyConsent(consent);
  }

  function handleClick(event) {
    var target = event.target;
    if (!target || !target.closest) return;

    var actionButton = target.closest('[data-cookie-action]');
    if (actionButton) {
      var action = actionButton.getAttribute('data-cookie-action');
      if (action === 'accept-all') {
        saveChoice(true);
        closeSettings();
      } else if (action === 'necessary') {
        saveChoice(false);
        closeSettings();
      } else if (action === 'settings') {
        openSettings();
      } else if (action === 'save') {
        saveChoice(toggle ? toggle.checked : false);
        closeSettings();
      }
      return;
    }

    if (target.closest('[data-cookie-settings]')) {
      event.preventDefault();
      openSettings();
      return;
    }

    if (target.closest('[data-cookie-close-settings]')) {
      closeSettings();
    }
  }

  function init() {
    var consent = readConsent();
    if (consent) {
      hideBanner();
      applyConsent(consent);
    } else {
      showBanner();
    }

    document.addEventListener('click', trackOutboundClick);
    document.addEventListener('click', handleClick);
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') closeSettings();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
