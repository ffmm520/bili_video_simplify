BVS.bindMenus = function (player, bar) {
  const right = bar.querySelector(BVS.rightBar);
  if (!right) return () => {};
  const entries = new Map();
  const abort = new AbortController();
  const capture = { capture: true, signal: abort.signal };
  let active = null;
  let forwarding = false;

  function findPanel(button) {
    if (button.matches(BVS.volume)) return;
    const spec = BVS.menus.find(([, selector]) => button.matches(selector));
    const panel = (spec && button.querySelector(spec[2])) ||
      button.querySelector(BVS.genericPanel);
    if (!panel) return;
    return { button, panel, kind: spec?.[0] || 'other' };
  }

  function setExpanded(entry, expanded) {
    entry.button.setAttribute('aria-expanded', String(expanded));
    entry.panel.dataset.bvsPanel = expanded ? 'open' : 'closed';
  }

  function close() {
    if (!active) return;
    const entry = active;
    active = null;
    player.removeAttribute('data-bvs-menu-open');
    setExpanded(entry, false);
    // Finish hover sessions even if the pointer already left the button.
    entry.button.dispatchEvent(new MouseEvent('mouseleave'));
  }

  function toggle(entry) {
    const previous = active;
    close();
    if (previous === entry) return;
    active = entry;
    player.toggleAttribute('data-bvs-menu-open', true);
    setExpanded(entry, true);
    entry.button.dispatchEvent(new MouseEvent('mouseenter'));
  }

  function release(entry) {
    if (active === entry) close();
    const { button, panel, expanded, shortcut } = entry;
    if (expanded === null) button.removeAttribute('aria-expanded');
    else button.setAttribute('aria-expanded', expanded);
    panel.removeAttribute('data-bvs-panel');
    panel.style.removeProperty('--bvs-display');
    shortcut?.remove();
  }

  function sync() {
    for (const [button, entry] of entries) {
      if (button.parentNode !== right || !button.contains(entry.panel)) {
        release(entry);
        entries.delete(button);
      }
    }
    for (const button of right.children) {
      if (entries.has(button)) continue;
      const entry = findPanel(button);
      if (!entry) continue; // Unknown or lazy controls retain native behavior.
      entries.set(button, entry);
      entry.expanded = button.getAttribute('aria-expanded');
      const { panel } = entry;
      const display = getComputedStyle(panel).display;
      if (display !== 'none') panel.style.setProperty('--bvs-display', display);
      else if (panel.classList.contains('bui-panel')) panel.style.setProperty('--bvs-display', 'flex');
      setExpanded(entry, false);
      // Current BPX includes a native "关闭" item. Older versions only have
      // the icon's quick toggle, so expose that native action inside the menu.
      if (entry.kind === 'subtitle' &&
          !panel.querySelector('[data-action="close"], .bpx-player-ctrl-subtitle-close-switch, [role="switch"][aria-label="字幕"]')) {
        const shortcut = document.createElement('button');
        shortcut.type = 'button';
        shortcut.dataset.bvsShortcut = '';
        shortcut.textContent = '开启 / 关闭字幕';
        panel.append(shortcut);
        entry.shortcut = shortcut;
      }
    }
  }

  function menuFor(target) {
    for (const entry of entries.values()) {
      if (entry.button.contains(target)) return entry;
    }
  }

  function click(event) {
    if (forwarding) return;
    const entry = menuFor(event.target);
    if (!entry) {
      close();
      return;
    }
    if (!entry.panel.contains(event.target)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      toggle(entry);
      return;
    }
    if (event.target === entry.shortcut) {
      event.stopImmediatePropagation();
      forwarding = true;
      try {
        const icon = entry.button.querySelector('.bpx-player-ctrl-subtitle-result-wrap, .bpx-player-ctrl-btn-icon');
        (icon || entry.button).click();
      } finally {
        forwarding = false;
        close();
      }
      return;
    }
    // Never cancel native option handlers. Let the site's settings, sliders,
    // bilingual controls and submenus remain interactive.
    if (['quality', 'rate', 'episodes'].includes(entry.kind) &&
        event.target !== entry.panel &&
        !event.target.closest('input, [role="slider"], [role="switch"], .bui-switch, .bui-slider')) {
      requestAnimationFrame(() => {
        if (active === entry) close();
      });
    }
  }

  function keydown(event) {
    if (event.key === 'Escape' && active) {
      const { button } = active;
      event.preventDefault();
      event.stopImmediatePropagation();
      close();
      button.focus({ preventScroll: true });
      return;
    }
    if (event.key !== 'Enter' && event.key !== ' ') return;
    const entry = entries.get(event.target);
    if (!entry) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (!event.repeat) toggle(entry);
  }

  // CSS hides closed panels even when :hover matches. For native JS menus,
  // allow lazy construction, then keep an open panel alive across mouseleave.
  function keepOpen(event) {
    if (active && (event.target === active.button || event.target === active.panel)) {
      event.stopImmediatePropagation();
    }
  }

  sync();
  const observer = new MutationObserver(sync);
  observer.observe(right, { childList: true, subtree: true });
  right.addEventListener('mouseleave', keepOpen, capture);
  right.addEventListener('pointerleave', keepOpen, capture);
  window.addEventListener('click', click, capture);
  window.addEventListener('keydown', keydown, capture);
  window.addEventListener('pointerdown', event => {
    if (active && !active.button.contains(event.target)) close();
  }, capture);
  return () => {
    observer.disconnect();
    abort.abort();
    for (const entry of entries.values()) release(entry);
    entries.clear();
  };
};
