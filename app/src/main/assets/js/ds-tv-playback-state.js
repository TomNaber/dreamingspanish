(() => {
  if (window.__dsTvPlaybackStateInstalled) return;
  window.__dsTvPlaybackStateInstalled = true;

  let playback;
  const currentPlayback = () => {
    const page = location.pathname + location.search;
    const video = location.pathname.includes('/watch') ? document.querySelector('.ds-watch-page video') : null;
    const iframe = location.pathname.includes('/watch') ? document.querySelector('.ds-youtube-player iframe') : null;
    const player = video || iframe;
    const source = video ? (video.currentSrc || video.src) : iframe?.src;
    if (!playback || playback.page !== page || playback.player !== player || playback.source !== source) {
      playback = { page, player, source, video, started: false, ended: false };
      window.__dsTvYoutubePaused = false;
    }
    return playback;
  };

  // Capture playback even when it starts and ends between Android's polls.
  document.addEventListener('playing', (event) => {
    const current = currentPlayback();
    if (current.video && event.target === current.video) current.started = true;
  }, true);

  window.addEventListener('message', (event) => {
    if (event.origin !== 'https://www.youtube.com') return;
    const current = currentPlayback();
    if (!current.player || current.video || event.source !== current.player.contentWindow) return;
    let data;
    try { data = JSON.parse(event.data); } catch (e) { return; }
    if (!data) return;
    const state = data.event === 'onStateChange' ? data.info
      : ['infoDelivery', 'initialDelivery'].includes(data.event) ? data.info?.playerState : undefined;
    if (data.event === 'infoDelivery' || data.event === 'initialDelivery') {
      const { currentTime, duration } = data.info || {};
      if (Number.isFinite(duration)) current.duration = duration;
      // Ignore stale position reports in flight while repeating seek commands.
      if (Number.isFinite(currentTime) && (!current.pendingUntil || Date.now() >= current.pendingUntil ||
          Math.abs(currentTime - current.time) < 2)) {
        current.time = currentTime;
        current.pendingUntil = 0;
      }
    }
    if (typeof state !== 'number') {
      window.__dsTvOverlay?.refresh();
      return;
    }
    if (state === 1 || state === 2) {
      current.paused = state === 2;
      window.__dsTvYoutubePaused = current.paused;
    }
    if (state === 1) current.started = true;
    current.ended = state === 0 && current.started;
    window.__dsTvOverlay?.refresh();
  });

  for (const type of ['timeupdate', 'durationchange', 'pause', 'play', 'seeked']) {
    document.addEventListener(type, (event) => {
      if (window.__dsTvOverlay?.visible() && event.target === currentPlayback().video) window.__dsTvOverlay.refresh();
    }, true);
  }

  window.__dsTvProgress = () => {
    const current = currentPlayback();
    const { video } = current;
    return video ? { time: video.currentTime, duration: video.duration, paused: video.paused }
      : { time: current.time, duration: current.duration, paused: current.paused };
  };

  window.__dsTvSeek = (seconds) => {
    const current = currentPlayback();
    const { time, duration } = window.__dsTvProgress();
    if (!Number.isFinite(time) || !Number.isFinite(duration) || duration <= 0) return false;
    const target = Math.max(0, Math.min(duration, seconds));
    if (!Number.isFinite(target)) return false;
    if (current.video) {
      try { current.video.currentTime = target; } catch { return false; }
    } else {
      if (!current.player || !window.__dsTvYoutubeCommand('seekTo', [target, true])) return false;
      current.time = target;
      current.pendingUntil = Date.now() + 1200;
    }
    return true;
  };

  // Reuse Android's fullscreen end check. Sampling cumulative frame counts
  // avoids running a JavaScript callback on every decoded frame.
  window.__dsTvFrameRate = () => {
    const current = currentPlayback();
    const v = current.video;
    if (!v || v.paused || v.playbackRate !== 1 || !v.getVideoPlaybackQuality) return 0;
    if (current.fps) return current.fps;
    const time = v.currentTime;
    const frames = v.getVideoPlaybackQuality().totalVideoFrames;
    const sample = current.sample;
    if (!sample || time < sample.time || frames < sample.frames || time - sample.time > 7) {
      current.sample = { time, frames };
      return 0;
    }
    const elapsed = time - sample.time;
    if (elapsed < 4) return 0;
    const rate = (frames - sample.frames) / elapsed;
    current.sample = null;
    current.fps = [24, 25, 30, 50, 60].find(fps => Math.abs(fps - rate) < 0.45);
    return current.fps || 0;
  };
  document.addEventListener('seeking', event => {
    if (playback?.video === event.target) playback.sample = null;
  }, true);

  window.__dsTvIsPlayerReady = () => {
    const current = currentPlayback();
    if (!current.player) return false;
    return current.video ? current.video.readyState >= 2 && !current.video.ended : current.started && !current.ended;
  };

  window.__dsTvHasVideoEnded = () => {
    const current = currentPlayback();
    if (!current.player) return false;
    if (current.video) {
      if (!current.video.paused && !current.video.ended && current.video.readyState >= 2) current.started = true;
      return current.started && current.video.ended;
    }
    return current.ended;
  };
})();
