// meMate Writing Matrix: a small dot matrix that "types" cell by cell behind a caret,
// pauses, then clears line by line. Colours: meMate AI gradient (AI/Progress fill): #FFB258 -> #FFD6AA -> #96D6FF -> #1AB2FF.
// Usage: const stop = mountWritingMatrix(element, { size: 49, grid: 5 });
// On the dashboard greeting: size 49 draws a tilted matrix about 44 px tall, aligned to the bottom
// of the subtitle, with a 16 px gap to the text.
function mountWritingMatrix(host, opts = {}) {
  const N = opts.grid || 5;
  const size = opts.size || 49;
  const speed = opts.speed || 1;
  const pastel = opts.pastel == null ? 0 : opts.pastel; // 0 = logo colours (default), 0.5 = pastel, 1 = white
  const stops = [[0, [255, 178, 88]], [0.4, [255, 214, 170]], [0.6, [150, 214, 255]], [1, [26, 178, 255]]]; // AI/Progress fill
  const floor = 'rgba(152, 162, 179, 0.18)';                // unlit cells
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  const rgb = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

  const dpr = Math.max(1, window.devicePixelRatio || 1);
  const cv = document.createElement('canvas');
  cv.width = cv.height = Math.round(size * dpr);
  // The page lies back and turns, so the caret travels into the distance.
  host.style.perspective = `${Math.round(size * 2.5)}px`;
  cv.style.cssText = `width:${size}px;height:${size}px;display:block;transform-origin:50% 50%;` +
    `transform:rotateY(24deg) rotateX(26deg);`;
  host.appendChild(cv);
  const ctx = cv.getContext('2d');
  ctx.scale(dpr, dpr);

  const pitch = size / N, dotR = pitch * 0.3, floorR = pitch * 0.26;
  const grad = t => {
    for (let k = 1; k < stops.length; k++) if (t <= stops[k][0]) {
      const [p0, c0] = stops[k - 1], [p1, c1] = stops[k];
      return mix(c0, c1, (t - p0) / (p1 - p0));
    }
    return stops[stops.length - 1][1];
  };
  const cellColor = (r, c) => grad((r + c) / (2 * (N - 1))); // diagonal: starts orange, ends blue

  // Build one "page": words of 1-4 letters, single-cell spaces, lines wrap at the edge.
  function buildPage() {
    const seq = []; // {i, delay}
    let i = 0;
    const total = N * N - Math.floor(Math.random() * 4); // stop a few cells short sometimes
    while (i < total) {
      const len = 1 + Math.floor(Math.random() * 4);
      for (let k = 0; k < len && i < total; k++, i++) {
        const lineStart = i % N === 0 && i > 0;
        seq.push({ i, delay: (60 + Math.random() * 110) + (lineStart ? 220 : 0) });
      }
      if (i % N !== 0) i++; // space, unless the word ended at the line end
      if (seq.length) seq[seq.length - 1].after = 90 + Math.random() * 90;
    }
    return seq;
  }

  const lit = new Map();   // cell -> time it lit up
  const clearing = new Map(); // cell -> time it started fading
  let seq = buildPage(), step = 0, caret = 0, phase = 'type', next = 0, pauseStart = 0;
  let raf = 0, start = performance.now();
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function tick(now) {
    const t = now - start;
    if (phase === 'type' && t >= next) {
      if (step < seq.length) {
        const s = seq[step++];
        lit.set(s.i, t); caret = s.i + 1;
        const nxt = seq[step];
        if (nxt && nxt.i > caret) caret = nxt.i;
        next = t + ((s.after || 0) + (nxt ? nxt.delay : 0)) / speed;
      } else { phase = 'pause'; pauseStart = t; next = t + 1400 / speed; }
    } else if (phase === 'pause' && t >= next) {
      phase = 'clear';
      for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
        const i = r * N + c; if (lit.has(i)) clearing.set(i, t + r * 110 / speed);
      }
      next = t + (N * 110 + 300) / speed;
    } else if (phase === 'clear' && t >= next) {
      lit.clear(); clearing.clear(); seq = buildPage(); step = 0; caret = 0;
      phase = 'type'; next = t + 350 / speed;
    }
    draw(t);
    if (!reduce) raf = requestAnimationFrame(tick);
  }

  function draw(t) {
    ctx.clearRect(0, 0, size, size);
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const i = r * N + c, cx = c * pitch + pitch / 2, cy = r * pitch + pitch / 2;
      ctx.beginPath(); ctx.fillStyle = floor; ctx.arc(cx, cy, floorR, 0, Math.PI * 2); ctx.fill();
      if (!lit.has(i)) continue;
      const age = (t - lit.get(i)) / 280;                 // fresh cells land big and bright, then settle
      const k = Math.min(1, Math.max(0, age));
      const ease = 1 - Math.pow(1 - k, 3);
      let alpha = 1, scale = 1.45 - 0.45 * ease;
      if (clearing.has(i)) { const f = Math.min(1, Math.max(0, (t - clearing.get(i)) / 220)); alpha = 1 - f; scale *= 1 - 0.4 * f; }
      if (alpha <= 0) continue;
      const col = mix(cellColor(r, c), [255, 255, 255], pastel * ease);
      ctx.beginPath(); ctx.fillStyle = rgb(col, alpha);
      ctx.arc(cx, cy, dotR * scale, 0, Math.PI * 2); ctx.fill();
    }
    // caret
    if (phase !== 'clear' && caret < N * N) {
      const blinking = phase === 'pause';
      const on = !blinking || Math.floor((t - pauseStart) / 450) % 2 === 0;
      if (on) {
        const r = Math.floor(caret / N), c = caret % N;
        const col = mix(cellColor(r, c), [52, 64, 84], 0.35);
        const w = pitch * 0.16, h = pitch * 0.72;
        ctx.fillStyle = rgb(col, blinking ? 0.75 : 1);
        const x = c * pitch + pitch / 2 - w / 2, y = r * pitch + pitch / 2 - h / 2;
        ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, w / 2) : ctx.rect(x, y, w, h); ctx.fill();
      }
    }
  }

  if (reduce) { seq.slice(0, Math.floor(seq.length / 2)).forEach(s => lit.set(s.i, -1000)); draw(0); }
  else raf = requestAnimationFrame(tick);
  return () => { cancelAnimationFrame(raf); cv.remove(); };
}
