(() => {
  const styleId = 'ds-tv-focus-style';
  if (!document.getElementById(styleId)) {
    const s = document.createElement('style');
    s.id = styleId;
    s.textContent = 'body:not(:has(.__ds-tv-selected)) :is(a,button,[role="button"],[tabindex],video):focus{outline:4px solid #5145cd!important;outline-offset:2px!important;border-radius:9px!important;}';
    document.head.appendChild(s);
  }
  const selector = 'a,button,[role="button"],video';
  document.querySelectorAll(selector).forEach((el) => { if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '0'); });
})();
