'use strict';
/* the DOWNLOAD button on the menu: puts The Deep on your computer or phone with its own icon, opening like an app */
(function (root) {
if (!root.document) return;
let asked = null;
const installed = () => (root.matchMedia && (matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches && !document.fullscreenElement)) || root.navigator.standalone;
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => {});
addEventListener('beforeinstallprompt', e => { e.preventDefault(); asked = e; });
addEventListener('appinstalled', () => { const b = document.getElementById('mdown'); if (b) b.hidden = true; });
function help() {
  let box = document.getElementById('dl');
  if (box) { box.remove(); return; }
  const apple = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  box = document.createElement('div'); box.id = 'dl';
  const add = (tag, text) => { const e = document.createElement(tag); e.textContent = text; box.appendChild(e); return e; };
  const pic = add('img', ''); pic.src = 'icon-192.png'; pic.alt = '';
  add('b', 'DOWNLOAD THE DEEP');
  add('p', apple ? 'Tap the Share button in Safari, then Add to Home Screen.' : 'Open your browser menu (the three dots), then choose Install app or Add to Home screen.');
  add('button', 'Close').addEventListener('click', () => box.remove());
  document.body.appendChild(box);
}
/* (the menu is built a little after the page: wait for its row of buttons) */
let tries = 0;
const timer = setInterval(() => {
  const top = document.getElementById('mtop'); if (!top) { if (++tries > 100) clearInterval(timer); return; }
  clearInterval(timer); if (installed()) return;
  const b = document.createElement('button'); b.id = 'mdown'; b.type = 'button'; b.textContent = 'DOWNLOAD';
  b.addEventListener('click', async () => { if (!asked) { help(); return; } const e = asked; asked = null; try { e.prompt(); await e.userChoice; } catch (x) { help(); } });
  top.insertBefore(b, top.firstChild);
}, 200);
})(this);
