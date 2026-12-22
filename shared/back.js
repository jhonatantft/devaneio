// [data-catalog] links: inside the catalog (iframe) they ask it to close the game; when the game is open on its own they are plain links.
for (const kind of ['pointerdown', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'keydown', 'click']) addEventListener(kind, e => {
  const a = e.target.closest?.('[data-catalog]'); if (!a) return;
  e.stopImmediatePropagation();                                // the game must not read this press as a strike or as "resume"
  if (kind === 'click' && parent !== window) { e.preventDefault(); parent.postMessage('catalog:back', '*'); }
}, true);
