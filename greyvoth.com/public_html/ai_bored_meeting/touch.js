'use strict';
// On-screen controls for phones and tablets. Every control sends the same key events
// the keyboard does, so the game only ever sees one kind of input.
(() => {
  if (!document.body.classList.contains('touch')) return;
  const send = (type, code) => dispatchEvent(new KeyboardEvent(type, { code, key: code }));
  const held = new Set();
  const press = code => {
    if (held.has(code)) return;
    held.add(code);
    send('keydown', code);
    if (navigator.vibrate) navigator.vibrate(8);
  };
  const release = code => { if (held.delete(code)) send('keyup', code); };

  // Action buttons (several fingers can hold different buttons at once).
  for (const b of document.querySelectorAll('#touch [data-key]')) {
    const code = b.dataset.key, fingers = new Set();
    b.addEventListener('pointerdown', e => {
      e.preventDefault();
      b.setPointerCapture(e.pointerId);
      fingers.add(e.pointerId);
      b.classList.add('on');
      press(code);
    });
    const up = e => {
      fingers.delete(e.pointerId);
      if (!fingers.size) { b.classList.remove('on'); release(code); }
    };
    b.addEventListener('pointerup', up);
    b.addEventListener('pointercancel', up);
  }

  // D-pad: one thumb; the direction comes from where it sits relative to the pad's center,
  // so sliding from left to down-left to down works without lifting.
  const pad = document.getElementById('dpad');
  const DIRS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' };
  let padFinger = null;
  const setDirs = want => {
    for (const [code, cls] of Object.entries(DIRS)) {
      if (want.has(code)) press(code); else release(code);
      pad.classList.toggle(cls, want.has(code));
    }
  };
  const track = e => {
    const r = pad.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    const want = new Set();
    if (dx < -r.width * 0.12) want.add('ArrowLeft');
    if (dx > r.width * 0.12) want.add('ArrowRight');
    if (dy > r.height * 0.2) want.add('ArrowDown');
    if (dy < -r.height * 0.3) want.add('ArrowUp');
    setDirs(want);
  };
  pad.addEventListener('pointerdown', e => {
    e.preventDefault();
    padFinger = e.pointerId;
    pad.setPointerCapture(padFinger);
    track(e);
  });
  pad.addEventListener('pointermove', e => { if (e.pointerId === padFinger) track(e); });
  const padUp = e => { if (e.pointerId === padFinger) { padFinger = null; setDirs(new Set()); } };
  pad.addEventListener('pointerup', padUp);
  pad.addEventListener('pointercancel', padUp);

  // Tapping the game picture works like Enter: start, skip the crawl, continue.
  document.getElementById('screen').addEventListener('pointerdown', e => {
    e.preventDefault();
    send('keydown', 'Enter');
    setTimeout(() => send('keyup', 'Enter'), 80);
  });

  // Full screen, locked to landscape where the browser allows it.
  document.getElementById('fullscreen').addEventListener('click', () => {
    const el = document.documentElement;
    const go = el.requestFullscreen || el.webkitRequestFullscreen;
    if (go) Promise.resolve(go.call(el)).then(() => {
      if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {});
    }).catch(() => {});
  });

  // No page scrolling, pinch zoom or long-press menus while playing.
  document.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
  document.addEventListener('contextmenu', e => e.preventDefault());
})();
