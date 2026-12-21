(function(){
  const root = document.documentElement;
  const themeBtn = document.querySelector('.theme-toggle');
  const nav = document.querySelector('.nav');
  const navToggle = document.querySelector('.nav-toggle');
  const yearEl = document.getElementById('year');

  // ── Language Helper ─────────────────────────────────────
  // Returns the full lowercase lang code from <html lang>, e.g. 'pt-br', 'zh-hans'.
  // Use resolveLang() for dict lookups that have full-code keys; it falls back to
  // the base code and then to 'en'.
  function getPageLang() {
    return (root.getAttribute('lang') || 'en').toLowerCase();
  }
  function resolveLang(dict) {
    var full = getPageLang();
    if (dict[full]) return full;
    var base = full.split('-')[0];
    return dict[base] ? base : 'en';
  }

  // ── Language Dropdown Injector ──────────────────────────────
  // Usage: <div class="language-selector"
  //             data-languages='{"en":"./","de":"../de/"}'
  //             data-active-lang="en"></div>
  // Each value is the same page in that language, as a path relative to the
  // current page (index pages use "../de/", the privacy page "../de/privacy.html").
  const LANG_NAMES = {
    en:'English', de:'Deutsch', es:'Español', fr:'Français',
    pl:'Polski', ja:'日本語', ko:'한국어', pt:'Português',
    'pt-br':'Português (Brasil)', 'pt-pt':'Português (Portugal)',
    'zh-hans':'简体中文', 'zh-hant':'繁體中文',
    it:'Italiano', sv:'Svenska', da:'Dansk', fi:'Suomi', no:'Norsk',
    ar:'العربية', bn:'বাংলা', el:'Ελληνικά', hi:'हिन्दी',
    id:'Bahasa Indonesia', pa:'ਪੰਜਾਬੀ'
  };
  // Labels for the language button and the screenshot lightbox close button.
  const UI_STRINGS = {
    en: { changeLanguage: 'Change language', close: 'Close' },
    de: { changeLanguage: 'Sprache ändern', close: 'Schließen' },
    es: { changeLanguage: 'Cambiar idioma', close: 'Cerrar' },
    fr: { changeLanguage: 'Changer de langue', close: 'Fermer' },
    pl: { changeLanguage: 'Zmień język', close: 'Zamknij' },
    ja: { changeLanguage: '言語を変更', close: '閉じる' },
    ko: { changeLanguage: '언어 변경', close: '닫기' },
    'pt-br': { changeLanguage: 'Alterar idioma', close: 'Fechar' },
    'pt-pt': { changeLanguage: 'Alterar idioma', close: 'Fechar' },
    'zh-hans': { changeLanguage: '更改语言', close: '关闭' },
    'zh-hant': { changeLanguage: '變更語言', close: '關閉' },
    ar: { changeLanguage: 'تغيير اللغة', close: 'إغلاق' },
    bn: { changeLanguage: 'ভাষা বদলান', close: 'বন্ধ করুন' },
    da: { changeLanguage: 'Skift sprog', close: 'Luk' },
    el: { changeLanguage: 'Αλλαγή γλώσσας', close: 'Κλείσιμο' },
    fi: { changeLanguage: 'Vaihda kieli', close: 'Sulje' },
    hi: { changeLanguage: 'भाषा बदलें', close: 'बंद करें' },
    id: { changeLanguage: 'Ganti bahasa', close: 'Tutup' },
    it: { changeLanguage: 'Cambia lingua', close: 'Chiudi' },
    no: { changeLanguage: 'Bytt språk', close: 'Lukk' },
    pa: { changeLanguage: 'ਭਾਸ਼ਾ ਬਦਲੋ', close: 'ਬੰਦ ਕਰੋ' },
    sv: { changeLanguage: 'Byt språk', close: 'Stäng' }
  };
  const GLOBE_SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 32 32"><path fill="currentColor" fill-rule="evenodd" d="M2 16c0 7.72 6.28 14 14 14s14-6.28 14-14S23.72 2 16 2S2 8.28 2 16m2.041-1c.15-1.81.703-3.506 1.568-5h3.55a16 16 0 0 0-1.128 5zm5.994 0a14 14 0 0 1 1.31-5H15v5zM15 17h-4.965a14 14 0 0 0 1.31 5H15zm0 7h-2.494A14 14 0 0 0 15 26.73zm4.005 3.62A12 12 0 0 0 24.94 24h-3.074a16 16 0 0 1-2.86 3.62M22.84 22h3.55v.002A11.9 11.9 0 0 0 27.959 17h-3.99a16 16 0 0 1-1.13 5m-.875-5a14 14 0 0 1-1.31 5H17v-5zm2.004-2h3.99a11.9 11.9 0 0 0-1.569-5.002V10h-3.55a16 16 0 0 1 1.13 5m-3.315-5a14 14 0 0 1 1.31 5H17v-5zm1.212-2h3.073a12 12 0 0 0-5.926-3.618A16 16 0 0 1 21.865 8M17 5.27V8h2.494A14 14 0 0 0 17 5.27m-2 0A14 14 0 0 0 12.506 8H15zM17 24v2.73A14 14 0 0 0 19.494 24zM5.609 22h3.554a16 16 0 0 1-1.132-5H4.04c.15 1.81.703 3.506 1.568 5M13 27.621A16 16 0 0 1 10.14 24H7.06a12 12 0 0 0 5.941 3.621M10.134 8a16 16 0 0 1 2.853-3.617A12 12 0 0 0 7.061 8z" clip-rule="evenodd"/></svg>';

  function initLanguageDropdowns() {
    document.querySelectorAll('.language-selector[data-languages]').forEach((el) => {
      let langs;
      try { langs = JSON.parse(el.getAttribute('data-languages')); } catch { return; }
      const activeLang = (el.getAttribute('data-active-lang') || '').toLowerCase();
      const keys = Object.keys(langs);
      if (!keys.length) return;
      // Hide the selector entirely when only one language is available.
      if (keys.length < 2) { el.style.display = 'none'; return; }

      const ui = UI_STRINGS[resolveLang(UI_STRINGS)] || UI_STRINGS.en;
      const btn = document.createElement('button');
      btn.className = 'language-btn';
      btn.setAttribute('aria-label', ui.changeLanguage);
      btn.setAttribute('title', ui.changeLanguage);
      btn.innerHTML = GLOBE_SVG;

      const dropdown = document.createElement('div');
      dropdown.className = 'language-dropdown';
      keys.forEach((code) => {
        const a = document.createElement('a');
        a.className = 'language-option';
        a.setAttribute('href', langs[code]);
        a.setAttribute('lang', code);
        a.textContent = LANG_NAMES[code] || code;
        if (code === activeLang) {
          a.classList.add('active');
          a.setAttribute('aria-current', 'true');
        }
        dropdown.appendChild(a);
      });

      el.innerHTML = '';
      el.appendChild(btn);
      el.appendChild(dropdown);
    });
  }
  initLanguageDropdowns();

  // ── Footer Injector ─────────────────────────────────────
  // Usage: <footer class="site-footer" data-footer-type="full"></footer>
  //    or: <footer class="site-footer" data-footer-type="simple"></footer>
  // "full" = copyright + Privacy link (index pages)
  // "simple" = copyright only (privacy page)
  const FOOTER_STRINGS = {
    en: { privacy: 'Privacy' },
    de: { privacy: 'Datenschutz' },
    es: { privacy: 'Privacidad' },
    fr: { privacy: 'Confidentialité' },
    pl: { privacy: 'Prywatność' },
    ja: { privacy: 'プライバシーポリシー' },
    ko: { privacy: '개인정보 처리방침' },
    'pt-br': { privacy: 'Privacidade' },
    'pt-pt': { privacy: 'Privacidade' },
    'zh-hans': { privacy: '隐私政策' },
    'zh-hant': { privacy: '隱私權政策' },
    ar: { privacy: 'الخصوصية' },
    bn: { privacy: 'গোপনীয়তা' },
    da: { privacy: 'Privatliv' },
    el: { privacy: 'Απόρρητο' },
    fi: { privacy: 'Tietosuoja' },
    hi: { privacy: 'गोपनीयता' },
    id: { privacy: 'Privasi' },
    it: { privacy: 'Privacy' },
    no: { privacy: 'Personvern' },
    pa: { privacy: 'ਪਰਦੇਦਾਰੀ' },
    sv: { privacy: 'Integritet' }
  };

  function initFooter() {
    const footer = document.querySelector('footer.site-footer[data-footer-type]');
    if (!footer) return;

    const type = footer.getAttribute('data-footer-type') || 'simple';
    const lang = resolveLang(FOOTER_STRINGS);
    const s = FOOTER_STRINGS[lang] || FOOTER_STRINGS.en;

    const privacyHref = './privacy.html';

    let html = '<div class="container footer-inner">' +
      '<small>\u00a9 <span id="year"></span> Greenwood IT Consultancy Ltd</small>';

    if (type === 'full') {
      html += '<ul class="footer-links">' +
        '<li><a href="' + privacyHref + '">' + s.privacy + '</a></li>' +
        '</ul>';
    }

    html += '</div>';
    footer.innerHTML = html;

    const y = footer.querySelector('#year');
    if (y) y.textContent = String(new Date().getFullYear());
  }
  initFooter();

  // ── Hreflang Injector ───────────────────────────────────
  // Generates one <link rel="alternate" hreflang="..."> tag per supported language
  // by detecting the current page's language prefix and page path, then
  // substituting each supported language prefix. x-default points to English.
  // The page part is normalised to the canonical form (no ".html"), so it
  // matches the canonical URL, the sitemap and the App Store Connect URLs
  // (/de/ and /de/privacy).
  const HREFLANG_LANGS = ['en', 'de', 'es', 'fr', 'pl', 'ja', 'ko', 'pt-br', 'pt-pt', 'zh-hans', 'zh-hant', 'ar', 'bn', 'da', 'el', 'fi', 'hi', 'id', 'it', 'no', 'pa', 'sv'];
  const HREFLANG_ORIGIN = 'https://plugscope.app';

  function initHreflang() {
    const path = window.location.pathname;
    const match = path.match(/^\/([a-z]{2}(?:-[a-z]+)?)(\/.*)?$/);
    if (!match) return;

    // "/" for the landing page, "/privacy" for the privacy policy
    const pagePart = (match[2] || '/').replace(/index\.html$/, '').replace(/\.html$/, '') || '/';

    const head = document.head;
    HREFLANG_LANGS.forEach(function(lang) {
      const link = document.createElement('link');
      link.rel = 'alternate';
      link.hreflang = lang;
      link.href = HREFLANG_ORIGIN + '/' + lang + pagePart;
      head.appendChild(link);
    });

    const xd = document.createElement('link');
    xd.rel = 'alternate';
    xd.hreflang = 'x-default';
    xd.href = HREFLANG_ORIGIN + '/en' + pagePart;
    head.appendChild(xd);
  }
  initHreflang();

  // ── Skip-Link Injector ──────────────────────────────────
  const SKIP_STRINGS = {
    en: 'Skip to content',
    de: 'Zum Inhalt springen',
    es: 'Ir al contenido',
    fr: 'Aller au contenu',
    pl: 'Przejdź do treści',
    ja: '本文へスキップ',
    ko: '본문으로 건너뛰기',
    'pt-br': 'Pular para o conteúdo',
    'pt-pt': 'Saltar para o conteúdo',
    'zh-hans': '跳至正文',
    'zh-hant': '跳至正文',
    ar: 'انتقل إلى المحتوى',
    bn: 'মূল বিষয়বস্তুতে যান',
    da: 'Gå til indhold',
    el: 'Μετάβαση στο περιεχόμενο',
    fi: 'Siirry sisältöön',
    hi: 'सामग्री पर जाएँ',
    id: 'Langsung ke konten',
    it: 'Vai al contenuto',
    no: 'Hopp til innhold',
    pa: 'ਸਮੱਗਰੀ ਵੱਲ ਜਾਓ',
    sv: 'Hoppa till innehåll'
  };

  function initSkipLink() {
    const lang = resolveLang(SKIP_STRINGS);
    const text = SKIP_STRINGS[lang] || SKIP_STRINGS.en;
    const a = document.createElement('a');
    a.className = 'skip-link';
    a.href = '#main';
    a.textContent = text;
    document.body.insertBefore(a, document.body.firstChild);
  }
  initSkipLink();

  // ── Nav Items Injector ──────────────────────────────────
  // Populates <ul id="primary-menu" class="nav-list"></ul> based on page type.
  const NAV_STRINGS = {
    en: { features: 'Features', screenshots: 'Screenshots', support: 'Support', home: 'Home' },
    de: { features: 'Funktionen', screenshots: 'Screenshots', support: 'Support', home: 'Startseite' },
    es: { features: 'Funciones', screenshots: 'Capturas de pantalla', support: 'Soporte', home: 'Inicio' },
    fr: { features: 'Fonctionnalités', screenshots: 'Captures d\'écran', support: 'Assistance', home: 'Accueil' },
    pl: { features: 'Funkcje', screenshots: 'Zrzuty ekranu', support: 'Pomoc', home: 'Strona główna' },
    ja: { features: '機能', screenshots: 'スクリーンショット', support: 'サポート', home: 'ホーム' },
    ko: { features: '기능', screenshots: '스크린샷', support: '지원', home: '홈' },
    'pt-br': { features: 'Recursos', screenshots: 'Capturas de tela', support: 'Suporte', home: 'Início' },
    'pt-pt': { features: 'Funcionalidades', screenshots: 'Capturas de ecrã', support: 'Suporte', home: 'Início' },
    'zh-hans': { features: '功能', screenshots: '屏幕截图', support: '支持', home: '首页' },
    'zh-hant': { features: '功能', screenshots: '螢幕截圖', support: '支援', home: '首頁' },
    ar: { features: 'الميزات', screenshots: 'لقطات الشاشة', support: 'الدعم', home: 'الرئيسية' },
    bn: { features: 'ফিচার', screenshots: 'স্ক্রিনশট', support: 'সহায়তা', home: 'হোম' },
    da: { features: 'Funktioner', screenshots: 'Skærmbilleder', support: 'Support', home: 'Hjem' },
    el: { features: 'Λειτουργίες', screenshots: 'Στιγμιότυπα οθόνης', support: 'Υποστήριξη', home: 'Αρχική' },
    fi: { features: 'Ominaisuudet', screenshots: 'Näyttökuvat', support: 'Tuki', home: 'Etusivu' },
    hi: { features: 'फ़ीचर', screenshots: 'स्क्रीनशॉट', support: 'सहायता', home: 'होम' },
    id: { features: 'Fitur', screenshots: 'Tangkapan layar', support: 'Dukungan', home: 'Beranda' },
    it: { features: 'Funzionalità', screenshots: 'Schermate', support: 'Assistenza', home: 'Home' },
    no: { features: 'Funksjoner', screenshots: 'Skjermbilder', support: 'Støtte', home: 'Hjem' },
    pa: { features: 'ਫੀਚਰ', screenshots: 'ਸਕ੍ਰੀਨਸ਼ਾਟ', support: 'ਸਹਾਇਤਾ', home: 'ਮੁੱਖ ਪੰਨਾ' },
    sv: { features: 'Funktioner', screenshots: 'Skärmbilder', support: 'Support', home: 'Hem' }
  };

  function initNavItems() {
    const ul = document.querySelector('ul#primary-menu.nav-list');
    if (!ul) return;

    const lang = resolveLang(NAV_STRINGS);
    const s = NAV_STRINGS[lang] || NAV_STRINGS.en;

    const path = window.location.pathname;
    const isIndex = /\/[a-z]{2}(?:-[a-z]+)?\/$/.test(path) || /\/[a-z]{2}(?:-[a-z]+)?\/index\.html$/.test(path);

    const items = [];
    if (isIndex) {
      items.push({ label: s.features, href: '#features' });
      items.push({ label: s.screenshots, href: '#screenshots' });
      items.push({ label: s.support, href: '#support' });
    } else {
      items.push({ label: s.home, href: './' });
      items.push({ label: s.features, href: './#features' });
      items.push({ label: s.support, href: './#support' });
    }

    ul.innerHTML = '';
    items.forEach(function(item) {
      var li = document.createElement('li');
      var a = document.createElement('a');
      a.href = item.href;
      a.textContent = item.label;
      li.appendChild(a);
      ul.appendChild(li);
    });
  }
  initNavItems();

  // ── Store Badge Injector ────────────────────────────────
  // Usage: <span class="store-badge store-badge--disabled"
  //              data-store="mac"
  //              data-store-product="PlugScope"></span>
  // Products with a URL in STORE_URLS become clickable links;
  // all others render as disabled "Coming Soon" badges.
  const STORE_URLS = {
    'PlugScope': 'https://apps.apple.com/us/app/plugscope/id6790723352?mt=12'
  };
  // Mac App Store badge artwork lives under
  // assets/images/Download-on-the-Mac-App-Store/<folder>/. Apple publishes no
  // badge for bn, hi or pa, so those pages use the US/UK artwork with a
  // translated alt text.
  function macBadge(folder, code, stamp, alt, ariaPrefix) {
    var base = 'Download-on-the-Mac-App-Store/' + folder + '/Download_on_Mac_App_Store/';
    var file = 'Download_on_the_Mac_App_Store_Badge_' + code + '_RGB_';
    return {
      alt: alt,
      ariaPrefix: ariaPrefix,
      dark: base + 'Black_lockup/SVG/' + file + 'blk_' + stamp + '.svg',
      light: base + 'White_lockup/SVG/' + file + 'wht_' + stamp + '.svg'
    };
  }
  const STORE_BADGE_DATA = {
    en: {
      comingSoon: 'Coming soon',
      mac: macBadge('US', 'US-UK', '092917', 'Download on the Mac App Store', 'coming soon on the Mac App Store')
    },
    de: {
      comingSoon: 'Demnächst verfügbar',
      mac: macBadge('DE', 'DE', '092917', 'Laden im Mac App Store', 'bald im Mac App Store verfügbar')
    },
    es: {
      comingSoon: 'Próximamente',
      mac: macBadge('ES', 'ES', '100217', 'Descargar en el Mac App Store', 'próximamente en el Mac App Store')
    },
    fr: {
      comingSoon: 'Bientôt disponible',
      mac: macBadge('FR', 'FR', '100217', 'Télécharger sur le Mac App Store', 'bientôt disponible sur le Mac App Store')
    },
    pl: {
      comingSoon: 'Wkrótce',
      mac: macBadge('PL', 'PL', '100317', 'Pobierz z Mac App Store', 'wkrótce w Mac App Store')
    },
    ja: {
      comingSoon: '近日公開',
      mac: macBadge('JP', 'JP', '100317', 'Mac App Storeからダウンロード', '近日Mac App Storeに登場')
    },
    ko: {
      comingSoon: '출시 예정',
      mac: macBadge('KR', 'KR', '100317', 'Mac App Store에서 다운로드', '곧 Mac App Store에 출시')
    },
    'pt-br': {
      comingSoon: 'Em breve',
      mac: macBadge('PTBR', 'PTBR', '100317', 'Baixar na Mac App Store', 'em breve na Mac App Store')
    },
    'pt-pt': {
      comingSoon: 'Brevemente',
      mac: macBadge('PTPT', 'PTPT', '100317', 'Transferir na Mac App Store', 'brevemente na Mac App Store')
    },
    'zh-hans': {
      comingSoon: '即将推出',
      mac: macBadge('CN(SC)', 'CNSC', '092917', '在 Mac App Store 下载', '即将登陆 Mac App Store')
    },
    'zh-hant': {
      comingSoon: '即將推出',
      mac: macBadge('HKTW(TC)', 'CNTC', '100217', '在 Mac App Store 下載', '即將登陸 Mac App Store')
    },
    ar: {
      comingSoon: 'قريبًا',
      mac: macBadge('AR', 'AR', '102417', 'التنزيل من Mac App Store', 'قريبًا على Mac App Store')
    },
    bn: {
      comingSoon: 'শীঘ্রই আসছে',
      mac: macBadge('US', 'US-UK', '092917', 'Mac App Store থেকে ডাউনলোড করুন', 'শীঘ্রই Mac App Store-এ আসছে')
    },
    da: {
      comingSoon: 'Kommer snart',
      mac: macBadge('DK', 'DK', '100217', 'Hent i Mac App Store', 'kommer snart i Mac App Store')
    },
    el: {
      comingSoon: 'Σύντομα διαθέσιμο',
      mac: macBadge('GR', 'GR', '100217', 'Λήψη από το Mac App Store', 'σύντομα στο Mac App Store')
    },
    fi: {
      comingSoon: 'Tulossa pian',
      mac: macBadge('FI', 'FI', '100217', 'Lataa Mac App Storesta', 'tulossa pian Mac App Storeen')
    },
    hi: {
      comingSoon: 'जल्द आ रहा है',
      mac: macBadge('US', 'US-UK', '092917', 'Mac App Store से डाउनलोड करें', 'जल्द ही Mac App Store पर')
    },
    id: {
      comingSoon: 'Segera hadir',
      mac: macBadge('ID', 'ID', '100317', 'Unduh di Mac App Store', 'segera hadir di Mac App Store')
    },
    it: {
      comingSoon: 'Prossimamente',
      mac: macBadge('IT', 'IT', '100317', 'Scarica su Mac App Store', 'prossimamente su Mac App Store')
    },
    no: {
      comingSoon: 'Kommer snart',
      mac: macBadge('NO', 'NO', '100317', 'Last ned fra Mac App Store', 'kommer snart i Mac App Store')
    },
    pa: {
      comingSoon: 'ਜਲਦੀ ਆ ਰਿਹਾ ਹੈ',
      mac: macBadge('US', 'US-UK', '092917', 'Mac App Store ਤੋਂ ਡਾਊਨਲੋਡ ਕਰੋ', 'ਜਲਦੀ ਹੀ Mac App Store ਵਿੱਚ')
    },
    sv: {
      comingSoon: 'Kommer snart',
      mac: macBadge('SE', 'SE', '100317', 'Hämta i Mac App Store', 'kommer snart i Mac App Store')
    }
  };

  function initStoreBadges() {
    var lang = resolveLang(STORE_BADGE_DATA);
    var data = STORE_BADGE_DATA[lang] || STORE_BADGE_DATA.en;
    var assetsPrefix = '../assets/images/';

    document.querySelectorAll('.store-badge[data-store]').forEach(function(el) {
      var store = el.getAttribute('data-store'); // "mac"
      var product = el.getAttribute('data-store-product') || '';
      var info = data[store];
      if (!info) return;

      var storeUrl = STORE_URLS[product];

      var img = document.createElement('img');
      img.src = assetsPrefix + info.dark;
      img.setAttribute('data-theme-src-light', assetsPrefix + info.light);
      img.setAttribute('data-theme-src-dark', assetsPrefix + info.dark);
      img.alt = info.alt;
      img.width = 180;
      img.height = 53;

      if (storeUrl) {
        el.classList.remove('store-badge--disabled');
        el.setAttribute('aria-label', info.alt + ': ' + product);
        var a = document.createElement('a');
        a.href = storeUrl;
        a.appendChild(img);
        el.appendChild(a);
      } else {
        el.setAttribute('aria-label', product + ' ' + info.ariaPrefix);
        el.appendChild(img);
        var label = document.createElement('span');
        label.className = 'coming-soon-label';
        label.textContent = data.comingSoon;
        el.appendChild(label);
      }
    });
  }
  initStoreBadges();

  // ── Software Application JSON-LD Injector ────────────────
  // Injects the SoftwareApplication schema block into <head> on the
  // index page.
  function initAppJsonLd() {
    var path = window.location.pathname;
    var isIndex = /\/[a-z]{2}(?:-[a-z]+)?\/$/.test(path) || /\/[a-z]{2}(?:-[a-z]+)?\/index\.html$/.test(path);
    if (!isIndex) return;

    // The description and URL follow the page: English uses the text below, other
    // languages use their own og:description, and the URL is the page's canonical one.
    var canonical = document.querySelector('link[rel="canonical"]');
    var ogDescription = document.querySelector('meta[property="og:description"]');
    var englishDescription = 'A menu-bar utility that maps your Mac\'s USB and Thunderbolt topology (buses, hubs, devices, link speeds, power budgets, live disk throughput and attached storage).';
    var description = (getPageLang() !== 'en' && ogDescription && ogDescription.content) ? ogDescription.content : englishDescription;

    var schema = {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      'name': 'PlugScope',
      'operatingSystem': 'macOS',
      'applicationCategory': 'UtilitiesApplication',
      'inLanguage': getPageLang(),
      'description': description,
      'url': canonical ? canonical.href : 'https://plugscope.app/en/',
      'author': {
        '@type': 'Organization',
        'name': 'Greenwood IT Consultancy Ltd'
      },
      'offers': {
        '@type': 'Offer',
        'price': '4.99',
        'priceCurrency': 'GBP'
      },
      'featureList': [
        'USB topology (host controllers, hubs, devices)',
        'Colour-coded power budget meter',
        'Over-budget and underpowered device alerts',
        'Degraded-link detection',
        'Live disk read/write throughput with history graph',
        'Thunderbolt / USB4 bus, mode and link-speed detail',
        'Dashboard summary with per-type breakdown',
        'Human-readable storage and SMART status',
        'Menu-bar native popover'
      ]
    };

    var script = document.createElement('script');
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify(schema);
    document.head.appendChild(script);
  }
  initAppJsonLd();

  // Theme-aware <picture> swapping
  function updateThemeImages(theme) {
    document.querySelectorAll('img[data-theme-src-light][data-theme-src-dark]').forEach((img) => {
      const lightSrc = img.getAttribute('data-theme-src-light') || '';
      const darkSrc = img.getAttribute('data-theme-src-dark') || '';
      const targetSrc = theme === 'light' ? lightSrc : darkSrc;
      if (!targetSrc) return;
      if (img.getAttribute('src') !== targetSrc) img.setAttribute('src', targetSrc);
    });

    document.querySelectorAll('picture').forEach((picture) => {
      const darkSource = picture.querySelector('source[data-theme="dark"]');
      const img = picture.querySelector('img');
      if (!darkSource || !img) return;

      if (!img.hasAttribute('data-default-src')) {
        img.setAttribute('data-default-src', img.getAttribute('src') || '');
      }
      if (!darkSource.hasAttribute('data-dark-srcset')) {
        darkSource.setAttribute('data-dark-srcset', darkSource.getAttribute('srcset') || '');
      }

      const defaultSrc = img.getAttribute('data-default-src') || '';
      const darkSrcset = darkSource.getAttribute('data-dark-srcset') || '';

      const shouldEnableDarkSource = theme === 'dark';

      if (shouldEnableDarkSource) {
        if (darkSrcset) darkSource.setAttribute('srcset', darkSrcset);
        if (darkSrcset) img.setAttribute('src', darkSrcset);
      } else {
        darkSource.removeAttribute('srcset');
        if (defaultSrc) img.setAttribute('src', defaultSrc);
      }
    });
  }

  function applyTheme(theme) {
    root.setAttribute('data-theme', theme);
    if (themeBtn) {
      const icon = theme === 'dark'
        ? '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 32 32"><path fill="currentColor" d="M18.362 3.202a2.936 2.936 0 0 0-4.724 0a2.94 2.94 0 0 1-3.25 1.055a2.936 2.936 0 0 0-3.822 2.778a2.94 2.94 0 0 1-2.008 2.763a2.936 2.936 0 0 0-1.46 4.494a2.94 2.94 0 0 1 0 3.416a2.936 2.936 0 0 0 1.46 4.494a2.94 2.94 0 0 1 2.008 2.763a2.936 2.936 0 0 0 3.823 2.778a2.94 2.94 0 0 1 3.249 1.055a2.936 2.936 0 0 0 4.724 0a2.94 2.94 0 0 1 3.25-1.055a2.936 2.936 0 0 0 3.822-2.778a2.94 2.94 0 0 1 2.008-2.763a2.936 2.936 0 0 0 1.46-4.494a2.94 2.94 0 0 1 0-3.416a2.936 2.936 0 0 0-1.46-4.494a2.94 2.94 0 0 1-2.008-2.763a2.936 2.936 0 0 0-3.823-2.778a2.94 2.94 0 0 1-3.249-1.055m-7.594 21.86c-5.005-2.89-6.72-9.29-3.83-14.294s9.29-6.72 14.294-3.83s6.72 9.29 3.83 14.294s-9.29 6.72-14.294 3.83"/></svg>'
        : '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 32 32"><g fill="none"><g fill="currentColor" clip-path="url(#a)"><path d="M26.3 14.132a1.57 1.57 0 1 0 0-3.14a1.57 1.57 0 0 0 0 3.14m-12.92 12.88a1.57 1.57 0 1 0 0-3.14a1.57 1.57 0 0 0 0 3.14m14.41-9.03a.99.99 0 1 1-1.98 0a.99.99 0 0 1 1.98 0m-5.99 7a3 3 0 1 0 0-6a3 3 0 0 0 0 6"/><path d="m21.466 6.102l.002.006c.428 1.745.48 3.645.016 5.626c-1.08 4.562-4.84 8.143-9.428 8.97h-.004a11.9 11.9 0 0 1-6.927-.783c-1.202-.53-2.395-.065-3.05.707a2.67 2.67 0 0 0-.316 3l.004.009c3.027 5.574 9.271 9.142 16.24 8.218h.002c7.14-.951 12.833-6.753 13.691-13.894l.001-.008c.684-5.903-1.83-11.254-6.031-14.554l-.01-.007l-.01-.007c-1.932-1.48-4.772.263-4.18 2.717m-9.055 16.57c5.38-.97 9.76-5.15 11.02-10.48a14 14 0 0 0 .096-6.04l-.004-.024a14 14 0 0 0-.113-.496c-.14-.58.55-1.02 1.02-.66q.196.154.388.316l.004.004a14 14 0 0 1 .7.631c3.013 2.91 4.727 7.154 4.189 11.8c-.75 6.24-5.74 11.32-11.97 12.15c-5.593.74-10.64-1.81-13.488-5.99a13 13 0 0 1-.51-.806l-.008-.014a14 14 0 0 1-.214-.38c-.29-.54.24-1.18.8-.93q.256.111.518.213l.009.003a14 14 0 0 0 .715.256c2.101.685 4.426.888 6.848.447"/></g><defs><clipPath id="a"><path fill="#fff" d="M0 0h32v32H0z"/></clipPath></defs></g></svg>';
      themeBtn.innerHTML = icon;
    }
    updateThemeImages(theme);
  }

  const stored = (() => {
    try { return localStorage.getItem('theme'); } catch { return null; }
  })();
  const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  const initial = stored || (prefersDark ? 'dark' : 'light');
  applyTheme(initial);

  if (window.matchMedia) {
    const darkModeQuery = window.matchMedia('(prefers-color-scheme: dark)');
    darkModeQuery.addEventListener('change', (e) => {
      let hasStored = false;
      try { hasStored = !!localStorage.getItem('theme'); } catch { hasStored = false; }
      if (hasStored) return;
      applyTheme(e.matches ? 'dark' : 'light');
    });
  }

  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const current = root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
      const next = current === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('theme', next); } catch { /* ignore */ }
      applyTheme(next);
    });
  }

  // Mobile nav
  if (navToggle && nav) {
    navToggle.addEventListener('click', () => {
      const isOpen = nav.getAttribute('data-open') === 'true';
      nav.setAttribute('data-open', String(!isOpen));
      navToggle.setAttribute('aria-expanded', String(!isOpen));
    });
  }

  // Year (for any static #year placeholder outside the footer)
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  // Screenshot modal/lightbox (desktop only)
  function initScreenshotModal() {
    if (window.innerWidth < 900) return;
    if (!document.querySelector('.product-page')) return;

    const modal = document.createElement('div');
    modal.className = 'screenshot-modal';
    const uiText = UI_STRINGS[resolveLang(UI_STRINGS)] || UI_STRINGS.en;
    modal.innerHTML = '<div class="screenshot-modal__backdrop"></div><div class="screenshot-modal__content"><button class="screenshot-modal__close" aria-label="' + uiText.close + '">&times;</button><img class="screenshot-modal__image" alt="" /></div>';
    document.body.appendChild(modal);

    const modalImg = modal.querySelector('.screenshot-modal__image');
    const closeBtn = modal.querySelector('.screenshot-modal__close');
    const backdrop = modal.querySelector('.screenshot-modal__backdrop');

    function openModal(imgSrc, imgAlt) {
      modalImg.src = imgSrc;
      modalImg.alt = imgAlt || '';
      modal.classList.add('is-open');
      document.body.style.overflow = 'hidden';
    }

    function closeModal() {
      modal.classList.remove('is-open');
      document.body.style.overflow = '';
    }

    const screenshotImages = document.querySelectorAll('.device-shot__screen picture img');
    screenshotImages.forEach((img) => {
      img.style.cursor = 'pointer';
      img.addEventListener('click', function(e) {
        e.preventDefault();
        e.stopPropagation();
        openModal(this.src, this.alt);
      });
    });

    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    if (backdrop) backdrop.addEventListener('click', closeModal);
    document.addEventListener('keydown', function(e) {
      if (e.key === 'Escape' && modal.classList.contains('is-open')) closeModal();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initScreenshotModal);
  } else {
    initScreenshotModal();
  }

  // ── Cookie Consent Injector ──────────────────────────────
  // Usage: <body data-cookie-consent>
  const COOKIE_STRINGS = {
    en: { text: 'We use cookies to analyse site traffic. By clicking "Accept", you consent to our use of cookies.', accept: 'Accept', deny: 'Deny', privacy: 'Privacy policy' },
    de: { text: 'Wir verwenden Cookies, um den Website-Traffic zu analysieren. Mit einem Klick auf "Akzeptieren" stimmen Sie der Verwendung von Cookies zu.', accept: 'Akzeptieren', deny: 'Ablehnen', privacy: 'Datenschutzerklärung' },
    es: { text: 'Utilizamos cookies para analizar el tráfico del sitio. Al hacer clic en «Aceptar» acepta nuestro uso de cookies.', accept: 'Aceptar', deny: 'Rechazar', privacy: 'Política de privacidad' },
    fr: { text: 'Nous utilisons des cookies pour analyser le trafic du site. En cliquant sur «\u00a0Accepter\u00a0», vous consentez à notre utilisation des cookies.', accept: 'Accepter', deny: 'Refuser', privacy: 'Politique de confidentialité' },
    pl: { text: 'Używamy plików cookie do analizy ruchu na stronie. Klikając "Akceptuj", wyrażasz zgodę na używanie przez nas plików cookie.', accept: 'Akceptuj', deny: 'Odrzuć', privacy: 'Polityka prywatności' },
    ja: { text: '当サイトでは、サイトのトラフィックを分析するためにCookieを使用しています。「同意」をクリックすると、Cookieの使用に同意したことになります。', accept: '同意', deny: '拒否', privacy: 'プライバシーポリシー' },
    ko: { text: '당사는 사이트 트래픽을 분석하기 위해 쿠키를 사용합니다. "동의"를 클릭하면 쿠키 사용에 동의하게 됩니다.', accept: '동의', deny: '거부', privacy: '개인정보 처리방침' },
    'pt-br': { text: 'Usamos cookies para analisar o tráfego do site. Ao clicar em "Aceitar", você consente com o uso de cookies.', accept: 'Aceitar', deny: 'Recusar', privacy: 'Política de privacidade' },
    'pt-pt': { text: 'Utilizamos cookies para analisar o tráfego do site. Ao clicar em "Aceitar", consente a utilização de cookies.', accept: 'Aceitar', deny: 'Recusar', privacy: 'Política de privacidade' },
    'zh-hans': { text: '我们使用 Cookie 来分析网站流量。点击"接受"即表示同意我们使用 Cookie。', accept: '接受', deny: '拒绝', privacy: '隐私政策' },
    'zh-hant': { text: '我們使用 Cookie 來分析網站流量。點擊「接受」即表示同意我們使用 Cookie。', accept: '接受', deny: '拒絕', privacy: '隱私權政策' },
    ar: { text: 'نستخدم ملفات تعريف الارتباط لتحليل حركة الزيارات إلى الموقع. بالنقر على «قبول» فإنك توافق على استخدامنا لها.', accept: 'قبول', deny: 'رفض', privacy: 'سياسة الخصوصية' },
    bn: { text: 'আমরা সাইটের ট্রাফিক বিশ্লেষণের জন্য কুকি ব্যবহার করি। "গ্রহণ করুন" ক্লিক করলে আপনি আমাদের কুকি ব্যবহারে সম্মতি দিচ্ছেন।', accept: 'গ্রহণ করুন', deny: 'প্রত্যাখ্যান করুন', privacy: 'গোপনীয়তা নীতি' },
    da: { text: 'Vi bruger cookies til at analysere trafikken på webstedet. Ved at klikke på "Accepter" samtykker du til vores brug af cookies.', accept: 'Accepter', deny: 'Afvis', privacy: 'Privatlivspolitik' },
    el: { text: 'Χρησιμοποιούμε cookies για την ανάλυση της επισκεψιμότητας του ιστότοπου. Κάνοντας κλικ στο «Αποδοχή», συναινείτε στη χρήση των cookies.', accept: 'Αποδοχή', deny: 'Απόρριψη', privacy: 'Πολιτική απορρήτου' },
    fi: { text: 'Käytämme evästeitä sivuston liikenteen analysointiin. Napsauttamalla "Hyväksy" annat suostumuksesi evästeiden käyttöön.', accept: 'Hyväksy', deny: 'Hylkää', privacy: 'Tietosuojakäytäntö' },
    hi: { text: 'हम साइट के ट्रैफ़िक का विश्लेषण करने के लिए कुकीज़ का उपयोग करते हैं। "स्वीकार करें" पर क्लिक करके आप कुकीज़ के हमारे उपयोग के लिए सहमति देते हैं।', accept: 'स्वीकार करें', deny: 'अस्वीकार करें', privacy: 'गोपनीयता नीति' },
    id: { text: 'Kami menggunakan cookie untuk menganalisis lalu lintas situs. Dengan mengeklik "Terima", Anda menyetujui penggunaan cookie oleh kami.', accept: 'Terima', deny: 'Tolak', privacy: 'Kebijakan privasi' },
    it: { text: 'Utilizziamo i cookie per analizzare il traffico del sito. Facendo clic su "Accetta", acconsenti all\'uso dei cookie.', accept: 'Accetta', deny: 'Rifiuta', privacy: 'Informativa sulla privacy' },
    no: { text: 'Vi bruker informasjonskapsler til å analysere trafikken på nettstedet. Ved å klikke på «Godta» samtykker du til at vi bruker informasjonskapsler.', accept: 'Godta', deny: 'Avslå', privacy: 'Personvernerklæring' },
    pa: { text: 'ਅਸੀਂ ਸਾਈਟ ਦੇ ਟ੍ਰੈਫ਼ਿਕ ਦਾ ਵਿਸ਼ਲੇਸ਼ਣ ਕਰਨ ਲਈ ਕੂਕੀਜ਼ ਵਰਤਦੇ ਹਾਂ। "ਮਨਜ਼ੂਰ ਕਰੋ" \'ਤੇ ਕਲਿੱਕ ਕਰਕੇ ਤੁਸੀਂ ਕੂਕੀਜ਼ ਦੀ ਸਾਡੀ ਵਰਤੋਂ ਲਈ ਸਹਿਮਤੀ ਦਿੰਦੇ ਹੋ।', accept: 'ਮਨਜ਼ੂਰ ਕਰੋ', deny: 'ਅਸਵੀਕਾਰ ਕਰੋ', privacy: 'ਪਰਦੇਦਾਰੀ ਨੀਤੀ' },
    sv: { text: 'Vi använder cookies för att analysera trafiken på webbplatsen. Genom att klicka på "Godkänn" samtycker du till vår användning av cookies.', accept: 'Godkänn', deny: 'Avvisa', privacy: 'Integritetspolicy' }
  };

  function initCookieConsent() {
    if (!document.body.hasAttribute('data-cookie-consent')) return;

    const lang = resolveLang(COOKIE_STRINGS);
    const s = COOKIE_STRINGS[lang] || COOKIE_STRINGS.en;
    const privacyHref = './privacy.html';
    // Japanese and Chinese do not put a space between sentences.
    const sep = (lang === 'ja' || lang === 'zh-hans' || lang === 'zh-hant') ? '' : ' ';

    const banner = document.createElement('div');
    banner.className = 'cookie-consent';
    banner.innerHTML =
      '<div class="cookie-consent__content">' +
        '<div class="cookie-consent__text">' +
          s.text + sep + '<a href="' + privacyHref + '">' + s.privacy + '</a>' +
        '</div>' +
        '<div class="cookie-consent__buttons">' +
          '<button class="cookie-consent__btn cookie-consent__btn--accept">' + s.accept + '</button>' +
          '<button class="cookie-consent__btn cookie-consent__btn--deny">' + s.deny + '</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(banner);

    const acceptBtn = banner.querySelector('.cookie-consent__btn--accept');
    const denyBtn = banner.querySelector('.cookie-consent__btn--deny');
    const consent = (() => { try { return localStorage.getItem('cookieConsent'); } catch { return null; } })();

    if (!consent) {
      banner.classList.add('show');
    } else if (consent === 'accepted') {
      enableAnalytics();
    }

    acceptBtn.addEventListener('click', () => {
      try { localStorage.setItem('cookieConsent', 'accepted'); } catch { /* ignore */ }
      banner.classList.remove('show');
      enableAnalytics();
    });

    denyBtn.addEventListener('click', () => {
      try { localStorage.setItem('cookieConsent', 'denied'); } catch { /* ignore */ }
      banner.classList.remove('show');
    });
  }

  let analyticsLoaded = false;

  function enableAnalytics() {
    if (analyticsLoaded || typeof gtag !== 'function') return;
    analyticsLoaded = true;

    const measurementId = 'G-WMME265SQC';
    gtag('consent', 'update', { analytics_storage: 'granted' });
    gtag('js', new Date());
    gtag('config', measurementId);

    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + measurementId;
    document.head.appendChild(script);
  }

  initCookieConsent();

  // Email obfuscation - protects email from scrapers
  // Usage: <a href="#" data-email="user|domain.com">Reveal email</a>
  document.querySelectorAll('[data-email]').forEach((a) => {
    a.addEventListener('click', (e) => {
      e.preventDefault();
      const val = a.getAttribute('data-email');
      if (!val) return;
      const [user, domain] = val.split('|');
      if (!user || !domain) return;
      const mailto = `mailto:${user}@${domain}`;
      a.textContent = `${user}@${domain}`;
      a.setAttribute('href', mailto);
    });
  });
})();
