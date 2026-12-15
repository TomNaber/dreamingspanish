import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const script = readFileSync(new URL('../app/src/main/assets/js/ds-tv-scroll.js', import.meta.url), 'utf8');

function gridAt(scrollY = 0, supported = true, motion = false, size = 20) {
  const timers = new Map(), events = {}, scrolls = [];
  const frames = new Map(), animations = [];
  let nextFrame = 0, now = 0;
  function animate(keys, options) {
    const animation = {
      element: this, keys, options,
      effect: { getComputedTiming: () => ({ progress: 0.75 }) },
      cancel() { this.cancelled = true; },
    };
    animations.push(animation);
    return animation;
  }
  const window = {
    performance: { now: () => now },
    matchMedia: () => ({ matches: !motion }),
    scrollY, addEventListener(name, callback) { events[name] = callback; },
    scrollBy({ top, behavior }) {
      assert.equal(behavior, 'instant');
      this.scrollY += top;
      scrolls.push(top);
    },
  };
  const location = { href: 'https://app.dreaming.com/spanish/browse' };
  const context = vm.createContext({
    requestAnimationFrame(fn) { frames.set(nextFrame, fn); return nextFrame++; },
    cancelAnimationFrame(id) { frames.delete(id); },
    window, location, CSS: { supports: () => supported }, innerHeight: 720,
    document: { scrollingElement: { scrollHeight: 10720 }, addEventListener: window.addEventListener },
    setTimeout(callback, ms) { const id = Symbol(); timers.set(id, callback); return id; },
    clearTimeout(id) { timers.delete(id); },
  });
  const header = { animate, isConnected: true, style: { translate: '1px', willChange: 'opacity' } };
  const page = { animate, isConnected: true, matches: selector => selector === 'main.ds-browse-page' };
  const grid = { parentElement: page, contains: cell => cell.inGrid };
  page.children = [header, grid];
  const cards = Array.from({ length: size }, (_, i) => ({
    top: (Math.floor(i / 4) - 1) * 260,
    closest: selector => selector === '.ds-browse-page__videos' ? grid : null,
    parentElement: { animate, isConnected: true, inGrid: true, style: { translate: '', willChange: '' } },
  }));
  vm.runInContext(script, context);
  return {
    move(dy, edge = false, index = edge ? (dy > 0 ? cards.length - 2 : 1) : 10) {
      const carry = window.__dsTvScroll.stopMotion();
      window.__dsTvScroll.move(cards[index], dy, cards,
        card => ({ top: card.top, bottom: card.top + 240 }), carry);
    },
    frames, animations, cards,
    paint(delay = 0) {
      now += delay;
      for (const [id, fn] of frames) { frames.delete(id); fn(); }
    },
    defer: window.__dsTvScroll.defer,
    flush: window.__dsTvScroll.flush, page, location, header, timers, scrolls, events, window,
    cell: cards[6].parentElement,
  };
}

test('a late frame cannot replay a row that has already settled', () => {
  const g = gridAt(0, true, true);
  g.move(260);
  g.paint(300);
  assert.equal(g.animations.length, 0);
  assert.equal(g.cell.style.translate, '0 -260px');
  g.move(260);
  g.paint(40);
  assert.equal(g.animations[0].startTime, 300);
  assert.equal(g.animations[0].keys[0].transform, 'translate3d(0,260px,0)');
});

test('a large grid moves nearby rows and leaves distant wrappers untouched', () => {
  const g = gridAt(0, true, true, 92);
  const shift = i => g.cards[i].parentElement.style.translate;
  g.move(260);
  assert.equal(shift(0), '0 -260px');
  assert.equal(shift(23), '0 -260px');
  assert.equal(shift(24), '');
  for (let row = 3; row <= 10; row++) g.move(260, false, row * 4 + 2);
  assert.equal(shift(0), '0 -2340px');
  assert.equal(shift(42), '0 -2340px');
  assert.equal(shift(55), '0 -2340px');
  assert.equal(shift(56), '');
  g.move(-260, false, 38);
  assert.equal(shift(0), '0 -2080px');
  assert.equal(shift(38), '0 -2080px');
  g.flush();
  assert.deepEqual(g.scrolls, [2080]);
  assert.ok(g.cards.every(c => c.parentElement.style.translate === ''));
});

test('starting in the middle keeps rows above and below ready for a reversal', () => {
  const g = gridAt(5000, true, false, 172);
  g.move(-260, false, 83);
  const shifted = () => g.cards.filter(c => c.parentElement.style.translate);
  assert.deepEqual(shifted(), g.cards.slice(68, 96));
  g.move(260, false, 87);
  assert.deepEqual(shifted(), []);
  assert.deepEqual(g.scrolls, []);
});

test('a pause before reversing direction retains the grid and releases animation layers', () => {
  for (const sign of [-1, 1]) {
    const g = gridAt(5000, true, true, 96);
    for (let step = 1; step <= 4; step++) {
      for (const [i, card] of g.cards.entries()) card.top = (Math.floor(i / 4) - 11 - sign * (step - 1)) * 260;
      g.move(sign * 260, false, 48 + sign * step * 4);
    }
    g.paint();
    const first = g.animations[0];
    assert.equal(first.element.style.willChange, 'transform');
    first.onfinish();
    g.defer(); // A sideways press shouldn't cause a rebuild either.
    [...g.timers.values()][0]();
    assert.equal(first.element.style.willChange, '');
    assert.deepEqual(g.scrolls, []);
    assert.equal(first.element.style.translate, '0 ' + (-sign * 1040) + 'px');
    for (let step = 3; step >= 0; step--) {
      g.move(-sign * 260, false, 48 + sign * step * 4);
    }
    assert.deepEqual(g.scrolls, []);
    assert.equal(first.element.style.translate, '');
  }
});

test('each visible row gets one animation with the same timing in both directions', () => {
  const timings = [];
  for (const sign of [-1, 1]) {
    const g = gridAt(5000, true, true, 40);
    const rows = [];
    for (const [i, card] of g.cards.entries()) {
      card.top -= 520;
      const row = rows[Math.floor(i / 4)] ??= {
        ...card.parentElement, matches: selector => selector === '.ds-browse-page__videos > div > div > div',
      };
      card.parentElement.parentElement = row;
    }
    g.move(sign * 260, false, 16 + sign * 4);
    g.paint();
    const targets = g.animations.map(a => a.element);
    assert.equal(targets.length, 4);
    assert.equal(new Set(targets).size, 4);
    assert.ok(targets.every(el => rows.includes(el)));
    assert.equal(g.animations[0].options.fill, 'backwards');
    timings.push({ ...g.animations[0].options });
    g.events.wheel();
    assert.deepEqual(g.scrolls, [sign * 260]);
    assert.ok(rows.every(row => row.style.translate === ''));
  }
  assert.deepEqual(timings[0], timings[1]);
});

test('returning near the top requests a missing first row but skips a fully loaded start', () => {
  for (const [index, expected] of [[4, [-260]], [8, []]]) {
    const g = gridAt(780, true, false, 96);
    g.move(-260, false, index);
    assert.deepEqual(g.scrolls, expected);
  }
});

test('near the loaded edge, repeated D-pad moves shift cards and header together, then scroll once', () => {
  const g = gridAt();
  for (let i = 0; i < 8; i++) g.move(260);
  assert.deepEqual(g.scrolls, []);
  assert.equal(g.header.style.translate, '0 -2080px');
  assert.equal(g.cell.style.translate, '0 -2080px');
  assert.equal(g.timers.size, 1);
  const previous = [...g.timers.keys()][0];
  g.defer();
  assert.equal(g.timers.has(previous), false);
  assert.equal(g.timers.size, 1);
  [...g.timers.values()][0]();
  assert.equal(g.header.style.translate, '1px');
  assert.equal(g.cell.style.translate, '');
  assert.deepEqual(g.scrolls, [2080]);
  g.flush();
  assert.equal(g.timers.size, 0);
  assert.deepEqual(g.scrolls, [2080]);
});

test('reversing to the first row cancels the pending scroll', () => {
  const g = gridAt();
  g.move(260);
  g.move(260);
  g.move(-260, true);
  g.move(-260, true);
  assert.deepEqual(g.scrolls, []);
  assert.equal(g.timers.size, 0);
  assert.equal(g.cell.style.translate, '');
});

test('virtual page boundaries trigger a real scroll, clamped to document bounds', () => {
  const g = gridAt(5000);
  g.move(260);
  g.move(260, true);
  g.move(-260, true);
  assert.deepEqual(g.scrolls, [520, -260]);
  assert.equal(g.timers.size, 0);
  for (const [pos, dy, expected] of [[9950, 260, 50], [50, -260, -50]]) {
    const bottom = gridAt(pos);
    bottom.move(dy, true);
    bottom.flush();
    assert.deepEqual(bottom.scrolls, [expected]);
  }
});

test('a late timer cannot move another route, a replaced page or an independently scrolled view', () => {
  for (const change of [
    g => { g.location.href += '?sort=hard'; },
    g => { g.page.isConnected = false; },
    g => { g.window.scrollY = 480; },
  ]) {
    const g = gridAt();
    g.move(260);
    change(g);
    g.events.pagehide();
    assert.deepEqual(g.scrolls, []);
    assert.equal(g.cell.style.translate, '');
    assert.equal(g.timers.size, 0);
  }
});

test('unsupported WebViews and other pages scroll directly', () => {
  const other = gridAt();
  other.page.matches = () => false;
  for (const g of [gridAt(0, false), other]) {
    g.move(260);
    assert.deepEqual(g.scrolls, [260]);
    assert.equal(g.timers.size, 0);
  }
});

test('small layout shifts during a gesture preserve the selected row when scrolling settles', () => {
  const g = gridAt(7200);
  g.move(-260);
  g.window.scrollY -= 6;
  g.move(-260);
  g.window.scrollY += 2;
  g.flush();
  assert.deepEqual(g.scrolls, [-520]);
  assert.equal(g.cell.style.translate, '');
});

test('only cards crossing the viewport and the visible header glide into place', () => {
  const g = gridAt(0, true, true);
  g.move(260);
  assert.equal(g.frames.size, 1);
  assert.equal(g.animations.length, 0);
  assert.equal(g.cell.style.translate, '0 -260px');
  g.paint();
  const targets = g.animations.map(a => a.element);
  assert.ok(targets.includes(g.header));
  assert.ok(targets.includes(g.cell));
  assert.ok(targets.includes(g.cards[19].parentElement)); // enters from below
  assert.ok(!targets.includes(g.cards[0].parentElement)); // already above the viewport
  assert.ok(!targets.includes(g.page));
  g.flush();
  assert.ok(g.animations.every(a => a.cancelled));
  assert.equal(g.header.style.willChange, 'opacity');
  assert.equal(g.header.style.translate, '1px');
  assert.deepEqual(g.scrolls, [260]);
});

test('a quick reversal starts from the currently displayed position', () => {
  const g = gridAt(0, true, true);
  g.move(260);
  g.paint();
  const first = g.animations[0];
  assert.equal(first.keys[0].transform, 'translate3d(0,260px,0)');
  g.move(-260);
  g.paint();
  const reversed = g.animations.at(-1);
  assert.equal(first.cancelled, true);
  assert.equal(reversed.keys[0].transform, 'translate3d(0,-195px,0)');
  assert.ok(reversed.options.duration < first.options.duration);
  first.onfinish();
  g.events.pagehide();
  assert.equal(reversed.cancelled, true);
  assert.deepEqual(g.scrolls, []);
});

test('pending frames cancel on page exit and rapid repeats stay within a row of focus', () => {
  const g = gridAt(0, true, true);
  g.move(260);
  g.move(260);
  g.move(260);
  assert.equal(g.frames.size, 1);
  g.paint();
  assert.equal(g.animations[0].keys[0].transform, 'translate3d(0,520px,0)');
  g.move(260);
  g.events.visibilitychange();
  assert.equal(g.frames.size, 0);
  assert.deepEqual(g.scrolls, [1040]);
});

test('reduced motion keeps immediate positioning and avoids animation setup', () => {
  const g = gridAt();
  g.move(260);
  assert.equal(g.cell.style.translate, '0 -260px');
  assert.equal(g.frames.size, 0);
  assert.equal(g.header.style.willChange, 'opacity');
});

test('a completed glide cannot restart while the finish event is still queued', () => {
  const g = gridAt(0, true, true);
  g.move(260);
  g.paint();
  const first = g.animations[0];
  first.playState = 'finished';
  first.effect.getComputedTiming = () => ({ progress: null });
  g.move(260);
  g.paint();
  assert.equal(g.animations.at(-1).keys[0].transform, 'translate3d(0,260px,0)');
});
