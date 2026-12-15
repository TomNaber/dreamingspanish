(() => {
  let viewport = document.querySelector('meta[name="viewport"]');
  if (!viewport) { viewport = document.createElement('meta'); viewport.name = 'viewport'; document.head.appendChild(viewport); }
  viewport.setAttribute('content', 'width=1280, initial-scale=1, maximum-scale=1, user-scalable=no');
  const styleId = 'ds-tv-desktop-viewport';
  let s = document.getElementById(styleId);
  if (!s) { s = document.createElement('style'); s.id = styleId; document.head.appendChild(s); }
  // overflow-x:hidden on body also enables vertical scrolling there. During
  // an Up glide that extra scrollbar steals 6px from the grid and rewraps titles.
  s.textContent = 'html{overflow-x:hidden!important;} body{overflow-x:clip!important;touch-action:manipulation!important;}'
    // Google blocks embedded sign-in. Hide the divider and its adjacent Google button.
    + '.ds-sign-in-modal__divider,.ds-sign-in-modal__divider + button{display:none!important;}'
    + '.ds-sign-up-modal__divider,.ds-sign-up-modal__divider + button{display:none!important;}'
    + '.ds-watch-page .ds-watch-page__sections{display:block!important;}'
    + '.ds-watch-page .ds-video-section{width:100%!important;max-width:100%!important;}'
    + '.ds-watch-page .ds-video-section__card-video{width:100%!important;max-width:100%!important;}'
    + '.ds-watch-page .ds-video-section__embed,.ds-watch-page .embed-responsive,.ds-watch-page .ds-shaka-player,.ds-watch-page video{width:100%!important;max-width:100%!important;}'
    + '.ds-watch-page .__ds-tv-has-player .shaka-bottom-controls{opacity:0!important;pointer-events:none!important;}'
    + '.ds-watch-page .ds-youtube-player{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;background:#000!important;}'
    + '.ds-watch-page .embed-responsive.__ds-tv-has-player .ds-video-section__default{display:none!important;}'
    + `
      /* Reserve four title lines without clipping longer titles. The virtual
         list estimates 240px plus the row gap. Account for the extra height
         in that gap so replacing offscreen rows doesn't shift the grid. */
      .ds-browse-page__videos {
        --ds-tv-card-height:275px;
        --ds-tv-extra:calc(var(--ds-tv-card-height) - 240px);
        --video-grid-row-gap:calc(21px + var(--ds-tv-extra));
        padding-bottom:var(--ds-tv-extra);
      }
      .ds-browse-page__videos [data-testid="watch-video-card"] {
        min-height:var(--ds-tv-card-height);
        margin-bottom:calc(-1 * var(--ds-tv-extra));
      }
      /* After the leading spacer keep the first ten rows ready. */
      @supports (contain-intrinsic-height: auto 275px) {
        .ds-browse-page__videos > div > div > div:nth-child(n+12):nth-last-child(-n+14)
          > div > [data-testid="watch-video-card"]:not(:hover,:focus-within) {
          content-visibility:auto;
          contain-intrinsic-height:auto var(--ds-tv-card-height);
        }
      }
      /* The site uses animated WebP images, which cannot be paused like video. */
      :is(.ds-browse-videos__video,.ds-browse-searched-videos__video,[data-testid="watch-video-card"]):not(.__ds-tv-preview)
        :is(.ds-video-thumbnail__preview,[data-testid="video-preview"]) {display:none!important;}
      .ds-watch-page .ds-tv-player-controls {
        position:absolute!important; inset:auto 0 0!important; z-index:2147483002!important;
        display:none!important; align-items:center; flex-wrap:wrap; gap:14px; padding:60px 4% 24px;
        background:linear-gradient(transparent,rgba(0,0,0,.92)); color:white; box-sizing:border-box;
        font:600 18px system-ui,sans-serif; font-variant-numeric:tabular-nums;
      }
      html.__ds-tv-fullscreen .ds-watch-page :is(.ds-tv-player-controls,.ds-tv-player-quality-menu) {
        position:fixed!important;
      }
      html.__ds-tv-fullscreen .ds-watch-page .ds-tv-player-controls {bottom:4vh!important;}
      html.__ds-tv-fullscreen .ds-watch-page .ds-tv-player-quality-menu {bottom:calc(140px + 4vh)!important;}
      .ds-watch-page .ds-tv-player-controls.__ds-tv-reveal {display:flex!important;}
      .ds-tv-player-controls button:first-child {margin-right:auto;}
      .ds-tv-timeline {display:flex; align-items:center; gap:16px; height:40px; flex:0 0 100%; padding:0 8px; box-sizing:border-box;}
      .ds-tv-timeline i {flex:1; height:6px; border-radius:4px; background:#ffffff66;}
      .ds-tv-timeline b {display:block; position:relative; height:100%; width:var(--played); background:#aca4ff; border-radius:4px;}
      .ds-tv-timeline b::after {content:""; position:absolute; right:-8px; top:-5px; background:white; width:16px; height:16px; border-radius:50%;}
      .ds-tv-timeline.__ds-tv-selected i {box-shadow:0 0 0 3px #5145cd;}
      .ds-tv-feedback {position:absolute; left:50%; transform:translateX(-50%); font-size:24px;}
    `
    + '.ds-watch-page .ds-tv-player-controls button,.ds-watch-page .ds-tv-player-quality-menu button{appearance:none!important;border:0!important;border-radius:6px!important;background:rgba(12,16,22,.92)!important;color:white!important;font:600 14px system-ui,sans-serif!important;min-width:44px!important;height:36px!important;padding:0 12px!important;}'
    + '.ds-watch-page .ds-tv-player-quality-menu{position:absolute!important;right:4%!important;bottom:140px!important;max-height:calc(100% - 150px);overflow:auto;z-index:2147483003!important;display:none!important;grid-template-columns:1fr!important;gap:6px!important;background:rgba(12,16,22,.96)!important;padding:8px!important;border-radius:8px!important;opacity:1!important;visibility:visible!important;pointer-events:auto!important;}'
    + '.ds-watch-page .ds-tv-player-quality-menu.show{display:grid!important;opacity:1!important;visibility:visible!important;pointer-events:auto!important;}'
    + '.ds-watch-page .ds-tv-player-quality-menu button.__ds-tv-quality-active{background:#00d084!important;color:#07110c!important;}'
    + 'html.__ds-tv-fullscreen,html.__ds-tv-fullscreen body{overflow:hidden!important;background:#000!important;}'
    + 'html.__ds-tv-fullscreen .ds-top-navbar,html.__ds-tv-fullscreen .ds-sidebar-area,html.__ds-tv-fullscreen .ds-video-section__information,html.__ds-tv-fullscreen .ds-playlist-section{display:none!important;}'
    + 'html.__ds-tv-fullscreen .ds-watch-page,html.__ds-tv-fullscreen .ds-watch-page__sections,html.__ds-tv-fullscreen .ds-video-section,html.__ds-tv-fullscreen .ds-video-section__card-video,html.__ds-tv-fullscreen .ds-video-section__embed,html.__ds-tv-fullscreen .embed-responsive,html.__ds-tv-fullscreen .ds-youtube-player{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;max-width:none!important;margin:0!important;padding:0!important;background:#000!important;z-index:2147483000!important;}'
    + 'html.__ds-tv-fullscreen .ds-video-section__default,html.__ds-tv-fullscreen .ds-video-overlay{display:none!important;}'
    + 'html.__ds-tv-fullscreen .ds-video-overlay:has(.ds-video-overlay__playing-next){display:flex!important;z-index:2147483004!important;}'
    + 'html.__ds-tv-fullscreen .ds-shaka-player,html.__ds-tv-fullscreen iframe,html.__ds-tv-fullscreen video{position:absolute!important;inset:0!important;width:100vw!important;height:100vh!important;max-width:none!important;object-fit:contain!important;background:#000!important;}'
    + 'html.__ds-tv-fullscreen .shaka-controls-container{z-index:2147483001!important;}'
    + '.ds-watch-page .ds-playlist-section,.ds-watch-page .ds-video-section__card-comments,.ds-watch-page .ds-video-section__comments-mobile,.ds-watch-page .ds-video-section__actions,.ds-watch-page .ds-video-section__share-button,.ds-watch-page .ds-video-section__download,.ds-watch-page [class*=comments]{display:none!important;}'
    + '.ds-watch-page .ds-video-section__information,.ds-watch-page .ds-video-section__description{display:block!important;max-width:100%!important;width:100%!important;}';

  window.__dsTvYoutubeCommand = (func, args) => {
    const iframe = document.querySelector('.ds-youtube-player iframe');
    if (!iframe || !iframe.contentWindow) return false;
    let origin = '*'; try { origin = new URL(iframe.src).origin || '*'; } catch (e) {}
    iframe.contentWindow.postMessage(JSON.stringify({ event: 'command', func: func, args: args || [] }), origin);
    return true;
  };

  window.__dsTvVisible = (el) => { if (!el) return false; const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 20 && r.height > 20 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth && s.display !== 'none' && s.visibility !== 'hidden' && s.opacity !== '0'; };

  window.__dsTvShakaQuality = (value) => {
    clearTimeout(window.__dsTvShakaQualityTimer);
    const player = document.querySelector('.ds-shaka-player'); if (!player) return false;
    const page = location.href;
    let attempts = 0;
    let openedQuality = false;
    const label = { default: 'auto', hd1080: '1080', hd720: '720', large: '480', medium: '360', small: '240' }[value || 'default'] || 'auto';
    window.__dsTvRevealPlayerControls && window.__dsTvRevealPlayerControls(player);
    const clickMatch = () => {
      if (location.href !== page || !document.contains(player) || document.querySelector('.ds-shaka-player') !== player) return false;
      attempts++;
      const items = [...player.querySelectorAll('.ds-video-settings-menu__option,.shaka-settings-menu button,.shaka-overflow-menu button')].filter(window.__dsTvVisible);
      const text = (el) => ((el.getAttribute('aria-label') || el.title || el.innerText || el.textContent || '') + '').toLowerCase();
      const direct = items.find((el) => label === 'auto' ? /^\s*auto\b/.test(text(el)) || /\bauto\b/.test(text(el)) : (text(el).includes(label) && /p?\b/.test(text(el))));
      if (direct) { direct.click(); return true; }
      const quality = items.find((el) => /quality|resolution/.test(text(el)));
      if (quality && !openedQuality) { quality.click(); openedQuality = true; }
      if (attempts < 12) window.__dsTvShakaQualityTimer = setTimeout(clickMatch, 140);
      return false;
    };
    player.querySelector('.shaka-video-settings-button')?.click();
    window.__dsTvShakaQualityTimer = setTimeout(clickMatch, 160);
    return true;
  };

  window.__dsTvPlayerAction = (action, value, source) => {
    const sourceHost = source && source.closest && source.closest('.embed-responsive');
    const sourcePlayer = (sourceHost && sourceHost.querySelector('.ds-shaka-player,.ds-youtube-player')) || (source && source.closest && source.closest('.ds-shaka-player,.ds-youtube-player'));
    const player = sourcePlayer || document.querySelector('.ds-shaka-player,.ds-youtube-player');
    const host = (player && player.closest && player.closest('.embed-responsive')) || player;
    if (action === 'fullscreen') return true;
    if (action === 'quality' || action === 'set-quality') {
      const menu = host?.querySelector(':scope > .ds-tv-player-quality-menu');
      const controls = host?.querySelector(':scope > .ds-tv-player-controls');
      if (!menu || !controls) return false;
      const open = action === 'quality' && !menu.classList.contains('show');
      menu.classList.toggle('show', open);
      window.__dsTvOverlay.show(controls);
      window.__dsTvOverlay.select(open ? (menu.querySelector('.__ds-tv-quality-active') || menu.querySelector('button')) :
        controls.querySelector('[data-ds-tv-player-action="quality"]'));
      if (action === 'quality') return true;
      const quality = value || 'default';
      menu.querySelectorAll('button').forEach(button =>
        button.classList.toggle('__ds-tv-quality-active', button.dataset.dsTvPlayerValue === quality));
      if (player.classList.contains('ds-youtube-player')) {
        window.__dsTvYoutubeCommand('setPlaybackQuality', [quality]);
        return window.__dsTvYoutubeCommand('setPlaybackQualityRange', [quality]);
      }
      return window.__dsTvShakaQuality(quality);
    }
    if (action === 'pause') { const v = player?.querySelector('video') || document.querySelector('.ds-watch-page video'); if (v) { v.pause && v.pause(); return true; } window.__dsTvYoutubePaused = true; return window.__dsTvYoutubeCommand && window.__dsTvYoutubeCommand('pauseVideo', []); }
    if (action === 'play') { const v = player?.querySelector('video') || document.querySelector('.ds-watch-page video'); if (v) { v.play && v.play(); return true; } window.__dsTvYoutubePaused = false; return window.__dsTvYoutubeCommand && window.__dsTvYoutubeCommand('playVideo', []); }
    if (action === 'play-pause') { const v = player?.querySelector('video') || document.querySelector('.ds-watch-page video'); if (v) { if (v.paused) { v.play && v.play(); } else { v.pause && v.pause(); } return true; } window.__dsTvYoutubePaused = !window.__dsTvYoutubePaused; return window.__dsTvYoutubeCommand && window.__dsTvYoutubeCommand(window.__dsTvYoutubePaused ? 'pauseVideo' : 'playVideo', []); }
    return false;
  };

  const playerSelector = '.ds-shaka-player,.ds-youtube-player';
  const ensurePlayerControls = (root) => {
    const players = [...root.querySelectorAll(playerSelector)];
    if (root.matches?.(playerSelector)) players.unshift(root);
    players.forEach((player) => {
      if (!player.closest('.ds-watch-page')) return;
      const host = player.closest('.embed-responsive') || player;
      host.classList.add('__ds-tv-has-player');
      const oldControls = host.querySelector(':scope > .ds-tv-player-controls');
      const oldMenu = host.querySelector(':scope > .ds-tv-player-quality-menu');
      if (oldControls && oldMenu) return;
      oldControls?.remove();
      oldMenu?.remove();
      const controls = document.createElement('div'); controls.className = 'ds-tv-player-controls';
      const makeButton = (text, action, value) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.setAttribute('aria-label', text); b.dataset.dsTvPlayerAction = action; if (value) b.dataset.dsTvPlayerValue = value; return b; };
      controls.appendChild(makeButton('Play/Pause', 'play-pause'));
      controls.appendChild(makeButton('Quality', 'quality'));
      controls.appendChild(makeButton('Fullscreen', 'fullscreen'));
      const bar = document.createElement('div');
      bar.className = 'ds-tv-timeline';
      bar.tabIndex = 0;
      bar.setAttribute('role', 'slider');
      bar.setAttribute('aria-label', 'Playback position');
      bar.innerHTML = '<span></span><i><b></b></i><span></span>';
      const feedback = document.createElement('span');
      feedback.className = 'ds-tv-feedback';
      controls.append(feedback, bar);
      const menu = document.createElement('div'); menu.className = 'ds-tv-player-quality-menu';
      [['Auto', 'default'], ['1080p', 'hd1080'], ['720p', 'hd720'], ['480p', 'large'], ['360p', 'medium'], ['240p', 'small']].forEach(([text, value]) => menu.appendChild(makeButton(text, 'set-quality', value)));
      host.appendChild(controls); host.appendChild(menu);
    });
  };
  if (location.pathname.includes('/watch')) ensurePlayerControls(document);
  clearInterval(window.__dsTvEnsurePlayerControlsInterval);
  window.__dsTvPlayerControlsObserver && window.__dsTvPlayerControlsObserver.disconnect && window.__dsTvPlayerControlsObserver.disconnect();
  cancelAnimationFrame(window.__dsTvPlayerControlsFrame);
  const pendingRoots = new Set();
  const queueControls = (root) => {
    pendingRoots.add(root);
    if (window.__dsTvPlayerControlsFrame) return;
    window.__dsTvPlayerControlsFrame = requestAnimationFrame(() => {
      window.__dsTvPlayerControlsFrame = null;
      for (const root of pendingRoots) if (document.contains(root)) ensurePlayerControls(root);
      pendingRoots.clear();
    });
  };
  window.__dsTvPlayerControlsFrame = null;
  window.__dsTvPlayerControlsObserver = new MutationObserver((records) => {
    if (!location.pathname.includes('/watch')) return;
    for (const record of records) {
      for (const node of record.addedNodes) {
        if (node.nodeType === 1 && (node.matches(playerSelector) || node.querySelector(playerSelector))) queueControls(node);
      }
      if (record.target.matches?.('.embed-responsive') && [...record.removedNodes].some((node) =>
        node.nodeType === 1 && node.matches('.ds-tv-player-controls,.ds-tv-player-quality-menu'))) queueControls(record.target);
    }
  });
  window.__dsTvPlayerControlsObserver.observe(document.body, { childList: true, subtree: true });

  window.__dsTvRevealPlayerControls = (el) => {
    const host = el?.closest('.embed-responsive') || document.querySelector('.ds-watch-page .embed-responsive');
    const controls = host?.querySelector(':scope > .ds-tv-player-controls');
    if (controls) window.__dsTvOverlay.show(controls);
  };

  window.__dsTvEnterTvFullscreen = function (expectedPage) {
    if (expectedPage && location.href.split('#')[0] !== expectedPage.split('#')[0]) return false;
    if (!location.href.includes('/watch')) return false;
    const player = (document.querySelector('.ds-shaka-player,.ds-youtube-player,video')?.closest('.embed-responsive')) || document.querySelector('.embed-responsive') || document.querySelector('.ds-video-section__embed');
    if (!player) return false;
    document.documentElement.classList.add('__ds-tv-fullscreen');
    window.scrollTo(0, 0);
    window.__dsTvOverlay?.hide();
    return true;
  };

  window.__dsTvExitTvFullscreen = function () {
    document.documentElement.classList.remove('__ds-tv-fullscreen');
    if (document.fullscreenElement && document.exitFullscreen) { document.exitFullscreen().catch(() => {}); }
    document.querySelector('.ds-tv-player-quality-menu')?.classList.remove('show');
    window.__dsTvOverlay.hide();
    return true;
  };

  window.__dsTvExitFullScreenVideoCleanup = function () {
    document.documentElement.classList.remove('__ds-tv-fullscreen');
    if (document.fullscreenElement && document.exitFullscreen) { document.exitFullscreen().catch(() => {}); }
    document.querySelector('.ds-tv-player-quality-menu')?.classList.remove('show');
    window.__dsTvOverlay.hide();
    const iframe = document.querySelector('.ds-youtube-player iframe');
    if (iframe && iframe.contentWindow) { window.__dsTvYoutubePaused = true; iframe.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'pauseVideo', args: [] }), 'https://www.youtube.com'); }
    return true;
  };

  window.__dsTvSetPlayback = function (action) {
    const v = document.querySelector('.ds-watch-page video');
    if (v) {
      if (action === 'toggle') {
        if (v.paused) { v.play && v.play(); } else { v.pause && v.pause(); }
      } else if (action === 'play') {
        v.play && v.play();
      } else {
        v.pause && v.pause();
      }
      return true;
    }
    if (window.__dsTvPlayerAction) return window.__dsTvPlayerAction(action === 'toggle' ? 'play-pause' : action);
    const iframe = document.querySelector('.ds-youtube-player iframe');
    if (!iframe || !iframe.contentWindow) return false;
    const paused = action === 'toggle' ? !window.__dsTvYoutubePaused : action === 'pause';
    window.__dsTvYoutubePaused = paused;
    iframe.contentWindow.postMessage(JSON.stringify({ event: 'command', func: paused ? 'pauseVideo' : 'playVideo', args: [] }), 'https://www.youtube.com');
    return true;
  };

  window.__dsTvClearStorage = function () {
    try { localStorage.clear(); sessionStorage.clear(); } catch (e) {}
  };

  window.__dsTvPointerAction = function (nativeX, nativeY, viewWidth, viewHeight, action) {
    const x = nativeX * window.innerWidth / viewWidth;
    const y = nativeY * window.innerHeight / viewHeight;
    const el = document.elementFromPoint(x, y);
    if (!el) return;
    window.__dsTvPointerX = x;
    window.__dsTvPointerY = y;
    if (action === 'click' && el.closest?.('.ds-video-overlay__playing-next [data-overlay-action]') &&
        window.__dsTvOverlay?.countdown('ok')) return '';
    const bar = el.closest?.('.ds-tv-timeline');
    if (bar && action === 'click') {
      const track = bar.querySelector('i').getBoundingClientRect();
      window.__dsTvSeek((x - track.left) / track.width * window.__dsTvProgress().duration);
      window.__dsTvOverlay.show(bar.parentElement);
      return '';
    }
    if (action === 'click' && el.closest?.('.ds-watch-page .embed-responsive') &&
        !el.closest('.ds-tv-player-controls,.ds-tv-player-quality-menu,.ds-video-overlay')) {
      window.__dsTvOverlay.key('ok');
      return '';
    }
    return window.__dsTvElementAction(el, action);
  };

  window.__dsTvSelectedElementAction = function (action) {
    if (action === 'click' && window.__dsTvOverlay?.key('ok')) return '';
    const selected = window.__dsTvSelected;
    if (selected?.isConnected === false) return window.__dsTvSpatialNavigate('first');
    const base = selected || document.elementFromPoint(window.__dsTvPointerX || window.innerWidth / 2, window.__dsTvPointerY || window.innerHeight / 2);
    return window.__dsTvElementAction(base, action);
  };

  window.__dsTvBrowseCards = {
    selector: '.ds-browse-videos__video,.ds-browse-searched-videos__video,[data-testid="watch-video-card"]',
    link(card) {
      if (!card || !card.matches?.(this.selector)) return null;
      return card.querySelector('a[data-testid="video-card-title"][href],a[href*="/watch"]')
        || card.querySelector('a[href]');
    },
    all() {
      return [...new Set(document.querySelectorAll(this.selector))].filter((card) => this.link(card));
    },
  };

  window.__dsTvPopupSelector = '[data-testid="search-panel"],.dropdown-menu.show,.ds-form-dropdown__menu.show,[role="listbox"],[role="menu"],[role="dialog"],.ds-select-menu,.ds-popover,[class*="popover"],.ds-video-settings-menu,.ds-tv-player-quality-menu.show';
  window.__dsTvOpenPopup = function (visible = window.__dsTvPopupVisible) {
    // The site appends a menu opened from a dialog after that dialog. Keep
    // the outer wrapper for each panel so its trigger can still be resolved.
    let panel = null;
    for (const el of document.querySelectorAll(window.__dsTvPopupSelector)) {
      if (panel?.contains(el) || el.closest('.ds-sidebar-area') || el.classList.contains('ds-browse-menu')) continue;
      if (visible(el)) panel = el;
    }
    return panel;
  };
  window.__dsTvPopupVisible = function (el) {
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    return r.width > 1 && r.height > 1 && r.bottom > 0 && r.top < innerHeight &&
      r.right > 0 && r.left < innerWidth && s.display !== 'none' && s.visibility !== 'hidden' && s.opacity !== '0';
  };

  window.__dsTvElementAction = function (base, action) {
    if (!base) return '';
    if (action === 'click') {
      window.__dsTvScroll?.flush();
      window.__dsTvPreview?.stop();
    }
    const isPopupItem = base.closest && base.closest(window.__dsTvPopupSelector);
    const commentsCard = base.closest && base.closest('.ds-video-section__card-comments');
    const card = base.closest && base.closest(window.__dsTvBrowseCards.selector);
    const cardLink = window.__dsTvBrowseCards.link(card);
    const nestedControl = base !== card && base.closest?.('button,[role="button"],input,select,textarea');
    const target = (commentsCard || isPopupItem) ? base : (cardLink && !nestedControl ? cardLink : (window.__dsTvClickTarget ? window.__dsTvClickTarget(base) : base));
    const videoCard = !!cardLink && target === cardLink;
    const playerAction = target.dataset && target.dataset.dsTvPlayerAction;
    const playerValue = target.dataset && target.dataset.dsTvPlayerValue;
    const label = ((target.getAttribute && target.getAttribute('aria-label')) || target.title || target.innerText || target.textContent || '').trim();
    const fullscreenButton = playerAction === 'fullscreen' || !!(target.closest && target.closest('.shaka-fullscreen-button')) || /\b(full screen|fullscreen)\b/i.test(label);
    const playPauseButton = !target.href && (playerAction === 'play-pause' || playerAction === 'play' || playerAction === 'pause' || !!(target.closest && target.closest('.shaka-play-button')) || /\b(play|pause)\b/i.test(label));
    // Dispatch to the site's link, but keep the one focus ring on the card.
    const focusTarget = videoCard ? card : target;
    focusTarget.focus?.({ preventScroll: true });
    if (action === 'click') {
      if (videoCard && window.location?.pathname === '/spanish/browse') {
        window.__dsTvReturnCard = { page: window.location.href, href: target.href };
      }
      if (!isPopupItem) window.__dsTvDialogOpener = focusTarget;
      if (isPopupItem && target.getAttribute?.('aria-label') === 'Close modal') {
        window.__dsTvCloseOpenPopup();
        return '';
      }
      if (fullscreenButton) {
        // handled natively by MainActivity via the FULLSCREEN| marker in the return value
      } else if (playerAction) {
        window.__dsTvPlayerAction && window.__dsTvPlayerAction(playerAction, playerValue, target);
      } else if (playPauseButton) {
        const v = document.querySelector('.ds-watch-page video');
        if (v) {
          if (v.paused) { v.play && v.play(); } else { v.pause && v.pause(); }
        } else {
          ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'].forEach((type) => target.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, clientX: window.__dsTvPointerX || 0, clientY: window.__dsTvPointerY || 0, view: window })));
        }
      } else {
        ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'].forEach((type) => target.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, clientX: window.__dsTvPointerX || 0, clientY: window.__dsTvPointerY || 0, view: window })));
      }
    }
    const r = focusTarget.getBoundingClientRect();
    const videoUrl = videoCard ? (target.href || target.querySelector('a[href]')?.href || '') : '';
    return (fullscreenButton && action === 'click' ? 'FULLSCREEN|' : '') + (videoCard && action === 'click' ? 'VIDEO_CARD|' + encodeURIComponent(videoUrl) + '|' : '') + Math.round(r.left + r.width / 2) + ',' + Math.round(r.top + r.height / 2) + ',' + innerWidth + ',' + innerHeight;
  };

  window.__dsTvHasOpenPopup = function () {
    return !!window.__dsTvOpenPopup();
  };

  // Recheck after a client-side navigation or a dialog's opening animation.
  // Never move a selection the viewer has already made on the new screen.
  window.__dsTvSyncSelection = function () {
    const current = window.__dsTvSelected;
    const popup = window.__dsTvOpenPopup();
    if (popup) {
      window.__dsTvPreview?.stop();
      if (!current || !popup.contains(current)) return window.__dsTvSpatialNavigate('nearest');
    } else if (!current?.isConnected && !window.__dsTvPendingElement && !document.querySelector('.ds-watch-page')) {
      return window.__dsTvSpatialNavigate('first');
    }
    return '';
  };

  window.__dsTvCloseOpenPopup = function () {
    const popup = window.__dsTvOpenPopup();
    if (!popup) {
      if (window.__dsTvOverlay?.countdown?.('back')) return true;
      // An empty language list can own focus without having a visible box.
      const list = document.activeElement;
      if (!list?.matches?.('[role="listbox"][data-empty="true"]')) return false;
      list.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true, cancelable: true }));
      return true;
    }
    const restore = (target) => {
      document.querySelectorAll('.__ds-tv-selected').forEach((el) => el.classList.remove('__ds-tv-selected'));
      window.__dsTvSelected = target && document.contains(target) ? target : null;
      if (!window.__dsTvSelected) return;
      target.classList.add('__ds-tv-selected');
      target.focus({ preventScroll: true });
      const r = target.getBoundingClientRect();
      window.__dsTvPreferredX = window.__dsTvPointerX = r.left + r.width / 2;
      window.__dsTvPreferredY = window.__dsTvPointerY = r.top + r.height / 2;
    };
    if (popup.classList.contains('ds-tv-player-quality-menu')) {
      popup.classList.remove('show');
      // The menu and controls are siblings, including on players without an embed wrapper.
      const controls = popup.parentElement.querySelector(':scope > .ds-tv-player-controls');
      const toggle = controls?.querySelector('[data-ds-tv-player-action="quality"]');
      document.querySelectorAll('.ds-tv-player-controls.__ds-tv-selection-active').forEach((el) => el.classList.remove('__ds-tv-selection-active'));
      restore(toggle);
      if (toggle) window.__dsTvOverlay.show(controls);
      return true;
    }
    // Filter panels are rendered under body, outside the toolbar that opened them.
    const filterToggle = [...document.querySelectorAll('.ds-browse-toolbar [aria-expanded="true"]')]
      .find((button) => {
        const id = button.getAttribute('aria-controls');
        if (id) return popup.contains(document.getElementById(id));
        // Sort by exposes only aria-haspopup, with no link to its detached listbox.
        return button.getAttribute('aria-haspopup') === 'listbox' &&
          (popup.matches('[role="listbox"]') || popup.querySelector('[role="listbox"]'));
      });
    const toggle = filterToggle ||
      popup.closest('.dropdown,.ds-form-dropdown')?.querySelector('button,.dropdown-toggle,[role="button"]') ||
      popup.closest('.ds-shaka-player,.ds-youtube-player')?.querySelector('[data-ds-tv-player-action="quality"]') ||
      popup.closest('.ds-shaka-player')?.querySelector('.shaka-video-settings-button');
    if (toggle) {
      toggle.click();
      restore(toggle);
      return true;
    }

    // Some dialogs have a close button, while the settings login gate offers Home.
    const close = popup.querySelector('[aria-label="Close modal"],[aria-label="Close"]');
    const home = !close && popup.matches('[role="dialog"]') &&
      [...popup.querySelectorAll('a,button')].find((el) => el.textContent.trim() === 'Home');
    if (close || home) {
      (close || home).click();
      restore(close ? window.__dsTvDialogOpener : null);
      window.__dsTvDialogOpener = null;
      return true;
    }

    // React Aria handles Escape inside the focused overlay, not on document.
    const active = document.activeElement;
    const source = active && popup.contains(active) ? active : popup;
    const opener = document.querySelector('[aria-haspopup][aria-expanded="true"]') || window.__dsTvDialogOpener;
    source.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true, cancelable: true }));
    restore(opener);
    return true;
  };

  window.__dsTvHideVisiblePlayerControls = () => window.__dsTvOverlay.hide();

  // The emulator can forward Backspace as a text-editing key instead of Android Back.
  if (!window.__dsTvFilterKeyHandler) {
    window.__dsTvFilterKeyHandler = (event) => {
      if (event.key !== 'Backspace' || event.repeat || event.isComposing) return;
      const field = event.target.closest('input,textarea,select');
      if (event.target.isContentEditable) return;
      if (field) {
        // Leave ordinary deletion alone. On an empty field exit editing
        // without dismissing the dialog or losing the selected field.
        if (field.value !== '' || field.tagName !== 'INPUT') return;
        const dialog = field.closest('[role="dialog"]');
        if (!dialog) return;
        dialog.focus({ preventScroll: true });
        if (document.activeElement === field) field.blur();
      } else if (!window.__dsTvCloseOpenPopup()) return;
      event.preventDefault();
      event.stopPropagation();
    };
    document.addEventListener('keydown', window.__dsTvFilterKeyHandler, true);
  }

  window.__dsTvSpatialNavigate = function (direction, held) {
    // Android may repeat a single physical press. Only suppress repeats on
    // Browse cards, before touching the in-progress animation.
    const vertical = direction === 'up' || direction === 'down';
    const inGrid = vertical && window.__dsTvSelected?.closest?.('.ds-browse-page__videos');
    if (held > 0 && inGrid && !window.__dsTvOpenPopup()) return '';
    const carry = window.__dsTvScroll?.stopMotion();
    const interactive = 'a[href],button,[role="button"],[onclick],input:not([type="hidden"]),textarea,select,video,[tabindex]:not([tabindex="-1"])';
    // After a click, MainActivity asks for the nearest popup item. If that click focused a text
    // field (e.g. the login email), moving focus away would close the on-screen keyboard.
    const active = document.activeElement;
    if (direction === 'nearest' && !window.__dsTvPendingElement && active && active.matches && active.matches('input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]):not([type="button"]):not([type="submit"]),textarea,[contenteditable=""],[contenteditable="true"]')) {
      document.querySelectorAll('.__ds-tv-selected').forEach((el) => el.classList.remove('__ds-tv-selected'));
      window.__dsTvSelected = active;
      return '';
    }
    const selStyleId = 'ds-tv-selection-style';
    if (!document.getElementById(selStyleId)) {
      const ss = document.createElement('style');
      ss.id = selStyleId;
      ss.textContent = `
        .__ds-tv-selected {
          outline: 4px solid #5145cd !important;
          outline-offset: 2px !important;
          box-shadow: 0 0 0 2px white, 0 5px 14px #23185738 !important;
          border-radius: 9px !important;
          scroll-margin: 12px;
        }
        /* Keep the ring inside clipped rows and tightly packed menus. */
        :is(.ds-sidebar-area, [data-testid="sidebar"], [data-testid="series-catalog-card"],
            [data-testid="browse-filter-panel"], .ds-tv-player-quality-menu) .__ds-tv-selected {
          outline-offset: -5px !important;
          box-shadow: none !important;
        }
        :is(.ds-sidebar-area, [data-testid="sidebar"]) .__ds-tv-selected {
          background-color: #efedff !important;
        }
        :is(${window.__dsTvBrowseCards.selector}).__ds-tv-selected,
        :is(${window.__dsTvBrowseCards.selector}):hover {
          scale: none !important;
          transition: none !important;
          box-shadow: 0 0 0 2px white !important;
        }
        /* WebView can focus the nested link when a new page becomes visible. */
        :is(${window.__dsTvBrowseCards.selector}).__ds-tv-selected
          :is(a[data-testid="video-card-title"],a[href*="/watch"]):focus {
          outline: none !important;
          box-shadow: none !important;
        }
      `;
      document.head.appendChild(ss);
    }
    if (window.__dsTvOverlay?.key(direction, held)) return '';
    // Layout snapshots live for one key action only; scrolling starts a new snapshot.
    const rectangles = new Map();
    const styles = new Map();
    const rect = (el) => {
      if (!rectangles.has(el)) rectangles.set(el, el.getBoundingClientRect());
      return rectangles.get(el);
    };
    const computedStyle = (el) => {
      if (!styles.has(el)) styles.set(el, getComputedStyle(el));
      return styles.get(el);
    };
    // Keep off-screen controls in scrollable lists. The old viewport cutoff
    // left the D-pad stranded at the last item inside the screen rectangle.
    const rendered = (el) => {
      const r = rect(el);
      const cs = computedStyle(el);
      return r.width >= 10 && r.height >= 10 && !el.disabled &&
        cs.visibility !== 'hidden' && cs.display !== 'none' && cs.opacity !== '0';
    };
    const isVisible = (el) => {
      const r = rect(el);
      return r.bottom > 8 && r.right > 8 && r.top < innerHeight - 8 && r.left < innerWidth - 8 && rendered(el);
    };
    const fullyVisible = (el) => { const r = rect(el); return r.top >= 155 && r.bottom <= innerHeight - 12 && r.left >= 0 && r.right <= innerWidth; };
    const center = (el) => { const r = rect(el); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }; };
    const clickable = (el) => { const videoLink = window.__dsTvBrowseCards.link(el); if (videoLink) return videoLink; if (el.matches && el.matches(interactive)) return el; const inner = el.querySelector && el.querySelector(interactive); if (inner) return inner; return el.closest && el.closest(interactive) || el; };
    window.__dsTvClickTarget = clickable;
    const menuRoot = document.querySelector('.ds-sidebar-area') || document.querySelector('[data-testid="sidebar"]') || document.querySelector('nav,aside,[role="navigation"]') || document.body;
    const blockedByMenu = (el) => { const p = center(el); const top = document.elementFromPoint(p.x, p.y); return top && top.closest && top.closest('nav,aside,[role="navigation"],header') && !el.contains(top); };
    const allVideos = window.__dsTvPreview?.cards() || window.__dsTvBrowseCards.all();
    const popupRoot = window.__dsTvOpenPopup(isVisible);
    // A cold Browse load can render the header seconds before its first row.
    // Retry an automatic selection only until the viewer moves focus.
    window.__dsTvWaitingForCards = direction === 'first' && !popupRoot &&
      !allVideos.length && window.location?.pathname === '/spanish/browse';
    const candidates = window.__dsTvPreview?.candidates() || allVideos;
    const selectCard = (next, point) => {
      if (selected !== next) selected?.classList?.remove('__ds-tv-selected');
      if (direction === 'left' || direction === 'right') window.__dsTvScroll?.defer();
      window.__dsTvPreview?.focus(next);
      window.__dsTvSelected = next;
      next.classList.add('__ds-tv-selected');
      // Give the div real focus too, so the previous button loses its ring.
      if (next.tabIndex < 0 && !next.hasAttribute?.('tabindex')) next.tabIndex = -1;
      next.focus?.({ preventScroll: true });
      window.__dsTvPreferredX = window.__dsTvPointerX = point.x;
      window.__dsTvPreferredY = window.__dsTvPointerY = point.y;
      return Math.round(point.x) + ',' + Math.round(point.y) + ',' + innerWidth + ',' + innerHeight;
    };
    const selected = window.__dsTvSelected;
    // Keep focus on the next row in the same key action. A delayed "nearest"
    // callback can otherwise undo a later key while the WebView is busy.
    if (!popupRoot && vertical &&
        selected && allVideos.includes(selected) && isVisible(selected)) {
      const sign = direction === 'down' ? 1 : -1;
      const from = rect(selected);
      const x = center(selected).x;
      let rowTop, neighbor, distance = Infinity;
      // Cards are in reading order. Include the row just outside the viewport.
      for (let i = allVideos.indexOf(selected) + sign; allVideos[i]; i += sign) {
        const card = allVideos[i];
        const r = rect(card);
        if (sign * (r.top - from.top) < 30 || !rendered(card)) continue;
        if (rowTop === undefined) rowTop = r.top;
        if (Math.abs(r.top - rowTop) > 30) break;
        const dx = Math.abs(center(card).x - x);
        if (dx < distance) { neighbor = card; distance = dx; }
        if (dx < 1) break;
      }
      if (neighbor) {
        if (inGrid || !fullyVisible(neighbor)) {
          const delta = rect(neighbor).top - from.top;
          if (window.__dsTvScroll) window.__dsTvScroll.move(neighbor, delta, allVideos, rect, carry);
          else window.scrollBy({ top: delta, behavior: 'instant' });
          rectangles.delete(neighbor);
        }
        return selectCard(neighbor, center(neighbor));
      }
    }
    if (direction === 'up' || direction === 'down') window.__dsTvScroll?.flush();
    // In a regular grid one hit test is enough to find a horizontal neighbor.
    // Fall through at row edges, during scrolling, or when another element overlaps.
    if (!popupRoot && (direction === 'left' || direction === 'right') && selected &&
        candidates.includes(selected) && isVisible(selected)) {
      const from = center(selected);
      const sign = direction === 'right' ? 1 : -1;
      const hit = document.elementFromPoint(from.x + sign * from.w, from.y);
      const neighbor = hit?.closest?.(window.__dsTvBrowseCards.selector);
      if (neighbor && candidates.includes(neighbor) && isVisible(neighbor)) {
        const to = center(neighbor);
        if (Math.abs(to.y - from.y) < 30 && (to.x - from.x) * sign > 10) {
          return selectCard(neighbor, to);
        }
      }
    }
    const videoItems = candidates.filter((el) => isVisible(el) && !blockedByMenu(el)).sort((a, b) => { const ar = rect(a); const br = rect(b); return ar.top - br.top || ar.left - br.left; });
    const watchRoot = document.querySelector('.ds-watch-page');
    const watchSelector = '[data-ds-tv-player-action],.ds-video-settings-menu__option';
    const labelOf = (el) => (((el && el.getAttribute && el.getAttribute('aria-label')) || (el && el.title) || (el && el.innerText) || (el && el.textContent) || '') + '').trim();
    const playerControlVisible = (el) => { const r = rect(el); const cs = computedStyle(el); return r.width > 20 && r.height > 20 && r.bottom > 8 && r.right > 8 && r.top < innerHeight - 8 && r.left < innerWidth - 8 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
    const isWantedPlayerControl = (el) => { const label = labelOf(el); return !!(el.matches && el.matches('[data-ds-tv-player-action],.shaka-play-button,.shaka-video-settings-button,.shaka-fullscreen-button,.ds-video-settings-menu__option')) || /^(play\/pause|play|pause|video settings|settings|quality|full screen|fullscreen)$/i.test(label) || /\b(quality|resolution)\b/i.test(label) || /^(auto|1080p?|720p?|480p?|360p?|240p?)$/i.test(label); };
    const isBlockedPlayerControl = (el) => { const label = labelOf(el); return !!(el.matches && el.matches('.shaka-skip-button,.shaka-mute-button,.shaka-current-time,.shaka-volume-bar,.shaka-seek-bar')) || /\b(next video|skip|mute|volume|share|download|comments?)\b/i.test(label); };
    const watchItems = watchRoot ? [...new Set([...watchRoot.querySelectorAll(watchSelector)].map(clickable))].filter((el) => playerControlVisible(el) && isWantedPlayerControl(el) && !isBlockedPlayerControl(el) && !el.closest('.ds-sidebar-area')).sort((a, b) => { const ar = rect(a); const br = rect(b); return ar.top - br.top || ar.left - br.left; }) : [];
    const toolbarRoot = document.querySelector('.ds-browse-toolbar');
    const browseToolbarItems = toolbarRoot ? [...new Set([...toolbarRoot.querySelectorAll('button,[role="button"],a[href],input:not([type="hidden"]),[tabindex]:not([tabindex="-1"])')].map(clickable))].filter(isVisible).sort((a, b) => rect(a).left - rect(b).left) : [];
    // The site's top bar holds Log in / Sign up (when logged out) and the profile link.
    const topbarRoot = document.querySelector('[data-testid="top-navbar"]') || document.querySelector('.ds-top-navbar');
    const topbarItems = topbarRoot ? [...new Set([...topbarRoot.querySelectorAll('button,[role="button"],a[href]')].map(clickable))].filter((el) => isVisible(el) && !el.closest('.ds-sidebar-area') && !browseToolbarItems.includes(el)).sort((a, b) => rect(a).left - rect(b).left) : [];
    const login = topbarItems.find((el) => /^log in$/i.test((el.textContent || '').trim()));
    const toolbarItems = [...browseToolbarItems, ...topbarItems];
    const menuItems = [...new Set([...menuRoot.querySelectorAll('a[href],button,[role="button"],[tabindex]:not([tabindex="-1"])')].map(clickable))].filter(isVisible).sort((a, b) => rect(a).top - rect(b).top);
    const popupSelector = '[data-ds-tv-player-action],.dropdown-item,.ds-form-dropdown__item,.ds-video-settings-menu__option,button,[role="button"],[role="option"],[role="menuitem"],a[href],input:not([type="hidden"]),textarea,select,[tabindex]:not([tabindex="-1"])';
    const popupTarget = (el) => {
      // The starting level cards use visually hidden radio inputs inside labels.
      if (el.tagName === 'INPUT' && (el.type === 'radio' || el.type === 'checkbox')) {
        return el.closest('label') || el;
      }
      return el.classList.contains('dropdown-item') ? el : clickable(el);
    };
    const popupItems = popupRoot ? [...new Set([...popupRoot.querySelectorAll(popupSelector)].map(popupTarget))]
      .filter((el) => rendered(el) && !el.closest('[aria-hidden="true"],[aria-disabled="true"]') &&
        !el.matches('[role="listbox"],[role="menu"],[aria-label="Dismiss"]'))
      .sort((a, b) => rect(a).top - rect(b).top || rect(a).left - rect(b).left) : [];

    // Profile, Series, Library, Progress and Premium have ordinary controls
    // in main. Only the active slide of a carousel should participate.
    const main = !popupRoot && !toolbarRoot && !watchRoot && !allVideos.length &&
      document.querySelector('main,[role="main"]');
    const pageItems = main ? [...main.querySelectorAll('a[href],button,input:not([type="hidden"]),textarea,select,[role="button"],[role="switch"],[role="tab"],[role="checkbox"]')]
      .filter((el) => !el.closest('[aria-hidden="true"],[inert],.slick-slide:not(.slick-active),[aria-disabled="true"]') &&
        !toolbarItems.includes(el) && !menuItems.includes(el) && rendered(el))
      .sort((a, b) => rect(a).top - rect(b).top || rect(a).left - rect(b).left) : [];
    const pageStart = pageItems.find(isVisible) || pageItems[0];
    const watchMenuItem = menuItems.find((el) => el.matches && el.matches('.ds-sidebar__links-link--watch')) || menuItems.find((el) => /\bwatch\b/i.test((el.textContent || '').trim())) || menuItems[0];
    const menuStartItem = watchMenuItem || menuItems[0];
    let current = window.__dsTvSelected;
    if (!current || !document.contains(current) || !rendered(current)) {
      current = active && active !== document.body && isVisible(active) ? active : null;
    }
    const currentIsPopup = !!(current && popupItems.includes(current));
    const currentIsMenu = !!(current && menuItems.includes(current));
    const currentIsToolbar = !!(current && toolbarItems.includes(current));
    const currentIsVideo = !!(current && videoItems.includes(current));
    const currentIsWatch = !!(current && watchItems.includes(current));
    let items = popupItems.length ? popupItems : (currentIsMenu && direction !== 'right' ? menuItems : (watchItems.length && !videoItems.length ? watchItems : (currentIsToolbar ? toolbarItems : videoItems)));
    if (direction === 'left' && currentIsVideo && !popupItems.length) {
      const c = center(current); const leftVideos = videoItems.filter((el) => center(el).x < c.x - 10);
      items = leftVideos.length ? videoItems : (menuStartItem ? [menuStartItem] : menuItems);
    }
    if (direction === 'left' && currentIsWatch && menuStartItem && !popupItems.length) { items = [menuStartItem]; }
    if (direction === 'right' && currentIsMenu && !popupItems.length) { items = watchItems.length && !videoItems.length ? watchItems : videoItems; }
    if (!items.length) { items = [...videoItems, ...pageItems, ...toolbarItems, ...menuItems]; }
    if (!items.length && watchItems.length) { items = watchItems; }
    if (!items.length) return '';
    let origin = current ? center(current) : { x: window.__dsTvPreferredX || innerWidth / 2, y: window.__dsTvPreferredY || innerHeight / 2 };
    let next = null;
    const videoCenters = videoItems.map((el) => ({ el, c: center(el), r: rect(el) }));
    const watchCenters = watchItems.map((el) => ({ el, c: center(el), r: rect(el) }));
    const toolbarCenters = toolbarItems.map((el) => ({ el, c: center(el), r: rect(el) }));
    const popupCenters = popupItems.map((el) => ({ el, c: center(el), r: rect(el) }));
    const selectNearest = (pool, x, y) => pool.map((item) => ({ item, score: Math.abs(item.c.x - x) * 2 + Math.abs(item.c.y - y) })).sort((a, b) => a.score - b.score)[0]?.item?.el;
    const returnCard = window.__dsTvReturnCard;
    if (direction === 'first' && !popupRoot && returnCard && returnCard.page === window.location.href) {
      next = allVideos.find((card) => window.__dsTvBrowseCards.link(card).href === returnCard.href);
      window.__dsTvReturnCard = null;
      if (next && !fullyVisible(next)) {
        next.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
        rectangles.delete(next);
      }
    }
    if (direction === 'first') { next = next || popupItems[0] || videoItems[0] || watchItems[0] || pageStart || items[0]; }
    else if (direction === 'nearest' && window.__dsTvPendingElement && document.contains(window.__dsTvPendingElement) && isVisible(window.__dsTvPendingElement)) { next = window.__dsTvPendingElement; window.__dsTvPendingElement = null; }
    else if (popupItems.length) {
      // Up/Down select the two range handles. Left/Right adjust the active one.
      if (currentIsPopup && (direction === 'left' || direction === 'right') &&
          current.matches('[role="slider"],input[type="range"]')) {
        const key = direction === 'left' ? 'ArrowLeft' : 'ArrowRight';
        const event = new KeyboardEvent('keydown', { key, code: key, bubbles: true, cancelable: true });
        if (current.dispatchEvent(event) && current.type === 'range') {
          const old = current.value;
          if (direction === 'left') current.stepDown(); else current.stepUp();
          if (old !== current.value) {
            current.dispatchEvent(new Event('input', { bubbles: true }));
            current.dispatchEvent(new Event('change', { bubbles: true }));
          }
        }
        current.dispatchEvent(new KeyboardEvent('keyup', { key, code: key, bubbles: true }));
        return '';
      }
      if (direction === 'left' && popupRoot.classList.contains('ds-tv-player-quality-menu') && currentIsPopup) { window.__dsTvCloseOpenPopup(); return ''; }
      // A menu may open above the trigger. Starting at the nearest item
      // would land on the last action (for example, Mark as watched).
      else if (!currentIsPopup && direction === 'nearest' && !popupRoot.classList.contains('ds-tv-player-quality-menu')) {
        next = popupItems.includes(active) ? active : popupItems[0];
      }
      else if (direction === 'nearest' || !currentIsPopup) { next = selectNearest(popupCenters, window.__dsTvPointerX || origin.x, window.__dsTvPointerY || origin.y) || popupItems[0]; }
      else if (direction === 'up' || direction === 'down') { const index = Math.max(0, popupItems.indexOf(current)); const nextIndex = Math.max(0, Math.min(popupItems.length - 1, index + (direction === 'down' ? 1 : -1))); next = popupItems[nextIndex]; }
      else { const candidates = popupCenters.filter((item) => item.el !== current).filter((item) => direction === 'left' ? item.c.x < origin.x - 10 : item.c.x > origin.x + 10); next = selectNearest(candidates, origin.x, origin.y) || current; }
    }
    else if (videoCenters.length && allVideos.includes(selected) && !isVisible(selected)) {
      // Page Up/Down or a grid refresh can leave the old card off-screen.
      // Recover in the same column instead of navigating from an invisible row.
      next = selectNearest(videoCenters, window.__dsTvPreferredX || origin.x, innerHeight / 2);
    }
    else if (currentIsMenu) {
      // The brand link sits above Watch in the sidebar, level with the account row.
      if (direction === 'right' && current === menuItems[0] && current !== watchMenuItem && topbarItems.length) { next = login || topbarItems[0]; }
      else if (direction === 'right') { next = watchItems[0] || videoItems[0] || pageStart || browseToolbarItems[0]; }
      else if (direction === 'up' || direction === 'down') { const index = Math.max(0, menuItems.indexOf(current)); const nextIndex = Math.max(0, Math.min(menuItems.length - 1, index + (direction === 'down' ? 1 : -1))); next = menuItems[nextIndex]; }
      else { next = current; }
    }
    else if (watchItems.length && !videoItems.length) {
      const index = Math.max(0, watchItems.indexOf(current));
      if (direction === 'left' && menuStartItem) { next = menuStartItem; }
      else if (direction === 'up' || direction === 'down') { const nextIndex = Math.max(0, Math.min(watchItems.length - 1, index + (direction === 'down' ? 1 : -1))); next = watchItems[nextIndex]; }
      else { const candidates = watchCenters.filter((item) => item.el !== current).filter((item) => { const dx = item.c.x - origin.x; return direction === 'left' ? dx < -10 : dx > 10; }); next = selectNearest(candidates, origin.x, origin.y) || current; }
      if (next && !fullyVisible(next) && !watchItems.includes(next)) { window.__dsTvPendingElement = next; const p = center(next); window.__dsTvPreferredX = p.x; window.__dsTvPreferredY = p.y; window.__dsTvPreview?.stop(); window.__dsTvSelected = null; document.querySelectorAll('.__ds-tv-selected').forEach((el) => el.classList.remove('__ds-tv-selected')); next.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'auto' }); return 'SCROLLED'; }
    }
    else if (pageItems.length && !currentIsToolbar) {
      if (!pageItems.includes(current) || direction === 'nearest') {
        next = pageStart;
      } else {
        const horizontal = direction === 'left' || direction === 'right';
        const sign = direction === 'left' || direction === 'up' ? -1 : 1;
        let best = Infinity;
        for (const el of pageItems) {
          const point = center(el);
          const dx = point.x - origin.x;
          const dy = point.y - origin.y;
          const distance = sign * (horizontal ? dx : dy);
          if (distance <= 8) continue;
          // Left/right stay on the current row. Up/down prefer the nearest
          // row, even when its only control is at the far end of the screen.
          if (horizontal && Math.abs(dy) > 42) continue;
          if (!horizontal && (point.x < 0 || point.x > innerWidth)) continue;
          const score = distance + (horizontal ? Math.abs(dy) * 2 : Math.abs(dx) * 0.25);
          if (score < best) { best = score; next = el; }
        }
        if (!next && direction === 'left') next = menuItems.find((el) => el.getAttribute?.('aria-current') === 'page') || menuStartItem;
        if (!next && direction === 'up') next = login || topbarItems[0];
      }
    }
    else if (direction === 'nearest') { next = selectNearest(videoCenters.length ? videoCenters : items.map((el) => ({ el, c: center(el) })), window.__dsTvPreferredX || origin.x, window.__dsTvPreferredY || origin.y); }
    else if (currentIsToolbar && (direction === 'left' || direction === 'right')) {
      const row = topbarItems.includes(current) ? topbarItems :
        browseToolbarItems.filter((el) => Math.abs(center(el).y - origin.y) < 20);
      const index = row.indexOf(current);
      next = row[index + (direction === 'left' ? -1 : 1)] ||
        (direction === 'left' && topbarItems.includes(current) && menuItems[0]) || current;
    }
    else if (direction === 'down' && currentIsToolbar && topbarItems.includes(current) && browseToolbarItems.length) { next = selectNearest(browseToolbarItems.map((el) => ({ el, c: center(el) })), origin.x, rect(browseToolbarItems[0]).top); }
    else if (direction === 'up' && currentIsToolbar && !topbarItems.includes(current) && topbarItems.length) { next = login || selectNearest(topbarItems.map((el) => ({ el, c: center(el) })), origin.x, 0); }
    else if (direction === 'down' && currentIsToolbar) { next = pageStart || selectNearest(videoCenters, window.__dsTvPreferredX || origin.x, innerHeight / 2); }
    else if ((direction === 'up' || direction === 'down') && currentIsVideo) {
      // No adjacent row. Up leaves the first row for the toolbar.
      if (direction === 'up' && toolbarCenters.length) {
        const browseCenters = toolbarCenters.filter((item) => browseToolbarItems.includes(item.el));
        next = selectNearest(browseCenters.length ? browseCenters : toolbarCenters, origin.x, 0);
      } else {
        next = current;
      }
    } else {
      const candidates = items.filter((el) => el !== current).map((el) => ({ el, c: center(el) })).filter((item) => { const dx = item.c.x - origin.x; const dy = item.c.y - origin.y; return direction === 'left' ? dx < -10 : direction === 'right' ? dx > 10 : direction === 'up' ? dy < -10 : dy > 10; });
      const scored = candidates.map((item) => { const dx = item.c.x - origin.x; const dy = item.c.y - origin.y; const horizontal = direction === 'left' || direction === 'right'; const primary = horizontal ? Math.abs(dx) : Math.abs(dy); const secondary = horizontal ? Math.abs(dy) : Math.abs(dx); const rowPenalty = horizontal && secondary > 80 ? 2000 : 0; const colPenalty = !horizontal && secondary > 150 ? 700 : 0; return { el: item.el, c: item.c, score: primary + secondary * 4 + rowPenalty + colPenalty }; }).sort((a, b) => a.score - b.score);
      next = scored[0] && scored[0].el;
    }
    if (!next) { return current ? (Math.round(origin.x) + ',' + Math.round(origin.y) + ',' + innerWidth + ',' + innerHeight) : ''; }
    if (allVideos.includes(next)) return selectCard(next, center(next));
    const previous = window.__dsTvSelected;
    if (previous !== next) {
      previous?.closest?.('.ds-tv-player-controls')?.classList.remove('__ds-tv-selection-active');
      previous?.classList?.remove('__ds-tv-selected');
    }
    window.__dsTvPreview?.focus(null);
    window.__dsTvSelected = next; next.classList.add('__ds-tv-selected');
    next.closest && next.closest('.ds-tv-player-controls')?.classList.add('__ds-tv-selection-active');
    if (popupItems.includes(next) || pageItems.includes(next)) {
      const behindHeader = pageItems.includes(next) && rect(next).top < (topbarRoot ? rect(topbarRoot).bottom : 0);
      // A mandatory snap point can leave the last poster half outside its rail.
      const poster = next.closest('[data-testid="series-catalog-card"]');
      next.scrollIntoView?.({ block: behindHeader ? 'center' : 'nearest', inline: poster ? 'center' : 'nearest', behavior: 'instant' });
      rectangles.delete(next);
    }
    const p = center(next); window.__dsTvPointerX = p.x; window.__dsTvPointerY = p.y;
    window.__dsTvPreferredX = p.x; window.__dsTvPreferredY = p.y;
    // D-pad selection must not start editing. OK focuses the field in
    // __dsTvElementAction, so other sign-in options stay reachable.
    if (popupRoot && (next.tagName === 'INPUT' || next.tagName === 'TEXTAREA')) {
      popupRoot.focus?.({ preventScroll: true });
    } else {
      next.focus?.({ preventScroll: true });
    }
    if (watchRoot && !popupItems.length && window.__dsTvRevealPlayerControls && (next.closest && next.closest('.ds-shaka-player,.ds-video-section__embed,.embed-responsive') || watchItems.includes(next))) { window.__dsTvRevealPlayerControls(next); }
    return Math.round(p.x) + ',' + Math.round(p.y) + ',' + innerWidth + ',' + innerHeight;
  };
})();
