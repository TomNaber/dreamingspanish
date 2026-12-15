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
function setup({ sidebar = [], main = [], cards = [], toolbar = [], topbar = [], dialog = null } = {}) {
  const all = [...main, ...sidebar, ...cards, ...toolbar, ...topbar, ...(dialog ? dialog.items : [])];
  const root = (items) => ({ querySelectorAll: (selector) => items.filter((el) => el.matches(selector)), getBoundingClientRect: () => ({ left: 0, top: 0, width: 1000, height: 1000, right: 1000, bottom: 1000 }), classList: { contains: () => false }, closest: () => null });
  const dialogRoot = dialog ? { ...root(dialog.items), getBoundingClientRect: () => ({ left: 300, top: 150, width: 420, height: 400, right: 720, bottom: 550 }) } : null;
  context = vm.createContext({
    window: {}, innerWidth: 1024, innerHeight: 768,
    getComputedStyle: () => ({ visibility: 'visible', display: 'block', opacity: '1' }),
    document: {
      activeElement: null,
      getElementById: () => ({}), head: { appendChild() {} },
      querySelector: (selector) => {
        if (selector === 'main,[role="main"]' && main.length) return root(main);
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

test('moving past the email field reaches Create an account without opening the keyboard', () => {
  const label = makeElement('label', { tag: 'LABEL', left: 340, top: 220, width: 100, height: 30 });
  const email = makeElement('email', { tag: 'INPUT', type: 'email', left: 340, top: 260, width: 340, height: 44 });
  const submit = makeElement('submit', { left: 340, top: 320, width: 340, height: 44 });
  const signup = makeElement('Create an account', { left: 340, top: 420, width: 340, height: 44 });
  const ctx = setup({ dialog: { items: [label, email, submit, signup] } });
  ctx.window.__dsTvSelected = label;
  ctx.window.__dsTvSpatialNavigate('down');
  assert.equal(ctx.window.__dsTvSelected, email);
  assert.equal(email.focused, 0);
  ctx.window.__dsTvSpatialNavigate('down');
  assert.equal(ctx.window.__dsTvSelected, submit);
  ctx.window.__dsTvSpatialNavigate('down');
  assert.equal(ctx.document.activeElement, signup);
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

test('Right from sidebar and Down from profile enter page controls, including small and offscreen links', () => {
  const sidebar = [makeElement('Watch', { left: 0, top: 100 }), makeElement('Series', { left: 0, top: 160 })];
  const profile = makeElement('profile', { left: 950, top: 0 });
  const create = makeElement('create', { left: 560, top: 100, height: 15 });
  const settings = makeElement('settings', { left: 400, top: 220, width: 220 });
  const share = makeElement('share', { left: 660, top: 220, width: 220 });
  const achievement = makeElement('achievement', { left: 700, top: 810 });
  let scrolled = false;
  achievement.scrollIntoView = () => { scrolled = true; };
  const { window } = setup({ sidebar, topbar: [profile], main: [create, settings, share, achievement] });
  const move = window.__dsTvSpatialNavigate;
  window.__dsTvSelected = sidebar[1];
  move('right');
  assert.equal(window.__dsTvSelected, create);
  move('up');
  assert.equal(window.__dsTvSelected, profile);
  move('down');
  assert.equal(window.__dsTvSelected, create);
  move('down');
  assert.equal(window.__dsTvSelected, settings);
  move('right');
  assert.equal(window.__dsTvSelected, share);
  move('down');
  assert.equal(window.__dsTvSelected, achievement);
  assert.ok(scrolled);
  move('up');
  move('left');
  move('left');
  assert.equal(window.__dsTvSelected, sidebar[0]);
});

test('long popup lists keep scrolling beyond the viewport and return to the first option', () => {
  const items = Array.from({ length: 60 }, (_, i) => makeElement(String(i), { left: 300, top: 200 + 40 * i }));
  let last;
  for (const item of items) item.scrollIntoView = () => { last = item; };
  const { window } = setup({ dialog: { items } });
  window.__dsTvSelected = items[0];
  for (let i = 1; i < items.length; i++) window.__dsTvSpatialNavigate('down');
  assert.equal(last, items.at(-1));
  for (let i = 1; i < items.length; i++) window.__dsTvSpatialNavigate('up');
  assert.equal(last, items[0]);
});

test('Back uses the dialog close control and restores its opener, or Home for the settings gate', () => {
  const login = makeElement('Log in', { left: 700, top: 10 });
  const { window, document } = setup({ topbar: [login] });
  vm.runInContext(core.slice(core.indexOf('  window.__dsTvHasOpenPopup ='), core.indexOf('  window.__dsTvHideVisiblePlayerControls =')), context);
  const panel = makeElement('dialog', { left: 250, top: 100, width: 400, height: 480 });
  const clicked = [];
  let gated = false;
  panel.matches = (selector) => selector === '[role="dialog"]';
  panel.querySelector = (selector) => !gated && selector.includes('Close modal') ? { click: () => clicked.push('close') } : null;
  panel.querySelectorAll = () => [{ textContent: 'Home', click: () => clicked.push('home') }];
  document.querySelectorAll = (selector) => selector.includes('[role="dialog"]') ? [panel] : [];
  window.__dsTvDialogOpener = login;
  assert.equal(window.__dsTvCloseOpenPopup(), true);
  assert.equal(window.__dsTvSelected, login);
  assert.equal(document.activeElement, login);
  gated = true;
  assert.equal(window.__dsTvCloseOpenPopup(), true);
  assert.deepEqual(clicked, ['close', 'home']);
  assert.equal(window.__dsTvSelected, null);
});

test('popup navigation highlights the visible label of a hidden radio input', () => {
  const label = makeElement('Level 1', { tag: 'LABEL', left: 340, top: 200 });
  const radio = makeElement('radio', { tag: 'INPUT', type: 'radio', left: 0, top: 0, width: 0, height: 0 });
  radio.closest = (selector) => selector === 'label' ? label : null;
  const { window } = setup({ dialog: { items: [radio, label] } });
  window.__dsTvSpatialNavigate('first');
  assert.equal(window.__dsTvSelected, label);
});

test('Back dismisses a nested menu first and preserves the dialog opener', () => {
  const opener = makeElement('More info', { left: 310, top: 180 });
  const toggle = makeElement('Video options', { left: 420, top: 320 });
  const option = makeElement('Share', { left: 420, top: 350 });
  const { window, document } = setup({ main: [opener], dialog: { items: [toggle, option] } });
  vm.runInContext(core.slice(core.indexOf('  window.__dsTvHasOpenPopup ='), core.indexOf('  window.__dsTvHideVisiblePlayerControls =')), context);
  context.KeyboardEvent = class { constructor(type, data) { this.type = type; this.key = data.key; } };
  const dialog = makeElement('dialog', { left: 250, top: 100, width: 400, height: 480 });
  const menu = makeElement('menu', { left: 410, top: 340, width: 140, height: 120 });
  let panels = [dialog, menu];
  dialog.querySelector = () => ({ click: () => { panels = []; } });
  menu.contains = (el) => el === option;
  option.dispatchEvent = (event) => {
    assert.equal(event.key, 'Escape');
    panels = [dialog];
  };
  document.querySelectorAll = (selector) => selector === window.__dsTvPopupSelector ? panels : [];
  document.querySelector = () => toggle;
  window.__dsTvDialogOpener = opener;
  option.focus();
  assert.equal(window.__dsTvCloseOpenPopup(), true);
  assert.equal(window.__dsTvSelected, toggle);
  assert.equal(window.__dsTvOpenPopup(), dialog);
  assert.equal(window.__dsTvCloseOpenPopup(), true);
  assert.equal(window.__dsTvSelected, opener);
  assert.equal(window.__dsTvHasOpenPopup(), false);
});

test('a late selection check repairs detached focus without overriding subsequent navigation', () => {
  const link = makeElement('Library', { tag: 'A', left: 310, top: 180 });
  const title = makeElement('History item', { tag: 'A', left: 420, top: 320 });
  const { window } = setup({ main: [link, title] });
  vm.runInContext(core.slice(core.indexOf('  window.__dsTvHasOpenPopup ='), core.indexOf('  window.__dsTvHideVisiblePlayerControls =')), context);
  window.__dsTvSelected = { isConnected: false };
  window.__dsTvSyncSelection();
  assert.equal(window.__dsTvSelected, link);
  window.__dsTvSpatialNavigate('down');
  title.isConnected = true;
  window.__dsTvSyncSelection();
  assert.equal(window.__dsTvSelected, title);
});

test('menus opening above the trigger start at the first action and skip tiny dismissal helpers', () => {
  const helper = makeElement('Dismiss', { left: 350, top: 200, width: 16, height: 6 });
  const first = makeElement('Download', { left: 350, top: 220 });
  const last = makeElement('Mark as watched', { left: 350, top: 300 });
  const { window } = setup({ dialog: { items: [helper, first, last] } });
  window.__dsTvPointerY = 350;
  window.__dsTvSpatialNavigate('nearest');
  assert.equal(window.__dsTvSelected, first);
  window.__dsTvSpatialNavigate('down');
  assert.equal(window.__dsTvSelected, last);
});

test('Backspace edits text and exits editing on an empty field without closing the login dialog', () => {
  const email = makeElement('email', { tag: 'INPUT', type: 'email', left: 340, top: 260 });
  const dialog = makeElement('dialog', { tag: 'SECTION', left: 300, top: 200 });
  const { window, document } = setup({ dialog: { items: [email] } });
  email.closest = (selector) => selector === '[role="dialog"]' ? dialog : email;
  window.__dsTvSelected = email;
  email.focus();
  let keydown;
  document.addEventListener = (name, fn) => { if (name === 'keydown') keydown = fn; };
  vm.runInContext(core.slice(core.indexOf('  if (!window.__dsTvFilterKeyHandler)'), core.indexOf('  window.__dsTvSpatialNavigate =')), context);
  let prevented = false;
  const event = { key: 'Backspace', target: email, preventDefault() { prevented = true; }, stopPropagation() {} };
  email.value = 'a';
  keydown(event);
  assert.equal(prevented, false);
  assert.equal(document.activeElement, email);
  email.value = '';
  keydown(event);
  assert.equal(prevented, true);
  assert.equal(document.activeElement, dialog);
  assert.equal(window.__dsTvSelected, email);
});

test('range handles use Up and Down for focus and Left and Right for changes', () => {
  const handles = [340, 620].map(left => makeElement('handle', { left, top: 200 }));
  const ctx = setup({ dialog: { items: handles } });
  ctx.KeyboardEvent = class { constructor(type, options) { this.type = type; this.key = options.key; } };
  const events = [];
  for (const handle of handles) {
    const matches = handle.matches;
    handle.matches = selector => selector.includes('[role="slider"]') || matches(selector);
    handle.dispatchEvent = event => { events.push([handle, event.type, event.key]); return false; };
  }
  ctx.window.__dsTvSpatialNavigate('first');
  ctx.window.__dsTvSpatialNavigate('right');
  assert.equal(ctx.window.__dsTvSelected, handles[0]);
  ctx.window.__dsTvSpatialNavigate('down');
  ctx.window.__dsTvSpatialNavigate('left');
  assert.equal(ctx.window.__dsTvSelected, handles[1]);
  assert.deepEqual(events, [
    [handles[0], 'keydown', 'ArrowRight'], [handles[0], 'keyup', 'ArrowRight'],
    [handles[1], 'keydown', 'ArrowLeft'], [handles[1], 'keyup', 'ArrowLeft'],
  ]);
});

test('after a page scroll, the next arrow restores visible card focus in the same column', () => {
  const cards = [[500, -1800], [300, 225], [500, 225]].map(([left, top], index) =>
    makeElement('card' + index, { tag: 'A', left, top, width: 185, height: 200, roots: ['card'] }));
  const { window } = setup({ cards });
  window.__dsTvSelected = cards[0];
  window.__dsTvSpatialNavigate('up');
  assert.equal(window.__dsTvSelected, cards[2]);
});
