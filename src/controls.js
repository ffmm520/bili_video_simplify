BVS.controls = function (bar) {
  const left = bar.querySelector(BVS.leftBar);
  const right = bar.querySelector(BVS.rightBar);
  const play = left?.querySelector(BVS.play);
  const volume = right?.querySelector(BVS.volume) || left?.querySelector(BVS.volume);
  const hidden = left ? [...left.children].filter(node => node.matches(BVS.skip)) : [];
  for (const node of hidden) node.toggleAttribute('data-bvs-skip', true);

  let origin;
  if (play && volume && play.nextElementSibling !== volume) {
    // Preserve native listeners, keyboard focus order and the volume slider.
    origin = document.createComment('bvs-volume');
    volume.before(origin);
    play.after(volume);
  }
  return () => {
    for (const node of hidden) node.removeAttribute('data-bvs-skip');
    if (origin?.parentNode) {
      if (volume.parentNode === play.parentNode && !right?.querySelector(BVS.volume)) {
        origin.replaceWith(volume);
      } else {
        origin.remove();
      }
    }
  };
};
