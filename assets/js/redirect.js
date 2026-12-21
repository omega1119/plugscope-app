(function () {
  /**
   * Non-English languages supported by the site: the folder names at the repo
   * root. Each one needs a matching data-redirect-<lang> attribute on the root
   * index.html and privacy.html redirect scripts (pt-br becomes data-redirect-pt-br).
   */
  var SUPPORTED_LANGS = ['de', 'es', 'fr', 'pl', 'ja', 'ko', 'pt-br', 'pt-pt', 'zh-hans', 'zh-hant', 'ar', 'bn', 'da', 'el', 'fi', 'hi', 'id', 'it', 'no', 'pa', 'sv'];

  /**
   * Country-code to language mapping for the geo fallback. A country that is not
   * listed gets English. Punjabi (pa) has no entry: the app's Punjabi is Gurmukhi
   * (India), and India maps to Hindi, so no country picks it. Browser language
   * still reaches it.
   */
  var COUNTRY_TO_LANG = {
    DE: 'de', AT: 'de', CH: 'de', LI: 'de',
    ES: 'es', MX: 'es', AR: 'es', CO: 'es', CL: 'es', PE: 'es', VE: 'es', EC: 'es', GT: 'es',
    CU: 'es', BO: 'es', DO: 'es', HN: 'es', PY: 'es', SV: 'es', NI: 'es', CR: 'es', PA: 'es',
    UY: 'es', GQ: 'es',
    FR: 'fr',
    PL: 'pl',
    JP: 'ja',
    KR: 'ko',
    BR: 'pt-br',
    PT: 'pt-pt', AO: 'pt-pt', MZ: 'pt-pt',
    CN: 'zh-hans', SG: 'zh-hans',
    TW: 'zh-hant', HK: 'zh-hant', MO: 'zh-hant',
    SA: 'ar', AE: 'ar', EG: 'ar', IQ: 'ar', JO: 'ar', KW: 'ar', QA: 'ar', BH: 'ar', OM: 'ar',
    LB: 'ar', MA: 'ar', DZ: 'ar', TN: 'ar',
    BD: 'bn',
    DK: 'da',
    GR: 'el', CY: 'el',
    FI: 'fi',
    IN: 'hi',
    ID: 'id',
    IT: 'it', SM: 'it', VA: 'it',
    NO: 'no',
    SE: 'sv'
  };

  function normalizeLocale(locale) {
    return String(locale || '').trim().toLowerCase();
  }

  /** Maps browser locale codes to our supported language codes where they differ. */
  var LOCALE_ALIASES = {
    'zh': 'zh-hans', 'zh-cn': 'zh-hans', 'zh-sg': 'zh-hans', 'zh-hans': 'zh-hans',
    'zh-tw': 'zh-hant', 'zh-hk': 'zh-hant', 'zh-mo': 'zh-hant', 'zh-hant': 'zh-hant',
    'pt': 'pt-pt', 'pt-pt': 'pt-pt', 'pt-br': 'pt-br',
    'nb': 'no', 'nn': 'no'
  };

  function getPreferredLanguage() {
    var list = [];
    try {
      if (Array.isArray(navigator.languages) && navigator.languages.length) {
        list = navigator.languages;
      } else if (navigator.language) {
        list = [navigator.language];
      }
    } catch (e) {
      list = [];
    }

    for (var i = 0; i < list.length; i++) {
      var loc = normalizeLocale(list[i]);
      if (LOCALE_ALIASES[loc]) return LOCALE_ALIASES[loc];
      for (var j = 0; j < SUPPORTED_LANGS.length; j++) {
        var lang = SUPPORTED_LANGS[j];
        if (loc === lang || loc.indexOf(lang + '-') === 0) return lang;
      }
      var base = loc.split('-')[0];
      if (LOCALE_ALIASES[base]) return LOCALE_ALIASES[base];
    }

    return 'en';
  }

  function redirectTo(target) {
    var suffix = (location.search || '') + (location.hash || '');
    window.location.replace(String(target) + suffix);
  }

  function findConfigScript() {
    var s = document.currentScript;
    if (s && s.dataset && s.dataset.redirectEn) return s;
    return document.querySelector('script[data-redirect-en]');
  }

  function getTargetsFromScript(scriptEl) {
    var ds = scriptEl && scriptEl.dataset ? scriptEl.dataset : {};
    var targets = {
      en: ds.redirectEn || 'en/',
      countryTimeoutMs: Number(ds.countryTimeoutMs || 2500)
    };
    // data-redirect-pt-br becomes dataset.redirectPtBr
    for (var i = 0; i < SUPPORTED_LANGS.length; i++) {
      var lang = SUPPORTED_LANGS[i];
      var key = 'redirect' + lang.replace(/(^|-)([a-z])/g, function(_, __, c) { return c.toUpperCase(); });
      if (ds[key]) targets[lang] = ds[key];
    }
    return targets;
  }

  // The visitor's browser languages are the first signal. Only when they do not
  // name a non-English version does the script ask ipapi.co for the visitor's
  // country (a GET that sends the visitor's IP address to a third party, nothing
  // else of ours, and keeps nothing). The privacy policy describes this lookup
  // in sections 2, 3, 5, 6 and 7 of every language, so change the two together.
  // Any failure is logged with console.warn and the visitor goes to English.
  function main() {
    var scriptEl = findConfigScript();
    var targets = getTargetsFromScript(scriptEl);

    if (!targets.en) return;

    var preferred = getPreferredLanguage();

    if (preferred !== 'en' && targets[preferred]) {
      redirectTo(targets[preferred]);
      return;
    }

    var didRedirect = false;
    function finish(target) {
      if (didRedirect) return;
      didRedirect = true;
      window.clearTimeout(timeoutId);
      redirectTo(target);
    }

    var timeoutId = window.setTimeout(function () {
      console.warn('ipapi.co country lookup timed out after ' + targets.countryTimeoutMs + ' ms, using English');
      finish(targets.en);
    }, targets.countryTimeoutMs);

    fetch('https://ipapi.co/country/', { cache: 'no-store' })
      .then(function (r) {
        if (!r.ok) {
          console.warn('ipapi.co country lookup failed with HTTP ' + r.status + ', using English');
          return '';
        }
        return r.text();
      })
      .then(function (text) {
        var cc = String(text || '').trim().toUpperCase();
        // ipapi.co can answer with an error string when it rate-limits.
        if (cc && !/^[A-Z]{2}$/.test(cc)) {
          console.warn('ipapi.co country lookup returned "' + cc.slice(0, 80) + '" instead of a country code, using English');
          cc = '';
        }
        var lang = COUNTRY_TO_LANG[cc];
        finish(lang && targets[lang] ? targets[lang] : targets.en);
      })
      .catch(function (err) {
        console.warn('ipapi.co country lookup failed (' + err + '), using English');
        finish(targets.en);
      });
  }

  main();
})();
