import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const core = readFileSync(new URL('../app/src/main/assets/js/ds-tv-core.js', import.meta.url), 'utf8');

// November 2026: the browse wrapper contains a data-video-id card whose
// title link is nested under content/header, alongside a separate options button.
function fixture(legacy = false, count = 8) {
  const clicks = [];
  const menuItem = {
    matches: (selector) => !selector.includes('.ds-browse-videos__video'), closest: () => null, textContent: 'Watch',
    getBoundingClientRect: () => ({ left: 10, top: 200, width: 140, height: 50, right: 150, bottom: 250 }),
    classList: { add() {}, remove() {} }, focus() {},
  };
  const menu = { querySelectorAll: () => [menuItem] };
  const cards = Array.from({ length: count }, (_, index) => {
    const rect = () => {
      const left = 250 + (index % 4) * 250;
      const top = 200 + Math.floor(index / 4) * 250;
      return { left, top, width: 220, height: 210, right: left + 220, bottom: top + 210 };
    };
    const card = {
      matches: (selector) => selector.includes('.ds-browse-videos__video'),
      closest: (selector) => selector.includes('.ds-browse-videos__video') ? card : null,
      contains: () => false, getBoundingClientRect: rect,
      classList: { add() {}, remove() {} }, focus() {},
    };
    const link = {
      href: `https://app.dreaming.com/spanish/watch?id=video-${index}`,
      dataset: {}, getAttribute: () => null, textContent: `Title ${index}`,
      closest: (selector) => selector.includes('.ds-browse-videos__video') ? card : null,
      getBoundingClientRect: rect, focus() {},
      dispatchEvent: (event) => { if (event.type === 'click') clicks.push(index); },
    };
    const options = { dataset: {}, textContent: 'Options', dispatchEvent: () => clicks.push('options') };
    card.querySelector = (selector) => {
      if (selector.includes('video-card-title')) return legacy ? null : link;
      if (selector === 'a[href]') return link;
      return options;
    };
    return card;
  });
  const context = vm.createContext({
    window: {}, innerWidth: 1600, innerHeight: 900,
    getComputedStyle: () => ({ visibility: 'visible', display: 'block', opacity: '1' }),
    MouseEvent: class { constructor(type) { this.type = type; } },
    document: {
      getElementById: () => ({}), activeElement: null,
      querySelector: (selector) => selector === '.ds-sidebar-area' ? menu : null,
      querySelectorAll: (selector) => selector.includes('[data-testid="watch-video-card"]') ? cards : [],
      contains: () => true, elementFromPoint: () => null,
    },
  });
  vm.runInContext(core.slice(core.indexOf('  window.__dsTvPointerAction ='), core.indexOf('  window.__dsTvHasOpenPopup =')), context);
  vm.runInContext(core.slice(core.indexOf('  window.__dsTvSpatialNavigate ='), core.lastIndexOf('\n})();')), context);
  return { window: context.window, document: context.document, menuItem, cards, clicks };
}

for (const legacy of [false, true]) {
  test(`${legacy ? 'legacy' : 'nested-title'} cards support menu entry, grid movement and playback`, () => {
    const f = fixture(legacy);
    f.window.__dsTvSpatialNavigate('first');
    assert.equal(f.window.__dsTvSelected, f.cards[0]);
    f.window.__dsTvSpatialNavigate('left');
    assert.equal(f.window.__dsTvSelected, f.menuItem);
    f.window.__dsTvSpatialNavigate('right');
    assert.equal(f.window.__dsTvSelected, f.cards[0]);
    f.window.__dsTvSpatialNavigate('right');
    assert.equal(f.window.__dsTvSelected, f.cards[1]);
    f.window.__dsTvSpatialNavigate('down');
    assert.equal(f.window.__dsTvSelected, f.cards[5]);
    const result = f.window.__dsTvSelectedElementAction('click');
    assert.match(result, /^VIDEO_CARD\|/);
    assert.equal(decodeURIComponent(result.split('|')[1]), 'https://app.dreaming.com/spanish/watch?id=video-5');
    assert.deepEqual(f.clicks, [5]);
  });
}

test('activating a video keeps focus on its card and sends only the click to the title', () => {
  const f = fixture();
  const card = f.cards[0];
  const title = f.window.__dsTvBrowseCards.link(card);
  const focus = [];
  card.focus = () => focus.push('card');
  title.focus = () => focus.push('title');
  f.window.__dsTvSelected = card;
  f.window.__dsTvSelectedElementAction('focus');
  f.window.__dsTvSelectedElementAction('click');
  assert.deepEqual(focus, ['card', 'card']);
  assert.equal(f.window.__dsTvDialogOpener, card);
  assert.deepEqual(f.clicks, [0]);
});

test('returning to the same filtered page restores the opened card only once', () => {
  const { window, cards } = fixture();
  window.location = { pathname: '/spanish/browse', href: 'https://app.dreaming.com/spanish/browse?level=intermediate' };
  window.__dsTvSelected = cards[6];
  window.__dsTvSelectedElementAction('click');
  window.__dsTvSelected = null;
  window.__dsTvSpatialNavigate('first');
  assert.equal(window.__dsTvSelected, cards[6]);
  window.__dsTvSpatialNavigate('first');
  assert.equal(window.__dsTvSelected, cards[0]);
});

test('horizontal movement measures only the selected card and its neighbor', () => {
  const { window, document, cards } = fixture();
  window.__dsTvSelected = cards[0];
  const measured = new Set();
  for (const card of cards) {
    const rect = card.getBoundingClientRect;
    card.getBoundingClientRect = () => { measured.add(card); return rect(); };
  }
  document.elementFromPoint = () => cards[1];
  window.__dsTvSpatialNavigate('right');
  assert.equal(window.__dsTvSelected, cards[1]);
  assert.deepEqual([...measured], cards.slice(0, 2));
  document.elementFromPoint = () => cards[6];
  window.__dsTvSpatialNavigate('right');
  assert.equal(window.__dsTvSelected, cards[2], 'a different row must fall back to spatial navigation');
});

test('one vertical press moves the grid by exactly one row, even when both rows fit', () => {
  const { window, cards } = fixture(false, 20);
  const grid = {};
  const deltas = [];
  let scroll = 0;
  for (const card of cards) {
    const closest = card.closest;
    card.closest = selector => selector === '.ds-browse-page__videos' ? grid : closest(selector);
    const rect = card.getBoundingClientRect;
    card.getBoundingClientRect = () => {
      const r = rect();
      return { ...r, top: r.top - scroll, bottom: r.bottom - scroll };
    };
  }
  window.__dsTvScroll = {
    stopMotion() { return 0; },
    move(card, delta) { deltas.push(delta); scroll += delta; },
  };
  window.__dsTvSelected = cards[1];
  window.__dsTvSpatialNavigate('down', 0);
  assert.equal(window.__dsTvSelected, cards[5]);
  window.__dsTvSpatialNavigate('down', 450);
  window.__dsTvSpatialNavigate('down', 550);
  assert.equal(window.__dsTvSelected, cards[5]);
  window.__dsTvSpatialNavigate('down', 0);
  assert.equal(window.__dsTvSelected, cards[9]);
  window.__dsTvSpatialNavigate('up', 0);
  window.__dsTvSpatialNavigate('up', 400);
  assert.equal(window.__dsTvSelected, cards[5]);
  assert.deepEqual(deltas, [250, 250, -250]);
});

test('rapid vertical keys preserve the column and never depend on a delayed refocus', () => {
  const { window, cards } = fixture(false, 40);
  let scroll = 0;
  window.scrollBy = ({ top, behavior }) => {
    assert.equal(behavior, 'instant');
    scroll = Math.max(0, scroll + top);
  };
  for (const card of cards) {
    const rect = card.getBoundingClientRect;
    card.getBoundingClientRect = () => {
      const r = rect();
      return { ...r, top: r.top - scroll, bottom: r.bottom - scroll };
    };
  }
  window.__dsTvSelected = cards[2];
  for (const direction of ['down', 'up']) {
    for (let i = 1; i <= 8; i++) {
      const row = direction === 'down' ? i : 8 - i;
      assert.notEqual(window.__dsTvSpatialNavigate(direction), 'SCROLLED');
      assert.equal(window.__dsTvSelected, cards[row * 4 + 2]);
      assert.equal(window.__dsTvPendingElement, undefined);
    }
  }
  assert.equal(scroll, 0);
});
