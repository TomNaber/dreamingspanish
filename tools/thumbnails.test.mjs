import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const script = readFileSync(new URL('../app/src/main/assets/js/ds-tv-thumbnails.js', import.meta.url), 'utf8');
const cdn = 'https://d36f3pr6g3yfev.cloudfront.net/';
const site = 'https://app.dreaming.com';
const names = Array.from({ length: 10 }, (_, i) => String(i).padStart(24, '0') + '.jpg');

function page(saved = names.slice(0, 8), route = site + '/spanish/browse?sort=easy') {
  const hints = [], writes = [], location = new URL(route);
  const cards = names.map(name => ({
    link: new URL('/spanish/watch?id=' + name.slice(0, 24), site),
    querySelector(selector) { return selector === 'img' ? this.image : this.link; },
  }));
  let notify, timeout, stopped = false;
  const window = { scrollY: 0, addEventListener() {}, removeEventListener() {} };
  const ctx = vm.createContext({
    window, location, URL, URLSearchParams,
    document: {
      head: { appendChild: node => hints.push(node) },
      createElement: tag => ({ tag }),
      querySelectorAll: () => cards,
    },
    MutationObserver: class {
      constructor(fn) { notify = fn; }
      observe() {}
      disconnect() { stopped = true; }
    },
    localStorage: {
      getItem() { return JSON.stringify(saved); },
      setItem(key, value) { writes.push(JSON.parse(value)); },
    },
    setTimeout(fn) { timeout = fn; return 1; }, clearTimeout() {},
  });
  vm.runInContext(script, ctx);
  vm.runInContext(script, ctx);
  return {
    ctx, cards, window, location, hints, writes, timeout, stopped: () => stopped,
    update() { if (!stopped) notify?.(); },
    showImages() { cards.forEach((card, i) => { card.image = { src: cdn + names[i] }; }); },
  };
}

test('matching live Browse links preload only the eight previous static JPEGs once', () => {
  const g = page();
  g.cards[1].link = g.cards[5].link = null;
  g.update();
  g.update();
  assert.deepEqual(g.hints, names.slice(0, 8).map(name => ({
    tag: 'link', rel: 'preload', as: 'image', href: cdn + name,
  })));
  assert.deepEqual(g.writes, []);
  g.showImages();
  g.update();
  assert.ok(g.stopped());
  assert.deepEqual(g.writes, [names.slice(0, 8)]);
});

test('only public JPEG filenames are saved and malformed hints are ignored', () => {
  for (const saved of [null, {}, [], names, ['../x.jpg', ...names.slice(1, 8)]]) {
    const g = page(saved);
    g.update();
    g.showImages();
    g.update();
    assert.deepEqual(g.hints, []);
    assert.deepEqual(g.writes, [names.slice(0, 8)]);
  }
  for (const src of [cdn + 'clip.mp4', cdn + 'preview.webp', cdn + names[0] + '?token=x',
    'https://other.invalid/' + names[0]]) {
    const g = page();
    g.showImages();
    g.cards[0].image.src = src;
    g.update();
    assert.deepEqual(g.hints, []);
    assert.deepEqual(g.writes, []);
  }
});

test('changed order, missing links, wrong destination or changed page skip preload', () => {
  for (const change of [
    g => { g.cards[7].link = g.cards[8].link; },
    g => { g.cards.forEach(c => { c.link = null; }); },
    g => { g.cards[0].link.hostname = 'other.invalid'; },
    g => { g.cards[0].link = { href: 'https://[/watch' }; },
    g => { g.location.search = '?sort=hard'; },
    g => { g.window.scrollY = 250; },
    g => { g.cards.length = 4; },
    g => { g.timeout(); },
  ]) {
    const g = page();
    change(g);
    g.update();
    assert.deepEqual(g.hints, []);
  }
  for (const url of [site + '/spanish/watch', 'https://other.invalid/spanish/browse']) {
    const g = page(null, url);
    g.showImages();
    g.update();
    assert.deepEqual(g.writes, []);
  }
});

test('blocked storage does not interrupt Browse', () => {
  const g = page();
  g.ctx.localStorage = null;
  g.update();
  g.showImages();
  g.update();
  assert.ok(g.stopped());
  assert.deepEqual(g.hints, []);
});
