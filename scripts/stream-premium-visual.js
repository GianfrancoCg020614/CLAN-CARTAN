(() => {
  'use strict';

  const aliases = new Map(Object.entries({
    netflix: 'netflix', youtube: 'youtube', youtubepremium: 'youtube',
    chatgpt: 'chatgpt', disney: 'disney', disneyplus: 'disney',
    primevideo: 'prime', amazonprimevideo: 'prime', amazonprime: 'prime',
    max: 'max', hbo: 'max', hbomax: 'max', spotify: 'spotify',
    canva: 'canva', crunchyroll: 'crunchyroll', googleone: 'googleone', capcut: 'capcut'
  }));
  const variants = [
    [/^netflix\b/i, 'netflix'], [/^youtube\b/i, 'youtube'],
    [/^chat\s*gpt\b/i, 'chatgpt'], [/^disney(?:\+|\b)/i, 'disney'],
    [/^(?:amazon\s+)?prime\s*video\b/i, 'prime'], [/^hbo\s*max\b/i, 'max'],
    [/^spotify\b/i, 'spotify'], [/^canva\b/i, 'canva'],
    [/^crunchyroll\b/i, 'crunchyroll'], [/^google\s*one\b/i, 'googleone'],
    [/^cap\s*cut\b/i, 'capcut']
  ];
  const spriteBrands = new Set(['netflix', 'youtube', 'chatgpt', 'prime', 'max', 'spotify', 'canva', 'crunchyroll']);
  const imageBrands = {
    disney: '/assets/stream-disney-plus.svg',
    googleone: '/assets/stream-google-one.svg',
    capcut: '/assets/stream-capcut.svg'
  };
  const svgNamespace = 'http://www.w3.org/2000/svg';

  function serviceMark(service) {
    const name = String(service || '').trim();
    const normalized = name.toLowerCase().replaceAll('+', 'plus').replace(/[^a-z0-9]/g, '');
    const key = aliases.get(normalized) || variants.find(([pattern]) => pattern.test(name))?.[1];
    const mark = document.createElement('span');
    mark.className = 'sp-service-mark';
    mark.setAttribute('aria-hidden', 'true');
    if (key) mark.dataset.brand = key;
    if (spriteBrands.has(key)) {
      const svg = document.createElementNS(svgNamespace, 'svg');
      svg.setAttribute('viewBox', '0 0 24 24');
      svg.setAttribute('focusable', 'false');
      const use = document.createElementNS(svgNamespace, 'use');
      use.setAttribute('href', '/assets/stream-service-icons.svg#' + key);
      svg.append(use);
      mark.append(svg);
    } else if (imageBrands[key]) {
      const logo = document.createElement('img');
      logo.src = imageBrands[key];
      logo.alt = '';
      logo.loading = 'lazy';
      logo.decoding = 'async';
      mark.append(logo);
    } else {
      mark.textContent = Array.from(name).slice(0, 2).join('').toUpperCase() || '·';
    }
    return mark;
  }

  window.CCStreamVisual = { serviceMark };
})();
