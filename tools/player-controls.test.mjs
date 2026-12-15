import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const core = readFileSync(new URL('../app/src/main/assets/js/ds-tv-core.js', import.meta.url), 'utf8');

function section(start, end) {
  assert(core.includes(start) && core.includes(end));
  return core.slice(core.indexOf(start), core.indexOf(end));
}

function actionFixture(action) {
  const calls = [];
  const target = {
    dataset: { dsTvPlayerAction: action },
    closest: () => null,
    getAttribute: () => '',
    focus() {},
    getBoundingClientRect: () => ({ left: 10, top: 20, width: 40, height: 30 }),
    dispatchEvent: (event) => calls.push(event.type),
  };
  const context = vm.createContext({
    innerWidth: 1280, innerHeight: 720,
    window: {
      innerWidth: 1280, innerHeight: 720,
      __dsTvSelected: target,
      __dsTvPlayerAction: (value) => calls.push(value),
    },
    document: { elementFromPoint: () => target },
    MouseEvent: class { constructor(type) { this.type = type; } },
  });
  vm.runInContext(section('  window.__dsTvPointerAction =', '  window.__dsTvHasOpenPopup ='), context);
  return { window: context.window, calls, target };
}

for (const action of ['play-pause', 'quality', 'set-quality']) {
  test(`mouse and selection activate ${action} exactly once`, () => {
    const f = actionFixture(action);
    f.window.__dsTvPointerAction(50, 50, 1280, 720, 'click');
    assert.deepEqual(f.calls, [action]);
    f.window.__dsTvSelectedElementAction('click');
    assert.deepEqual(f.calls, [action, action]);
  });
}

test('both navigation modes return the native fullscreen marker', () => {
  const f = actionFixture('fullscreen');
  assert.match(f.window.__dsTvPointerAction(50, 50, 1280, 720, 'click'), /^FULLSCREEN\|/);
  assert.match(f.window.__dsTvSelectedElementAction('click'), /^FULLSCREEN\|/);
  assert.deepEqual(f.calls, []);
});

test('pointer clicks on Cancel reach the countdown without toggling playback', () => {
  const f = actionFixture();
  const commands = [];
  f.window.__dsTvOverlay = {
    countdown(direction) { commands.push(direction); return true; },
    key() { assert.fail('Unexpected playback action'); },
  };
  f.target.closest = selector => selector.includes('.ds-video-overlay__playing-next') ||
    selector.includes('.embed-responsive') ? f.target : null;
  f.window.__dsTvPointerAction(50, 50, 1280, 720, 'click');
  assert.deepEqual(commands, ['ok']);
  assert.deepEqual(f.calls, []);
});

test('video activation includes its destination for scoped automatic fullscreen', () => {
  const f = actionFixture(undefined);
  f.target.matches = () => true;
  f.target.querySelector = () => f.target;
  f.target.closest = (selector) => selector.startsWith('.ds-browse-videos__video') ? f.target : null;
  f.target.href = 'https://app.dreaming.com/spanish/watch?id=next';
  const result = f.window.__dsTvPointerAction(50, 50, 1280, 720, 'click');
  assert.equal(decodeURIComponent(result.split('|')[1]), f.target.href);
  assert.equal(f.calls.filter((value) => value === 'click').length, 1);
});

const overlay = readFileSync(new URL('../app/src/main/assets/js/ds-tv-overlay.js', import.meta.url), 'utf8');

function overlayFixture() {
  const timers = new Map();
  let cancel;
  let time = 40, paused = false, now = 0, menu = false;
  const element = () => ({
    classList: new Set(), setAttribute() {}, focus() {}, blur() {},
    firstElementChild: {}, lastElementChild: {}, style: { setProperty() {} },
  });
  const bar = element(), feedback = {}, buttons = [element(), element(), element()];
  for (const el of [bar, ...buttons]) el.classList.remove = el.classList.delete;
  const classes = new Set(['__ds-tv-selection-active']);
  const panel = {
    isConnected: true, parentElement: { querySelector: () => menu },
    classList: { add: name => classes.add(name), remove: (...names) => names.forEach(name => classes.delete(name)) },
    contains: el => el === bar || buttons.includes(el),
    querySelectorAll: () => buttons,
    querySelector: selector => selector === 'button' ? buttons[0] : selector === '.ds-tv-timeline' ? bar : feedback,
  };
  const window = {
    __dsTvOpenPopup: () => menu,
    __dsTvVisible: el => el.isConnected && !el.hidden,
    __dsTvProgress: () => ({ time, duration: 300, paused }),
    __dsTvSeek: value => { time = value; return true; },
    __dsTvSetPlayback: () => { paused = !paused; window.__dsTvOverlay.refresh(); },
  };
  const document = {
    querySelector: selector => selector === '.ds-watch-page .ds-video-overlay__playing-next [data-overlay-action]'
      ? cancel : panel,
  };
  vm.runInNewContext(overlay, {
    window, location: { pathname: '/watch' }, document,
    Date: { now: () => now },
    setTimeout(fn, delay) { timers.set(fn, delay); return fn; }, clearTimeout(fn) { timers.delete(fn); },
  });
  return {
    window, panel, buttons, classes, bar, feedback, key: window.__dsTvOverlay.key,
    mountCancel() {
      cancel = Object.assign(element(), {
        isConnected: true, clicks: 0,
        click() { this.clicks++; this.isConnected = false; cancel = null; },
      });
      cancel.classList.remove = cancel.classList.delete;
      return cancel;
    },
    get time() { return time; }, get paused() { return paused; },
    advance(ms) { now += ms; },
    openMenu() { menu = true; window.__dsTvOverlay.show(panel); },
    idle() { for (const [fn, delay] of timers) if (delay === 5000) fn(); },
  };
}

test('countdown takes focus from the timeline and OK cancels once without seeking or replaying', () => {
  const f = overlayFixture();
  f.key('ok');
  const cancel = f.mountCancel();
  assert(f.window.__dsTvOverlay.countdown());
  assert.equal(f.window.__dsTvSelected, cancel);
  assert(!f.window.__dsTvOverlay.visible());
  for (const direction of ['left', 'up', 'right', 'down']) assert(f.key(direction));
  assert.equal(f.time, 40);
  assert.equal(cancel.clicks, 0);
  assert(f.key('ok'));
  assert.equal(cancel.clicks, 1);
  assert.equal(f.window.__dsTvSelected, null);
  assert(!f.paused);
  f.key('right');
  assert.equal(f.time, 50);
});

test('Back cancels an arriving countdown even before the next autoplay check', () => {
  const f = overlayFixture();
  const cancel = f.mountCancel();
  vm.runInNewContext(section('  window.__dsTvCloseOpenPopup =', '  window.__dsTvHideVisiblePlayerControls ='), {
    window: f.window, document: {},
  });
  assert(f.window.__dsTvCloseOpenPopup());
  assert.equal(cancel.clicks, 1);
  assert(!f.window.__dsTvCloseOpenPopup());
});

test('a hidden or disabled countdown and an open menu do not intercept remote input', () => {
  const f = overlayFixture();
  const cancel = f.mountCancel();
  cancel.hidden = true;
  f.key('left');
  assert.equal(f.time, 30);
  cancel.hidden = false;
  cancel.disabled = true;
  assert(!f.window.__dsTvOverlay.countdown());
  cancel.disabled = false;
  f.openMenu();
  assert(!f.key('ok'));
  assert.equal(cancel.clicks, 0);
});

test('idle timeout hides controls even while a player button remains selected', () => {
  const f = overlayFixture();
  f.key('up');
  assert(f.classes.has('__ds-tv-reveal'));
  f.idle();
  assert.equal(f.classes.size, 0);
  assert.equal(f.window.__dsTvSelected, null);
  f.key('ok');
  assert.equal(f.paused, false);
  assert.equal(f.window.__dsTvSelected, f.bar);
});

test('OK reveals then toggles, paused overlay stays open and Back hides it', () => {
  const f = overlayFixture();
  f.key('first');
  assert(!f.window.__dsTvOverlay.visible());
  f.key('ok');
  assert.equal(f.bar.firstElementChild.textContent, '00:40');
  assert.equal(f.bar.lastElementChild.textContent, '05:00');
  assert(!f.paused);
  f.key('ok');
  f.idle();
  assert(f.paused && f.window.__dsTvOverlay.visible());
  f.key('left');
  assert.equal(f.time, 30);
  assert(f.paused);
  assert(f.window.__dsTvOverlay.hide());
  assert(!f.window.__dsTvOverlay.hide());
});

test('hidden controls seek immediately, taps accumulate and holds accelerate', () => {
  const f = overlayFixture();
  f.key('right');
  assert.equal(f.time, 50);
  assert.equal(f.feedback.textContent, '+10s');
  f.key('right'); f.key('right');
  assert.equal(f.time, 70);
  f.key('right', 100);
  assert.equal(f.time, 70);
  f.advance(2100);
  f.key('right', 2100);
  assert.equal(f.time, 100);
  f.idle();
  f.key('left');
  assert.equal(f.time, 90);
});

test('Up enters the button row, Down returns to seeking and menus take priority', () => {
  const f = overlayFixture();
  f.key('ok'); f.key('up'); f.key('right');
  assert.equal(f.window.__dsTvSelected, f.buttons[1]);
  assert.equal(f.key('ok'), false);
  f.key('down');
  assert.equal(f.window.__dsTvSelected, f.bar);
  f.openMenu();
  f.idle();
  assert(f.window.__dsTvOverlay.visible());
  assert.equal(f.key('left'), false);
  assert.equal(f.time, 40);
});

test('automatic fullscreen rejects a different video while manual fullscreen still works', () => {
  const classes = new Set();
  const host = { classList: { add() {} } };
  const player = { closest: () => host };
  const context = vm.createContext({
    location: { href: 'https://app.dreaming.com/spanish/watch?id=current' },
    window: { scrollTo() {}, __dsTvRevealPlayerControls() {} },
    document: {
      querySelector: () => player,
      documentElement: { classList: { add: (name) => classes.add(name) } },
    },
  });
  vm.runInContext(section('  window.__dsTvEnterTvFullscreen =', '  window.__dsTvExitTvFullscreen ='), context);
  assert.equal(context.window.__dsTvEnterTvFullscreen('https://app.dreaming.com/spanish/watch?id=previous'), false);
  assert.equal(classes.size, 0);
  assert.equal(context.window.__dsTvEnterTvFullscreen('https://app.dreaming.com/spanish/watch?id=current#player'), true);
  assert(classes.has('__ds-tv-fullscreen'));
  classes.clear();
  assert.equal(context.window.__dsTvEnterTvFullscreen(), true);
  assert(classes.has('__ds-tv-fullscreen'));
});

function qualityFixture() {
  const timers = new Map();
  const location = { href: 'https://app.dreaming.com/spanish/watch?id=first' };
  const items = [];
  let scans = 0;
  let timerId = 0;
  const player = {
    querySelector: () => null,
    querySelectorAll(selector) {
      assert(!selector.endsWith(',button'));
      scans++;
      return items;
    },
  };
  const context = vm.createContext({
    window: { __dsTvVisible: () => true }, location,
    document: { querySelector: () => player, contains: (el) => el === player },
    setTimeout(callback) { timers.set(++timerId, callback); return timerId; },
    clearTimeout(id) { timers.delete(id); },
  });
  vm.runInContext(section('  window.__dsTvShakaQuality =', '  window.__dsTvPlayerAction ='), context);
  return {
    location, items, window: context.window,
    get scans() { return scans; },
    flush() {
      let count = 0;
      while (timers.size) {
        assert(++count < 30, 'quality retries must terminate');
        const [id, callback] = timers.entries().next().value;
        timers.delete(id);
        callback();
      }
    },
  };
}

test('missing Shaka quality stops after a bounded number of native-menu attempts', () => {
  const f = qualityFixture();
  let clicks = 0;
  f.items.push({ innerText: 'Quality', getAttribute: () => '', click: () => clicks++ });
  f.window.__dsTvShakaQuality('hd1080');
  f.flush();
  assert.equal(f.scans, 12);
  assert.equal(clicks, 1);
});

test('Shaka quality selects an available option and stops', () => {
  const f = qualityFixture();
  let clicks = 0;
  f.items.push({ innerText: '1080p', getAttribute: () => '', click: () => clicks++ });
  f.window.__dsTvShakaQuality('hd1080');
  f.flush();
  assert.equal(clicks, 1);
  assert.equal(f.scans, 1);
});

test('Shaka quality abandons a previous page and superseded requests', () => {
  const f = qualityFixture();
  f.window.__dsTvShakaQuality('hd1080');
  f.location.href += '&next=true';
  f.flush();
  assert.equal(f.scans, 0);
  f.window.__dsTvShakaQuality('hd1080');
  f.window.__dsTvShakaQuality('hd720');
  f.flush();
  assert.equal(f.scans, 12);
});

test('Back from Quality restores its button even without an embed wrapper', () => {
  let focused, shown;
  const toggle = {
    classList: { add() {} },
    focus() { focused = this; },
    getBoundingClientRect: () => ({ left: 20, top: 10, width: 40, height: 20 }),
  };
  const controls = { querySelector: selector => selector.includes('"quality"') ? toggle : null };
  const popup = {
    classList: new Set(['show', 'ds-tv-player-quality-menu']),
    parentElement: { querySelector: selector => selector.includes('.ds-tv-player-controls') ? controls : null },
  };
  popup.classList.remove = popup.classList.delete;
  popup.classList.contains = popup.classList.has;
  const window = {
    __dsTvOpenPopup: () => popup,
    __dsTvOverlay: { show: panel => { shown = panel; } },
  };
  vm.runInNewContext(section('  window.__dsTvCloseOpenPopup =', '  window.__dsTvHideVisiblePlayerControls ='), {
    window, document: { contains: () => true, querySelectorAll: () => [] },
  });
  assert.equal(window.__dsTvCloseOpenPopup(), true);
  assert(!popup.classList.has('show'));
  assert.equal(window.__dsTvSelected, toggle);
  assert.equal(focused, toggle);
  assert.equal(shown, controls);
});
