import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const core = readFileSync(new URL('../app/src/main/assets/js/ds-tv-core.js', import.meta.url), 'utf8');

// Minimal DOM: each element has a fixed rect, a tag, a set of "roots" it lives under, and an
// optional input type. Selectors are matched loosely by the parts the navigation code uses.
function makeElement(name, { tag = 'BUTTON', left, top, width = 80, height = 32, roots = [], type } = {}) {
  const classes = new Set();
  const el = {
    name, tagName: tag, type, roots, focused: 0, dataset: {},
    getBoundingClientRect: () => ({ left, top, width, height, right: left + width, bottom: top + height }),
    matches(selector) {
      if (selector.includes('[data-testid="watch-video-card"]')) return roots.includes('card');
      const parts = selector.split(',');
      return parts.some((part) => {
        const p = part.trim();
        if (p.startsWith('input')) return tag === 'INPUT' && type !== 'hidden' && !(p.includes(':not([type="' + type + '"])'));
        if (p === 'textarea') return tag === 'TEXTAREA';
        if (p === 'button') return tag === 'BUTTON';
        if (p === 'label') return tag === 'LABEL';
        if (p === 'a[href]') return tag === 'A';
        return false;
      });
    },
    closest(selector) {
      if (selector.includes('.ds-sidebar-area')) return roots.includes('sidebar') ? {} : null;
      if (selector.includes('[data-testid="watch-video-card"]')) return roots.includes('card') ? el : null;
      return null;
    },
    contains: (other) => other === el,
    querySelector: (selector) => (roots.includes('card') && selector.includes('a[') ? el : null),
    querySelectorAll: () => [],
    classList: { add: (v) => classes.add(v), remove: (v) => classes.delete(v), contains: (v) => classes.has(v) },
    focus() { el.focused++; context.document.activeElement = el; },
    href: roots.includes('card') ? 'https://app.dreaming.com/spanish/watch?id=' + name : undefined,
  };
  return el;
}

let context;
function setup({ sidebar = [], cards = [], toolbar = [], topbar = [], dialog = null } = {}) {
  const all = [...sidebar, ...cards, ...toolbar, ...topbar, ...(dialog ? dialog.items : [])];
  const root = (items) => ({ querySelectorAll: (selector) => items.filter((el) => el.matches(selector)), getBoundingClientRect: () => ({ left: 0, top: 0, width: 1000, height: 1000, right: 1000, bottom: 1000 }), classList: { contains: () => false }, closest: () => null });
  const dialogRoot = dialog ? { ...root(dialog.items), getBoundingClientRect: () => ({ left: 300, top: 150, width: 420, height: 400, right: 720, bottom: 550 }) } : null;
  context = vm.createContext({
    window: {}, innerWidth: 1024, innerHeight: 768,
    getComputedStyle: () => ({ visibility: 'visible', display: 'block', opacity: '1' }),
    document: {
      activeElement: null,
      getElementById: () => ({}), head: { appendChild() {} },
      querySelector: (selector) => {
        if (selector === '[data-testid="sidebar"]' && sidebar.length) return root(sidebar);
        if (selector === '[data-testid="top-navbar"]' && sidebar.length) return root(topbar);
        if (selector === '.ds-browse-toolbar') return toolbar.length ? root(toolbar) : null;
        if (selector === '.ds-top-navbar' && !sidebar.length) return topbar.length ? root(topbar) : null;
        return null;
      },
      body: { querySelectorAll: () => [] },
      querySelectorAll: (selector) => {
        if (selector.includes('[data-testid="watch-video-card"]')) return cards;
        if (selector.includes('[role="dialog"]')) return dialogRoot ? [dialogRoot] : [];
        return [];
      },
      contains: (el) => all.includes(el),
      elementFromPoint: () => null,
    },
  });
  vm.runInContext(core.slice(core.indexOf('  window.__dsTvBrowseCards ='), core.indexOf('  window.__dsTvElementAction =')), context);
  vm.runInContext(core.slice(core.indexOf('  window.__dsTvSpatialNavigate ='), core.lastIndexOf('\n})();')), context);
  return context;
}

test('post-click "nearest" keeps focus on a focused text field so the keyboard stays open', () => {
  const label = makeElement('label', { tag: 'LABEL', left: 340, top: 220, width: 100, height: 30 });
  const email = makeElement('email', { tag: 'INPUT', type: 'email', left: 340, top: 260, width: 340, height: 44 });
  const submit = makeElement('submit', { left: 340, top: 320, width: 340, height: 44 });
  const ctx = setup({ dialog: { items: [label, email, submit] } });
  email.focus();
  const before = email.focused;
  const result = ctx.window.__dsTvSpatialNavigate('nearest');
  assert.equal(result, '');
  assert.equal(ctx.document.activeElement, email);
  assert.equal(ctx.window.__dsTvSelected, email);
  assert.equal(label.focused + submit.focused, 0);
  assert.equal(email.focused, before);
});

test('text fields inside a popup are selectable with the remote', () => {
  const label = makeElement('label', { tag: 'LABEL', left: 340, top: 220, width: 100, height: 30 });
  const email = makeElement('email', { tag: 'INPUT', type: 'email', left: 340, top: 260, width: 340, height: 44 });
  const submit = makeElement('submit', { left: 340, top: 320, width: 340, height: 44 });
  const ctx = setup({ dialog: { items: [label, email, submit] } });
  ctx.window.__dsTvSelected = label;
  ctx.window.__dsTvSpatialNavigate('down');
  assert.equal(ctx.window.__dsTvSelected, email);
  ctx.window.__dsTvSpatialNavigate('down');
  assert.equal(ctx.window.__dsTvSelected, submit);
});

test('the top bar (Log in) is reachable above the browse toolbar, and up from videos still lands on the toolbar', () => {
  const cards = [0, 1, 2].map((i) => makeElement('card' + i, { tag: 'A', left: 300 + i * 240, top: 230, width: 200, height: 200, roots: ['card'] }));
  const toolbar = [makeElement('sort', { left: 300, top: 110, width: 120, height: 40 }), makeElement('levels', { left: 440, top: 110, width: 100, height: 40 })];
  const topbar = [makeElement('login', { left: 662, top: 12, width: 76, height: 32 }), makeElement('signup', { left: 747, top: 12, width: 86, height: 32 }), makeElement('profile', { tag: 'A', left: 962, top: 8, width: 40, height: 40 })];
  const ctx = setup({ cards, toolbar, topbar });
  ctx.window.__dsTvSpatialNavigate('first');
  assert.equal(ctx.window.__dsTvSelected, cards[0]);
  ctx.window.__dsTvSpatialNavigate('up');
  assert.ok(toolbar.includes(ctx.window.__dsTvSelected), 'up from videos goes to the browse toolbar');
  ctx.window.__dsTvSpatialNavigate('up');
  assert.equal(ctx.window.__dsTvSelected, topbar[0], 'up from the toolbar reaches Log in');
  ctx.window.__dsTvSpatialNavigate('right');
  assert.equal(ctx.window.__dsTvSelected, topbar[1]);
  ctx.window.__dsTvSpatialNavigate('down');
  assert.ok(toolbar.includes(ctx.window.__dsTvSelected), 'down from the top bar returns to the toolbar');
});

test('Right from the brand and Up from filters target Log in even with other header links', () => {
  const brand = makeElement('brand', { tag: 'A', left: 0, top: 0 });
  const watch = makeElement('watch', { tag: 'A', left: 0, top: 80 });
  watch.textContent = 'Watch';
  const levels = makeElement('levels', { left: 300, top: 100 });
  const progress = makeElement('progress', { tag: 'A', left: 300, top: 0 });
  const login = makeElement('login', { left: 700, top: 0 });
  login.textContent = 'Log in';
  const card = makeElement('card', { tag: 'A', left: 300, top: 220, roots: ['card'] });
  const { window } = setup({ sidebar: [brand, watch], toolbar: [levels], topbar: [progress, login], cards: [card] });
  window.__dsTvSelected = watch;
  window.__dsTvSpatialNavigate('right');
  assert.equal(window.__dsTvSelected, card);
  window.__dsTvSpatialNavigate('left');
  window.__dsTvSpatialNavigate('up');
  assert.equal(window.__dsTvSelected, brand);
  window.__dsTvSpatialNavigate('right');
  assert.equal(window.__dsTvSelected, login);
  window.__dsTvSpatialNavigate('down');
  assert.equal(window.__dsTvSelected, levels);
  window.__dsTvSpatialNavigate('up');
  assert.equal(window.__dsTvSelected, login);
});

for (const name of ['Levels', 'Sort by']) {
  test(`Back dismisses the detached ${name} panel and restores focus to its trigger`, () => {
    const isSort = name === 'Sort by';
    const trigger = makeElement(name, { left: 300, top: 100 });
    const option = makeElement('option', { left: 300, top: 200 });
    const { window, document } = setup({ toolbar: [trigger], dialog: { items: [option] } });
    vm.runInContext(core.slice(core.indexOf('  window.__dsTvHasOpenPopup ='), core.indexOf('  window.__dsTvHideVisiblePlayerControls =')), context);
    const panel = makeElement('popover', { left: 300, top: 150, height: 300 });
    const dialog = {};
    panel.contains = (el) => el === dialog;
    let expanded = true;
    panel.matches = (selector) => selector === '[role="listbox"]' && isSort;
    trigger.getAttribute = (attr) => {
      if (attr === 'aria-haspopup') return isSort ? 'listbox' : 'dialog';
      return attr === 'aria-controls' && !isSort ? ':trigger:' : null;
    };
    trigger.click = () => { expanded = !expanded; };
    document.getElementById = (id) => id === ':trigger:' ? dialog : {};
    document.querySelectorAll = (selector) => {
      if (selector.includes(isSort ? '[role="listbox"]' : '[role="dialog"]') && expanded) return [panel];
      if (selector === '.ds-browse-toolbar [aria-expanded="true"]' && expanded) return [trigger];
      if (selector === '.__ds-tv-selected') return [option];
      return [];
    };
    window.__dsTvSelected = option;
    option.classList.add('__ds-tv-selected');
    assert.equal(window.__dsTvCloseOpenPopup(), true);
    assert.equal(window.__dsTvHasOpenPopup(), false);
    assert.equal(document.activeElement, trigger);
    assert.equal(window.__dsTvSelected, trigger);
    assert.ok(trigger.classList.contains('__ds-tv-selected'));
    assert.ok(!option.classList.contains('__ds-tv-selected'));
    assert.equal(window.__dsTvCloseOpenPopup(), false);

    expanded = true;
    panel.querySelectorAll = () => [option];
    window.__dsTvSelected = option;
    window.__dsTvSpatialNavigate('left');
    assert.equal(expanded, true, 'Left keeps the dropdown open');
    assert.equal(window.__dsTvSelected, option);

    let keydown;
    document.addEventListener = (type, handler) => { if (type === 'keydown') keydown = handler; };
    const query = document.querySelector;
    document.querySelector = (selector) => document.querySelectorAll(selector)[0] || query(selector);
    vm.runInContext(core.slice(core.indexOf('  if (!window.__dsTvFilterKeyHandler)'), core.indexOf('  window.__dsTvSpatialNavigate =')), context);
    const event = { key: 'Backspace', target: option, preventDefault() {}, stopPropagation() {} };
    keydown({ ...event, target: { closest: () => true } });
    assert.equal(expanded, true, 'Backspace still edits text');
    keydown(event);
    assert.equal(expanded, false);
    assert.equal(window.__dsTvSelected, trigger);
  });
}
