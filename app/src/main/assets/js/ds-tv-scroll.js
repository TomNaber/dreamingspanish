(() => {
  if (window.__dsTvScroll) return;
  let page, url, start, limit, offset, timer;
  const originals = new Map();
  let motion;

  // Measure navigation at the destination, even halfway through a glide.
  // Carry the unfinished part into the next step so repeated keys don't snap.
  function stopMotion() {
    if (!motion) return 0;
    const { frame, animations, distance } = motion;
    motion = null;
    if (frame != null) cancelAnimationFrame(frame);
    // A finished animation may already have lost its effect while its
    // finish event is still waiting in the queue.
    const first = animations[0];
    const progress = first?.playState === 'finished' ? 1 : (first?.effect.getComputedTiming().progress ?? 0);
    for (const animation of animations) animation.cancel();
    return distance * (1 - progress);
  }

  function animate(elements, distance, carry) {
    if (!elements.length) return;
    const shift = distance + carry;
    if (Math.abs(shift) < 0.5) return;
    const step = { distance: shift, animations: [] };
    const duration = carry ? 135 : 205;
    const started = window.performance.now();
    motion = step;
    // Apply the visual offset just before paint. Focus, hit testing and the
    // site's row measurements all use the settled positions.
    step.frame = requestAnimationFrame(() => {
      step.frame = null;
      // Rebuilding virtual rows can block the main thread past the entire
      // glide. Never replay a stale row offset after the new row is visible.
      if (window.performance.now() - started >= duration) {
        motion = null;
        return;
      }
      const frames = [
        { transform: 'translate3d(0,' + shift + 'px,0)' },
        { transform: 'translate3d(0,0,0)' },
      ];
      const timing = { duration, easing: 'cubic-bezier(.27,.1,.25,1)' };
      for (const el of elements) {
        if (!el.isConnected) continue;
        if (originals.has(el)) el.style.willChange = 'transform';
        const animation = el.animate(frames, timing);
        animation.startTime = started;
        step.animations.push(animation);
      }
      if (!step.animations.length) motion = null;
      else step.animations[0].onfinish = () => { if (motion === step) motion = null; };
    });
  }

  // The website virtualizes the grid. Scrolling the document on every key
  // rebuilds dozens of rows, even when the next cards are already rendered.
  // Shift only the cards and the header, then commit one real scroll at rest.
  function flush() {
    stopMotion();
    if (!page) return;
    clearTimeout(timer);
    // Row measurement and scroll anchoring can adjust scrollY by a few
    // pixels as thumbnails load. Apply the shift relative to that position.
    const sameView = page.isConnected && location.href === url &&
      Math.abs(window.scrollY - start) < innerHeight / 4;
    for (const [el, original] of originals) Object.assign(el.style, original);
    originals.clear();
    if (sameView && Math.abs(offset) >= 0.5) {
      window.scrollBy({ top: offset, behavior: 'instant' });
    }
    page = null;
  }

  // Horizontal movement also counts as activity. A real scroll in the middle
  // of a run of Left/Right presses would block the following keys.
  function defer() {
    if (!page) return;
    clearTimeout(timer);
    timer = setTimeout(flush, 650);
  }

  function remember(el) {
    if (!originals.has(el)) {
      originals.set(el, { translate: el.style.translate, willChange: el.style.willChange });
    }
  }

  function move(item, delta, cards, rect, carry = 0) {
    const grid = item.closest('.ds-browse-page__videos');
    const host = grid?.parentElement;
    if (!host?.matches('main.ds-browse-page') || !CSS.supports('translate', '0 1px')) {
      flush();
      window.scrollBy({ top: delta, behavior: 'instant' });
      return;
    }
    if (page && (page !== host || location.href !== url || Math.abs(window.scrollY - start) >= innerHeight / 4)) flush();
    if (!page) {
      page = host;
      start = window.scrollY;
      limit = Math.max(0, document.scrollingElement.scrollHeight - innerHeight);
      offset = 0;
      url = location.href;
    }
    const previous = offset;
    offset = Math.max(-start, Math.min(limit - start, offset + delta));
    // Leave two rows of lead time in the four-column grid, except when
    // we're already within a screen of the beginning or end of the document.
    const index = cards.indexOf(item);
    const remaining = delta > 0 ? cards.length - 1 - index : index;
    const position = start + offset;
    const room = delta > 0 ? limit - position : position;
    const distance = offset - previous;
    if (remaining < 8 && room > innerHeight) return flush();
    // Bound the lag to one row, even during a very fast key repeat.
    carry = Math.max(-Math.abs(delta), Math.min(Math.abs(delta), carry));
    // Include enough rows on both sides for an immediate reversal. The site
    // can mount over 90 cards, but only three rows fit on the TV.
    const row = index - index % 4;
    const nearby = cards.slice(Math.max(0, row - 12), row + 16);
    const elements = [];
    if (distance && host.animate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      // Only animate cards that pass through the viewport on this step.
      const top = Math.min(-carry, distance);
      const bottom = innerHeight + Math.max(-carry, distance);
      for (const card of nearby) {
        const r = rect(card);
        if (r.bottom > top && r.top < bottom && grid.contains(card.parentElement)) {
          elements.push(card.parentElement);
        }
      }
      if (Math.min(position, start + previous) < innerHeight) {
        for (const el of host.children) if (el !== grid) elements.push(el);
      }
    }
    if (Math.abs(offset) < 0.5) {
      flush();
      return animate(elements, distance, carry);
    }
    // Changing an inherited CSS variable forces style calculation throughout
    // the whole grid. Only move the wrappers, leaving the measured rows alone.
    for (const el of page.children) {
      if (el !== grid) remember(el);
    }
    // Keep previously encountered cells moving until flush so cards at
    // their original viewport position cannot reappear during a long run.
    for (const card of nearby) {
      const cell = card.parentElement;
      if (cell && grid.contains(cell)) remember(cell);
    }
    for (const el of originals.keys()) el.style.translate = '0 ' + (-offset) + 'px';
    defer();
    return animate(elements, distance, carry);
  }

  document.addEventListener('visibilitychange', flush);
  window.addEventListener('pagehide', flush);
  window.__dsTvScroll = { move, defer, flush, stopMotion };
})();
