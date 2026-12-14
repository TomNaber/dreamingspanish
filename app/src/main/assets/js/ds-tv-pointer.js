(() => {
  // On touch screens the site previews a card near the viewport center. The TV
  // supplies hover events from remote focus instead. Set this before site startup.
  const query = '(hover: hover) and (pointer: fine)';
  const match = window.matchMedia.bind(window);
  if (match(query).matches) return;
  window.matchMedia = media => match(media === query ? 'all' : media);
})();
