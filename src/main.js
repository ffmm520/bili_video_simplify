BVS.start = function (isVideo) {
  let current;
  let layout;
  let layoutNodes = [];
  let route;
  let pending = 0;
  const events = new AbortController();
  const structure = new MutationObserver(schedule);
  const mode = new MutationObserver(refresh);
  const page = new MutationObserver(records => {
    if (route !== location.href || current?.nodes.some(node => node && !node.isConnected)) {
      schedule();
      return;
    }

    // At document_start even <body> may not exist. Look only for missing
    // parts, then stop scanning added subtrees during normal playback.
    const missing = current?.missing ?? BVS.wrap;
    if (!missing || pending) return;
    for (const record of records) {
      for (const node of record.addedNodes) {
        if (node.nodeType === 1 && (node.matches(missing) || node.querySelector(missing))) {
          schedule();
          return;
        }
      }
    }
  });

  function schedule() {
    if (!pending) pending = requestAnimationFrame(refresh);
  }

  function unmount() {
    structure.disconnect();
    mode.disconnect();
    if (!current) return;
    current.menus?.();
    current.controls?.();
    current = null;
  }

  function stopLayout() {
    layout?.stop();
    layout = null;
    layoutNodes = [];
  }

  function refresh() {
    cancelAnimationFrame(pending);
    pending = 0;
    unmount();
    route = location.href;
    page.disconnect();
    if (!isVideo()) {
      stopLayout();
      return;
    }
    page.observe(document, { childList: true, subtree: true });

    // Size the server-rendered frame before BPX downloads or builds its UI.
    const wrap = document.querySelector(BVS.wrap);
    if (!wrap) {
      stopLayout();
      return;
    }
    const right = wrap.closest(BVS.page)?.querySelector(BVS.right);
    const player = wrap.querySelector(BVS.player);
    const send = player?.querySelector(BVS.send);
    const bar = player?.querySelector(BVS.bar);
    const parts = [[right, BVS.right], [player, BVS.player], [send, BVS.send], [bar, BVS.bar]];
    const nodes = [wrap, right, player, send];
    // Keep the frame and column styles in place while BPX switches modes.
    if (nodes.some((node, index) => node !== layoutNodes[index])) {
      stopLayout();
      layout = BVS.layout(...nodes);
      layoutNodes = nodes;
    } else {
      layout.update();
    }
    current = {
      nodes: [...nodes, bar],
      missing: parts.filter(([node]) => !node).map(([, selector]) => selector).join(',')
    };
    if (player) mode.observe(player, { attributes: true, attributeFilter: ['data-screen'] });
    if (!bar) return;
    current.controls = BVS.controls(bar);
    current.menus = BVS.bindMenus(player, bar);
    for (const node of [bar, bar.querySelector(BVS.leftBar), bar.querySelector(BVS.rightBar)]) {
      if (node) structure.observe(node, { childList: true });
    }
  }

  for (const name of ['popstate', 'fullscreenchange']) {
    window.addEventListener(name, schedule, { signal: events.signal });
  }
  window.addEventListener('pageshow', event => {
    if (event.persisted) schedule();
  }, { signal: events.signal });
  // The Navigation API also reports same-document pushState/replaceState.
  window.navigation?.addEventListener('currententrychange', schedule, { signal: events.signal });
  refresh();
  return () => {
    cancelAnimationFrame(pending);
    events.abort();
    page.disconnect();
    unmount();
    stopLayout();
  };
};

BVS.start(() => location.pathname.startsWith('/video/'));
