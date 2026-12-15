(() => {
  if (window.__dsTvThumbnails || location.origin !== 'https://app.dreaming.com' ||
      location.pathname !== '/spanish/browse' || !document.head) return;
  window.__dsTvThumbnails = true;

  // The site builds card links before it adds the images. Use that time to
  // revalidate only the previous first two rows, never to populate the UI.
  const key = 'ds-tv-start-jpegs-v1';
  const cdn = 'https://d36f3pr6g3yfev.cloudfront.net/';
  const valid = name => typeof name === 'string' && /^[a-f0-9]{24}\.jpg$/.test(name);
  const selector = '.ds-browse-page__videos [data-testid="watch-video-card"]';
  const page = location.href;
  let checked = false;

  function preload(cards) {
    let names;
    try { names = JSON.parse(localStorage.getItem(key)); } catch { return; }
    if (!Array.isArray(names) || names.length !== 8 || !names.every(valid)) return;
    let matches = 0;
    for (const [i, card] of cards.entries()) {
      // Locked cards may lack a watch link. Check every available ID.
      const link = card.querySelector('a[href*="/watch"]');
      if (!link) continue;
      let url;
      try { url = new URL(link.href, location.href); } catch { return; }
      if (url.origin !== location.origin || url.pathname !== '/spanish/watch' ||
          url.searchParams.get('id') + '.jpg' !== names[i]) return;
      matches++;
    }
    if (!matches) return;
    for (const name of new Set(names)) {
      const hint = document.createElement('link');
      hint.rel = 'preload';
      hint.as = 'image';
      hint.href = cdn + name;
      document.head.appendChild(hint);
    }
  }

  const observer = new MutationObserver(() => {
    if (location.href !== page || window.scrollY > 0) return stop();
    const cards = [...document.querySelectorAll(selector)].slice(0, 8);
    if (cards.length < 8) return;
    const images = cards.map(card => card.querySelector('img'));
    if (!checked) {
      checked = true;
      if (!images.some(img => img?.src)) preload(cards);
    }
    if (!images.every(img => img?.src)) return;
    stop();
    // Only keep public, unsigned JPEG filenames. Do not retain URL parameters,
    // page contents, playback state or image bytes.
    const names = images.map(img => img.src.startsWith(cdn) ? img.src.slice(cdn.length) : '');
    if (names.every(valid)) {
      try { localStorage.setItem(key, JSON.stringify(names)); } catch {}
    }
  });
  const timeout = setTimeout(stop, 20000);
  function stop() {
    observer.disconnect();
    clearTimeout(timeout);
    window.removeEventListener('pagehide', stop);
  }
  window.addEventListener('pagehide', stop);
  observer.observe(document.documentElement, { childList: true, subtree: true, attributeFilter: ['src'] });
})();
