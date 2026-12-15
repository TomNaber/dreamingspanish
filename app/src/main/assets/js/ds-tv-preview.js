(() => {
  if (window.__dsTvPreview) return;
  const { selector } = window.__dsTvBrowseCards;
  let cache, card, timer, active, media, page, mouseMode = false;
  // Keep the full list for restoring a previously opened card. Only measure
  // nearby rows while navigating. Fall back to the full list during initial layout.
  const nearby = new Set();
  const observer = window.IntersectionObserver && new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting && entry.target.isConnected) nearby.add(entry.target);
      else nearby.delete(entry.target);
    }
  }, { rootMargin: '360px 0px' });
  function invalidate() {
    observer?.disconnect();
    nearby.clear();
    cache = null;
  }

  function cards() {
    if (!cache) {
      cache = window.__dsTvBrowseCards.all();
      if (observer) {
        for (const item of cache) observer.observe(item);
      }
    }
    return cache;
  }

  function candidates() {
    const all = cards();
    if (!nearby.size || (card && !nearby.has(card))) return all;
    return [...nearby];
  }

  // Trigger the site's own preview, without fetching a watch URL or starting a full player.
  function hover(item, entering) {
    const target = item.querySelector('img') || item;
    const rect = target.getBoundingClientRect();
    const options = { view: window, clientX: rect.left + rect.width / 2, clientY: rect.top + rect.height / 2 };
    const path = [target];
    while (path[0] !== item) path.unshift(path[0].parentElement);
    target.dispatchEvent(new MouseEvent(entering ? 'mouseover' : 'mouseout', { ...options, bubbles: true }));
    for (const node of entering ? path : path.reverse()) {
      node.dispatchEvent(new MouseEvent(entering ? 'mouseenter' : 'mouseleave', options));
    }
  }

  function stop() {
    clearTimeout(timer);
    const previous = card;
    card = null;
    media?.pause();
    media = null;
    if (active) {
      active = false;
      previous.classList.remove('__ds-tv-preview');
      hover(previous, false);
      previous.querySelectorAll('video').forEach(video => video.pause());
    }
  }

  function guard(video, inserted = false) {
    const owner = video.closest(selector);
    if (!owner || owner.closest('.ds-watch-page')) return;
    video.muted = true;
    video.autoplay = false;
    if (!active || owner !== card || (media?.isConnected && media !== video)) {
      video.pause();
      return;
    }
    if (media === video) return;
    media?.pause();
    media = video;
    if (inserted && video.paused) video.play().catch(() => {});
  }

  function focus(item, pointer = false) {
    if (pointer !== mouseMode || item === card) return;
    stop();
    if (!item || location.pathname.includes('/watch')) return;
    card = item;
    page = location.href;
    timer = setTimeout(() => {
      if (!item.isConnected || page !== location.href || document.hidden || window.__dsTvOpenPopup()) return stop();
      const r = item.getBoundingClientRect();
      if (r.bottom <= 0 || r.top >= innerHeight || r.right <= 0 || r.left >= innerWidth) return stop();
      active = true;
      item.classList.add('__ds-tv-preview');
      hover(item, true);
      const video = item.querySelector('video');
      if (video && card === item) guard(video, true);
    }, 1000);
  }

  // A real mouse may be parked over a different card while the remote is moving.
  for (const type of ['mouseover', 'mouseenter', 'pointerover', 'pointerenter']) {
    document.addEventListener(type, event => {
      if (event.isTrusted && event.target.closest?.(selector)) event.stopImmediatePropagation();
    }, true);
  }
  document.addEventListener('play', event => {
    if (event.target.tagName === 'VIDEO') guard(event.target);
  }, true);
  // A row jump posts its scroll event after the new card has received focus.
  document.addEventListener('scroll', () => { if (active || mouseMode) stop(); }, true);
  document.addEventListener('visibilitychange', stop);
  window.addEventListener('pagehide', stop);
  document.querySelectorAll('video').forEach(video => guard(video));
  let selectionFrame;
  new MutationObserver(records => {
    if (card && (!card.isConnected || page !== location.href)) stop();
    for (const record of records) {
      if (record.type === 'attributes') {
        if (card?.contains(record.target)) stop();
        if (cache) invalidate();
        continue;
      }
      for (const node of [...record.addedNodes, ...record.removedNodes]) {
        if (node.nodeType !== 1) continue;
        if (cache && (node.matches(selector + ',a') || node.querySelector(selector + ',a'))) {
          invalidate();
        }
        if (!node.isConnected || location.pathname.includes('/watch')) continue;
        if (node.matches('video')) guard(node, true);
        else node.querySelectorAll('video').forEach(video => guard(video, true));
      }
    }
    if (window.__dsTvWaitingForCards && !selectionFrame && !cache && !mouseMode &&
        location.pathname === '/spanish/browse') {
      selectionFrame = requestAnimationFrame(() => {
        selectionFrame = null;
        if (!window.__dsTvWaitingForCards || mouseMode || location.pathname !== '/spanish/browse' ||
            window.__dsTvOpenPopup() || !cards().length) return;
        window.__dsTvSpatialNavigate('first');
      });
    }
  }).observe(document.body, { childList: true, subtree: true, attributeFilter: ['href', 'data-video-id'] });

  window.__dsTvPreview = {
    cards, candidates, focus, stop,
    mode(mouse) { stop(); mouseMode = mouse; },
    pointer(x, y, width, height) {
      const el = document.elementFromPoint(x * innerWidth / width, y * innerHeight / height);
      focus(el?.closest(selector), true);
    },
  };
})();
