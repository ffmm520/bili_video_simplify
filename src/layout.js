// BPX hides the danmaku row in mini mode and can rebuild the controls on entry.
const bvsRowHeights = new WeakMap();

BVS.layout = function (wrap, right, player, send) {
  const page = wrap.closest(BVS.page);
  const left = wrap.closest(BVS.left);
  if (!page || left?.parentElement !== page) {
    return { update() {}, stop() {} };
  }

  let frame = 0;
  function reset() {
    page.removeAttribute('data-bvs-layout');
    wrap.removeAttribute('data-bvs-frame');
    wrap.style.removeProperty('--bvs-frame-height');
  }
  function measure() {
    const mode = player?.dataset.screen || 'normal';
    // The floating mini player still belongs to the regular two-column page.
    const regularPage = !document.fullscreenElement && (mode === 'normal' || mode === 'mini');
    // Reorder before measuring, including when the narrow page keeps native widths.
    wrap.toggleAttribute('data-bvs-video-first', regularPage);
    if (!regularPage || innerWidth < 1000 || right?.parentElement !== page || !right.getClientRects().length) {
      reset();
      return;
    }
    page.toggleAttribute('data-bvs-layout', true);
    // Measure from the document top so scrolling never resizes the video.
    const top = wrap.getBoundingClientRect().top + scrollY;
    const available = innerHeight - top - 8;
    const picture = Math.min(left.clientWidth * 9 / 16, Math.max(180, available));
    const rowHeight = mode === 'normal' ? send?.offsetHeight : 0;
    if (rowHeight) bvsRowHeights.set(wrap, rowHeight);
    const height = Math.floor(picture + (bvsRowHeights.get(wrap) ?? 46)) + 'px';
    if (wrap.style.getPropertyValue('--bvs-frame-height') !== height) {
      wrap.style.setProperty('--bvs-frame-height', height);
    }
    wrap.dataset.bvsFrame = mode;
  }
  function update() {
    cancelAnimationFrame(frame);
    frame = 0;
    measure();
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(update);
  }
  const observer = new ResizeObserver(schedule);
  for (const element of [left, right, left.firstElementChild, send]) {
    if (element) observer.observe(element);
  }
  window.addEventListener('resize', schedule);
  measure();
  function stop() {
    observer.disconnect();
    window.removeEventListener('resize', schedule);
    cancelAnimationFrame(frame);
    wrap.removeAttribute('data-bvs-video-first');
    reset();
  }
  return { update, stop };
};
