import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const script = readFileSync(new URL('../app/src/main/assets/js/ds-tv-preview.js', import.meta.url), 'utf8');

function fixture() {
  const timers = new Map(), handlers = {};
  let mutate, popup = false;
  const makeCard = () => {
    const classes = new Set();
    const card = {
      classes, classList: { add: name => classes.add(name), remove: name => classes.delete(name) },
      isConnected: true, closest: () => null, dispatchEvent() {},
      getBoundingClientRect: () => ({ top: 10, bottom: 80, left: 20, right: 100 }),
      querySelector: selector => selector === 'video' ? card.video : null,
      querySelectorAll: () => card.video ? [card.video] : [],
    };
    card.video = {
      nodeType: 1, tagName: 'VIDEO', isConnected: true, paused: true, autoplay: true,
      matches: selector => selector === 'video', closest: () => card, plays: 0,
      pause() { this.paused = true; },
      async play() { this.paused = false; this.plays++; },
    };
    return card;
  };
  const a = makeCard(), b = makeCard();
  const window = {
    __dsTvBrowseCards: { selector: '.card', all: () => [a,b] },
    __dsTvOpenPopup: () => popup, addEventListener() {},
  };
  vm.runInNewContext(script, {
    window, innerWidth: 1280, innerHeight: 720, location: { pathname: '/browse' },
    document: {
      addEventListener(name, fn) { handlers[name] = fn; },
      querySelectorAll: () => [a.video], elementFromPoint: () => b.video,
    },
    MouseEvent: class {}, MutationObserver: class { constructor(fn) { mutate = fn; } observe() {} },
    setTimeout(fn, delay) { timers.set(fn, delay); return fn; }, clearTimeout(fn) { timers.delete(fn); },
  });
  return {
    a, b, preview: window.__dsTvPreview, handlers,
    popup() { popup = true; },
    insert(node) { mutate([{ addedNodes: [node], removedNodes: [] }]); },
    wait() {
      assert.equal(timers.size, 1);
      const [[fn, delay]] = timers;
      assert.equal(delay, 1000);
      timers.delete(fn);
      fn();
    },
  };
}

test('rapid navigation cancels pending previews and moving stops playback immediately', () => {
  const { a, b, preview, wait, handlers } = fixture();
  assert.equal(a.video.autoplay, false);
  preview.focus(a); preview.focus(b);
  assert.equal(b.video.plays, 0);
  wait();
  assert.equal(a.video.plays, 0);
  assert.equal(b.video.plays, 1);
  assert(b.video.muted);
  preview.focus(a);
  assert(b.video.paused);
  wait();
  handlers.scroll();
  assert(a.video.paused);
});

test('late media only plays on the active card, and never starts a second preview', () => {
  const { a, b, insert, preview, wait } = fixture();
  const late = a.video;
  a.video = null;
  preview.focus(a); wait();
  insert(late);
  assert.equal(late.plays, 1);
  insert(b.video);
  assert.equal(b.video.plays, 0);
  const extra = { ...late, plays: 0 };
  insert(extra);
  assert(extra.paused);
  preview.focus(b);
  assert(late.paused);
  insert(late);
  assert.equal(late.plays, 1);
});

test('pointer mode uses the hovered card and menus suppress pending previews', () => {
  const { a, b, preview, wait, popup } = fixture();
  preview.mode(true);
  preview.focus(a);
  preview.pointer(20, 20, 1280, 720);
  wait();
  assert(!b.video.paused);
  preview.mode(false);
  assert(b.video.paused);
  preview.focus(a);
  popup();
  wait();
  assert.equal(a.video.plays, 0);
});

test('only the settled card can display an animated image', () => {
  const { preview, a, b, wait } = fixture();
  preview.focus(a);
  assert(!a.classes.has('__ds-tv-preview'));
  wait();
  assert(a.classes.has('__ds-tv-preview'));
  preview.focus(b);
  assert(!a.classes.has('__ds-tv-preview'));
  assert(!b.classes.has('__ds-tv-preview'));
  wait();
  assert(b.classes.has('__ds-tv-preview'));
  preview.stop();
  assert(!b.classes.has('__ds-tv-preview'));
});

test('the TV supplies desktop hover without changing unrelated media queries', () => {
  const source = readFileSync(new URL('../app/src/main/assets/js/ds-tv-pointer.js', import.meta.url), 'utf8');
  const window = { matchMedia: media => ({ media, matches: media === 'all' }) };
  vm.runInNewContext(source, { window });
  assert(window.matchMedia('(hover: hover) and (pointer: fine)').matches);
  assert.equal(window.matchMedia('(max-width: 500px)').media, '(max-width: 500px)');
  assert(!window.matchMedia('(prefers-reduced-motion: reduce)').matches);
});

test('the scroll event from a D-pad row jump keeps the new preview timer', () => {
  const { a, preview, wait, handlers } = fixture();
  preview.focus(a);
  handlers.scroll();
  wait();
  assert.equal(a.video.plays, 1);
});

test('late Browse cards trigger one initial selection unless the user has moved', () => {
  let mutate, frame;
  const calls = [];
  const card = { nodeType: 1, isConnected: true, matches: s => s.includes('.card'), querySelectorAll: () => [] };
  const window = {
    __dsTvBrowseCards: { selector: '.card', all: () => [card] },
    __dsTvOpenPopup: () => false,
    __dsTvSpatialNavigate: direction => calls.push(direction),
    addEventListener() {},
  };
  vm.runInNewContext(script, {
    window, location: { pathname: '/spanish/browse' },
    document: { addEventListener() {}, querySelectorAll: () => [] },
    MutationObserver: class { constructor(fn) { mutate = fn; } observe() {} },
    requestAnimationFrame(fn) { frame = fn; return 1; },
  });
  const insert = () => mutate([{ addedNodes: [card], removedNodes: [] }]);
  window.__dsTvWaitingForCards = true;
  insert();
  window.__dsTvWaitingForCards = false;
  frame();
  assert.deepEqual(calls, []);
  window.__dsTvWaitingForCards = true;
  insert();
  frame();
  assert.deepEqual(calls, ['first']);
});
