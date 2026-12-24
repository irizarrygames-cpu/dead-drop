/* Hand-drawn pictures for the tools: wobbly ink and flat crayon colour. Three slightly different tracings of each
   one flick past, so the lines never sit still. */
window.Drawn = (() => {
  const INK = '#1c1220';
  /* [fill, outline points] shapes and bare strokes, on a 100x100 page */
  const P = (fill, pts) => ({ fill, pts, shut: true }), L = (pts, w, col) => ({ pts, w, col });
  const O = (fill, x, y, rx, ry) => P(fill, Array.from({ length: 12 }, (_, i) => [x + Math.cos(i / 12 * 6.283) * rx, y + Math.sin(i / 12 * 6.283) * ry]));
  const ART = {
    peel: [P('#ffd52e', [[50, 30], [60, 50], [88, 66], [92, 82], [72, 78], [56, 66], [56, 86], [48, 94], [42, 82], [42, 66], [26, 80], [8, 84], [14, 68], [40, 50]]), L([[50, 30], [52, 16], [60, 12]], 8, '#7a4a14'), L([[50, 44], [50, 64]], 3), L([[10, 94], [32, 92]], 3), L([[68, 94], [90, 92]], 3)],
    blind: [O('#3c3a52', 44, 62, 28, 28), P('#8a879e', [[54, 30], [70, 34], [66, 46], [50, 42]]), L([[62, 34], [70, 20], [82, 22]], 5, '#a5682a'), P('#ff8a1f', [[82, 8], [88, 18], [98, 20], [89, 27], [90, 38], [81, 30], [72, 34], [77, 23], [72, 13], [81, 17]]), L([[28, 56], [32, 46], [42, 42]], 5, '#ffffff'), O('#d8d6e6', 80, 72, 12, 10), O('#d8d6e6', 88, 58, 8, 7)],
    speed: [P('#ff4a3a', [[18, 42], [36, 36], [46, 50], [62, 56], [86, 62], [92, 74], [88, 80], [20, 80], [16, 66]]), P('#ffffff', [[16, 76], [92, 76], [90, 86], [18, 86]]), L([[40, 46], [52, 40]], 4, '#ffffff'), L([[48, 52], [60, 46]], 4, '#ffffff'), L([[2, 48], [14, 48]], 4), L([[0, 62], [12, 62]], 4), L([[3, 76], [10, 76]], 4)],
    jump: [L([[28, 88], [72, 80], [30, 70], [72, 62], [30, 52], [70, 46]], 8, '#3fbf6a'), P('#ffd52e', [[20, 90], [80, 90], [78, 97], [22, 97]]), P('#ff4a3a', [[24, 36], [76, 34], [78, 46], [22, 48]]), L([[50, 26], [50, 6]], 6), L([[38, 16], [50, 4], [62, 16]], 6)],
    shield: [O('#8fe3ff', 50, 52, 40, 40), O('#d6f7ff', 50, 52, 28, 28), L([[26, 44], [32, 30], [46, 22]], 6, '#ffffff'), L([[60, 78], [70, 70]], 5, '#ffffff'), P('#ffd52e', [[50, 36], [55, 48], [68, 50], [58, 58], [62, 70], [50, 63], [38, 70], [42, 58], [32, 50], [45, 48]])],
    turbo: [P('#ff8a1f', [[50, 4], [62, 24], [76, 18], [74, 40], [90, 44], [78, 64], [70, 86], [50, 96], [30, 86], [20, 64], [10, 46], [28, 42], [26, 18], [40, 28]]), P('#ffd52e', [[50, 36], [62, 56], [64, 76], [50, 86], [36, 76], [38, 58]]), L([[36, 50], [44, 56]], 5), L([[64, 50], [56, 56]], 5)],
    quake: [P('#b6703a', [[6, 62], [40, 58], [48, 70], [56, 56], [94, 60], [96, 94], [4, 94]]), L([[48, 70], [42, 80], [52, 86], [46, 94]], 5), P('#8d8a86', [[30, 16], [66, 8], [74, 34], [62, 46], [38, 46], [26, 34]]), L([[20, 52], [8, 40]], 5), L([[80, 50], [94, 36]], 5), L([[50, 52], [50, 58]], 5)],
    traps: [P('#8d8a86', [[8, 66], [20, 42], [28, 64], [38, 38], [48, 64], [58, 36], [66, 64], [78, 40], [92, 66], [84, 78], [16, 78]]), O('#c9402f', 50, 82, 36, 10), O('#ffd52e', 50, 66, 10, 7)],
    freeze: [O('#bfeeff', 50, 50, 34, 34), L([[50, 6], [50, 94]], 7, '#2a7fd0'), L([[12, 28], [88, 72]], 7, '#2a7fd0'), L([[88, 28], [12, 72]], 7, '#2a7fd0'), L([[38, 14], [50, 26], [62, 14]], 5, '#2a7fd0'), L([[38, 86], [50, 74], [62, 86]], 5, '#2a7fd0'), O('#ffffff', 50, 50, 10, 10)],
    suck: [P('#c77dff', [[8, 16], [90, 10], [78, 34], [24, 38]]), P('#a45be8', [[22, 40], [76, 38], [66, 58], [34, 60]]), P('#8b42d0', [[36, 62], [64, 62], [56, 78], [44, 78]]), L([[46, 80], [56, 88], [46, 96]], 6), L([[86, 56], [72, 66]], 4), L([[12, 58], [26, 68]], 4)]
  };
  const made = new Map();
  function url(key) {
    const art = ART[key]; if (!art) return null; if (made.has(key)) return made.get(key);
    let n = 7; const wob = () => ((n = (n * 16807) % 2147483647) / 2147483647 - 0.5) * 3.2;
    const trace = s => { const pts = s.pts.map(([x, y]) => [x + wob(), y + wob()]); let d = 'M' + pts[0].map(v => v.toFixed(1)).join(' ');
      for (let i = 1; i < pts.length + (s.shut ? 1 : 0); i++) { const a = pts[i - 1], b = pts[i % pts.length]; d += 'Q' + ((a[0] + b[0]) / 2 + wob()).toFixed(1) + ' ' + ((a[1] + b[1]) / 2 + wob()).toFixed(1) + ' ' + b[0].toFixed(1) + ' ' + b[1].toFixed(1); }
      return d + (s.shut ? 'Z' : ''); };
    const stroke = (d, col, w, fill) => '<path d="' + d + '" fill="' + fill + '" stroke="' + col + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"/>';
    const frame = () => art.map(s => (s.shut ? stroke(trace(s), INK, 4.5, s.fill) + stroke(trace(s), INK, 1.4, 'none') : s.col ? stroke(trace(s), INK, s.w + 5, 'none') + stroke(trace(s), s.col, s.w, 'none') : stroke(trace(s), INK, s.w, 'none'))).join('');
    const flick = i => '<g opacity="' + (i ? 0 : 1) + '">' + frame() + '<animate attributeName="opacity" calcMode="discrete" dur="0.45s" repeatCount="indefinite" values="' + [0, 1, 2].map(k => (k === i ? 1 : 0)).join(';') + '"/></g>';
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 -6 112 112" width="128" height="128">' + flick(0) + flick(1) + flick(2) + '</svg>';
    made.set(key, 'data:image/svg+xml,' + encodeURIComponent(svg)); return made.get(key);
  }
  return { url };
})();
