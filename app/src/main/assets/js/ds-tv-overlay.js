(() => {
  let panel, timer, feedbackTimer, paused, lastSeek;
  const visible = () => !!panel?.isConnected;
  const menuOpen = () => panel?.parentElement?.querySelector(':scope > .ds-tv-player-quality-menu.show');
  const clock = (seconds) => {
    if (!Number.isFinite(seconds)) return '--:--';
    const n = Math.floor(seconds);
    const pad = (value) => String(value).padStart(2, '0');
    return (n >= 3600 ? Math.floor(n / 3600) + ':' : '') + pad(Math.floor(n / 60) % 60) + ':' + pad(n % 60);
  };
  const setText = (node, text) => { if (node.textContent !== text) node.textContent = text; };

  function hide() {
    clearTimeout(timer);
    clearTimeout(feedbackTimer);
    if (!panel) return false;
    panel.classList.remove('__ds-tv-reveal', '__ds-tv-selection-active');
    panel.querySelector('.ds-tv-feedback').textContent = '';
    if (panel.contains(window.__dsTvSelected)) {
      window.__dsTvSelected.classList.remove('__ds-tv-selected');
      window.__dsTvSelected.blur();
      window.__dsTvSelected = null;
    }
    panel = null;
    return true;
  }

  function arm() {
    clearTimeout(timer);
    if (!paused && !menuOpen()) timer = setTimeout(hide, 5000);
  }

  function refresh() {
    if (!visible()) return;
    const { time, duration, paused: stopped } = window.__dsTvProgress();
    if (paused !== stopped) {
      paused = stopped;
      arm();
    }
    const valid = Number.isFinite(duration) && duration > 0 && Number.isFinite(time);
    const bar = panel.querySelector('.ds-tv-timeline');
    bar.setAttribute('aria-disabled', String(!valid));
    bar.setAttribute('aria-valuemax', valid ? duration : 0);
    bar.setAttribute('aria-valuenow', valid ? time : 0);
    bar.setAttribute('aria-valuetext', clock(time) + ' / ' + clock(duration));
    bar.style.setProperty('--played', (valid ? Math.min(100, Math.max(0, time / duration * 100)) : 0) + '%');
    setText(bar.firstElementChild, clock(time));
    setText(bar.lastElementChild, clock(duration));
    const button = panel.querySelector('button');
    const label = paused ? 'Play' : 'Pause';
    setText(button, label);
    button.setAttribute('aria-label', label);
  }

  function show(controls) {
    if (panel !== controls) hide();
    panel = controls;
    panel.classList.add('__ds-tv-reveal');
    refresh();
    arm();
  }

  function select(target) {
    if (window.__dsTvSelected === target) return;
    window.__dsTvSelected?.classList.remove('__ds-tv-selected');
    window.__dsTvSelected = target;
    target.classList.add('__ds-tv-selected');
    target.focus({ preventScroll: true });
  }

  // The site's countdown can mount after playback ends, even after the
  // fullscreen player has gone away. Only its own action cancels this one
  // transition without changing the saved Autoplay switch.
  function countdown(direction) {
    const cancel = document.querySelector('.ds-watch-page .ds-video-overlay__playing-next [data-overlay-action]');
    if (!cancel || cancel.disabled || !window.__dsTvVisible(cancel) || window.__dsTvOpenPopup()) return false;
    if (panel) hide();
    select(cancel);
    if (direction === 'ok' || direction === 'back') {
      cancel.classList.remove('__ds-tv-selected');
      window.__dsTvSelected = null;
      cancel.click();
    }
    return true;
  }

  function key(direction, held = 0) {
    if (!location.pathname.includes('/watch')) return false;
    if (countdown(direction)) return true;
    const controls = document.querySelector('.ds-watch-page .ds-tv-player-controls');
    if (!controls || window.__dsTvOpenPopup()) return false;
    const current = window.__dsTvSelected;
    if (current?.isConnected && !controls.contains(current) &&
        !document.documentElement.classList.contains('__ds-tv-fullscreen') &&
        current.closest('.ds-sidebar-area,header,nav')) return false;
    // Initial page selection must not reveal the overlay or activate a hidden button.
    if (direction === 'first' || direction === 'nearest') return true;
    const opened = panel === controls;
    show(controls);
    const bar = controls.querySelector('.ds-tv-timeline');
    const buttons = [...controls.querySelectorAll('button')];
    const index = opened ? buttons.indexOf(current) : -1;
    if (direction === 'ok') {
      if (index >= 0) return false; // Preserve native fullscreen and quality action routing.
      select(bar);
      if (opened) window.__dsTvSetPlayback('toggle');
    } else if (direction === 'down') select(bar);
    else if (direction === 'up') select(buttons[Math.max(0, index)]);
    else {
      const sign = direction === 'left' ? -1 : 1;
      if (index >= 0) {
        select(buttons[index + sign] || current);
      } else {
        select(bar);
        const now = Date.now();
        if (held > 0 && now - lastSeek < 250) return true;
        lastSeek = now;
        const step = sign * (held >= 2000 ? 30 : 10);
        if (window.__dsTvSeek(window.__dsTvProgress().time + step)) {
          refresh();
          const feedback = controls.querySelector('.ds-tv-feedback');
          setText(feedback, (sign > 0 ? '+' : '') + step + 's');
          clearTimeout(feedbackTimer);
          feedbackTimer = setTimeout(() => setText(feedback, ''), 850);
        }
      }
    }
    return true;
  }

  window.__dsTvOverlay?.hide();
  window.__dsTvOverlay = { key, show, hide, refresh, visible, select, countdown };
})();
