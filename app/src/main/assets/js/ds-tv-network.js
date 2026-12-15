(() => {
  if (window.__dsTvNetworkPolicyInstalled) return;
  window.__dsTvNetworkPolicyInstalled = true;
  // Browse revalidates cached JPEGs. Open the CDN connection while the
  // catalog loads, leaving image selection and caching to the site and WebView.
  if (window.location?.pathname === '/spanish/browse' && document.head) {
    const link = document.createElement('link');
    link.rel = 'preconnect';
    link.href = 'https://d36f3pr6g3yfev.cloudfront.net';
    document.head.appendChild(link);
  }
  // The TV discards these two query snapshots before every load. Avoid cloning
  // the full catalog into IndexedDB on every update. Keep the live cache,
  // pending mutations, and every other persisted query intact.
  if (typeof IDBObjectStore !== 'undefined') {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (value, ...args) {
      if (this.name === 'queries' && this.transaction.db.name === 'react_query_offline_db' &&
          Array.isArray(value?.state?.queries)) {
        const queries = value.state.queries.filter(query => {
          const key = Array.isArray(query?.queryKey) ? query.queryKey[0] : query?.queryKey;
          return key !== 'videosState' && key !== 'videoState';
        });
        if (queries.length !== value.state.queries.length) {
          value = { ...value, state: { ...value.state, queries } };
        }
      }
      return put.call(this, value, ...args);
    };
  }
  const sameOriginUrl = (input) => {
    try {
      const url = new URL(typeof input === 'string' ? input : input.url, location.href);
      return url.origin === location.origin ? url : null;
    } catch (e) { return null; }
  };
  const freshData = (url) => !!url && !/^\/(assets|favicon)\//.test(url.pathname);
  // YouTube embeds stall and fail with player error 5 in the TV WebView, after which the website
  // switches to its own player and restarts the video. Offer only the hosted sources when present.
  const preferHostedVideo = (response) => {
    if (!response || !response.ok) return response;
    return response.clone().json().then((data) => {
      const sources = data && data.video && data.video.sources;
      if (!sources || !sources.youtube || !(sources.bunny || sources.cloudflare)) return response;
      delete sources.youtube;
      return new Response(JSON.stringify(data), {
        status: response.status, statusText: response.statusText, headers: response.headers,
      });
    }).catch(() => response);
  };
  const fetch = window.fetch;
  window.fetch = function (input, options) {
    const url = sameOriginUrl(input);
    // The public Spanish catalog has an ETag. Let WebView revalidate it
    // under the server's HTTP policy, without retaining a second JS copy.
    const catalog = url?.pathname === '/videos/prod/es.json' && !url.search &&
      (options?.method ?? input?.method ?? 'GET') === 'GET' &&
      !new Headers(options?.headers ?? input?.headers).has('Authorization');
    const result = fetch.call(this, input, freshData(url) && !catalog ? { ...options, cache: 'no-store' } : options);
    return url && url.pathname === '/api/video' ? Promise.resolve(result).then(preferHostedVideo) : result;
  };
  const requests = new WeakMap();
  const open = XMLHttpRequest.prototype.open;
  const send = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.open = function (method, url, ...args) {
    requests.set(this, freshData(sameOriginUrl(String(url))));
    return open.call(this, method, url, ...args);
  };
  XMLHttpRequest.prototype.send = function (...args) {
    if (requests.get(this)) this.setRequestHeader('Cache-Control', 'no-cache');
    return send.apply(this, args);
  };
})();
