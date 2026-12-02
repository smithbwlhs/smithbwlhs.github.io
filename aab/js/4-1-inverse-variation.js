/* AAB 4-1 Inverse Variation and the Reciprocal Function */
const $ = id => document.getElementById(id);
const MINUS = '−';

/* ---------- numbers ---------- */
function parseNum(raw) {
  if (raw == null) return NaN;
  let s = String(raw).trim().replace(/[−–—]/g, '-').replace(/\s+/g, '');
  if (s === '') return NaN;
  const f = s.match(/^(-?)\(?(-?\d*\.?\d+)\)?\/\(?(-?\d*\.?\d+)\)?$/);
  if (f) { const v = parseFloat(f[2]) / parseFloat(f[3]); return f[1] ? -v : v; }
  if (/^-?\d*\.?\d+$/.test(s)) return parseFloat(s);
  return NaN;
}
const near = (a, b) => Math.abs(a - b) < 1e-6;
function fmt(n) {
  if (!isFinite(n)) return '—';
  const r = Math.round(n * 1000) / 1000;
  const s = String(Math.abs(r));
  return (r < 0 ? MINUS : '') + s;
}
const signed = n => (n < 0 ? ' ' + MINUS + ' ' : ' + ') + Math.abs(n);
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const randInt = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));

/* the equation a/(x − h) + k as HTML */
function eqHTML(a, h, k, name = 'g') {
  const den = h === 0 ? '<i>x</i>' : h > 0 ? `<i>x</i> ${MINUS} ${h}` : `<i>x</i> + ${-h}`;
  const lead = a < 0 ? MINUS : '';
  const tail = k === 0 ? '' : k > 0 ? ` + ${k}` : ` ${MINUS} ${-k}`;
  return `<i>${name}</i>(<i>x</i>) = ${lead}<span class="frac"><span>${Math.abs(a)}</span><span>${den}</span></span>${tail}`;
}

/* ---------- graphing ---------- */
const css = v => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
function drawGraph(cv, o) {
  const ctx = cv.getContext('2d'), W = cv.width, R = o.range || 8, s = W / (2 * R + 1.2);
  const X = x => W / 2 + x * s, Y = y => W / 2 - y * s;
  const ink = css('--ink'), grid = css('--line'), muted = css('--muted');
  ctx.clearRect(0, 0, W, W);
  ctx.fillStyle = css('--field'); ctx.fillRect(0, 0, W, W);
  ctx.lineWidth = Math.max(1, W / 520);
  ctx.strokeStyle = grid;
  for (let i = -R; i <= R; i++) {
    ctx.beginPath(); ctx.moveTo(X(i), Y(-R - .5)); ctx.lineTo(X(i), Y(R + .5)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(X(-R - .5), Y(i)); ctx.lineTo(X(R + .5), Y(i)); ctx.stroke();
  }
  ctx.strokeStyle = ink; ctx.lineWidth = W / 300;
  ctx.beginPath(); ctx.moveTo(X(-R - .5), Y(0)); ctx.lineTo(X(R + .5), Y(0)); ctx.moveTo(X(0), Y(-R - .5)); ctx.lineTo(X(0), Y(R + .5)); ctx.stroke();
  if (o.labels !== false) {
    ctx.fillStyle = muted; ctx.font = `${W / 42}px "Atkinson Hyperlegible", sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    for (let i = -R; i <= R; i += 2) if (i) ctx.fillText(i < 0 ? MINUS + -i : i, X(i), Y(0) + W / 160);
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    for (let i = -R; i <= R; i += 2) if (i) ctx.fillText(i < 0 ? MINUS + -i : i, X(0) - W / 140, Y(i));
  }
  const curve = (a, h, k, color, width, alpha = 1) => {
    ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.rect(X(-R - .55), Y(R + .55), (2 * R + 1.1) * s, (2 * R + 1.1) * s); ctx.clip();
    for (const side of [-1, 1]) {
      ctx.beginPath(); let first = true;
      const n = 600;
      for (let i = 0; i <= n; i++) {
        const t = i / n, lo = side < 0 ? -R - 1 : h + 1e-3, hi = side < 0 ? h - 1e-3 : R + 1;
        // denser sampling near the asymptote
        const x = side < 0 ? lo + (hi - lo) * Math.sqrt(t) : hi - (hi - lo) * Math.sqrt(1 - t);
        let y = a / (x - h) + k; y = Math.max(-60, Math.min(60, y));
        first ? ctx.moveTo(X(x), Y(y)) : ctx.lineTo(X(x), Y(y)); first = false;
      }
      ctx.stroke();
    }
    ctx.restore();
  };
  if (o.parent) curve(1, 0, 0, muted, W / 300, .45);
  if (o.asym !== false) {
    ctx.save(); ctx.strokeStyle = css('--red'); ctx.lineWidth = W / 260; ctx.setLineDash([W / 70, W / 110]);
    ctx.beginPath(); ctx.moveTo(X(o.h), Y(-R - .5)); ctx.lineTo(X(o.h), Y(R + .5));
    ctx.moveTo(X(-R - .5), Y(o.k)); ctx.lineTo(X(R + .5), Y(o.k)); ctx.stroke(); ctx.restore();
  }
  curve(o.a, o.h, o.k, css('--blue'), W / 150);
  if (o.pts) o.pts.forEach(p => {
    ctx.fillStyle = css('--blue'); ctx.strokeStyle = css('--field'); ctx.lineWidth = W / 300;
    ctx.beginPath(); ctx.arc(X(p[0]), Y(p[1]), W / 95, 0, 7); ctx.fill(); ctx.stroke();
  });
  if (o.point && Math.abs(o.point[1]) <= R + .5) {
    ctx.fillStyle = css('--gold'); ctx.strokeStyle = ink; ctx.lineWidth = W / 400;
    ctx.beginPath(); ctx.arc(X(o.point[0]), Y(o.point[1]), W / 70, 0, 7); ctx.fill(); ctx.stroke();
  }
  return {X, Y, s};
}
const redrawers = [];
const onTheme = f => { redrawers.push(f); f(); };
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => redrawers.forEach(f => f()));
document.fonts && document.fonts.ready.then(() => redrawers.forEach(f => f()));

/* hero */
onTheme(() => drawGraph($('heroCanvas'), {a: 1, h: 0, k: 0, labels: false, range: 6}));

/* ---------- 01 table detective ---------- */
(() => {
  const T = [
    {name: 'Notes A', x: [1, 2, 3, 4, 6, 12], y: [12, 6, 4, 3, 2, 1]},
    {name: 'Notes B', x: [1, 2, 3, 4, 6, 12], y: [20, 17, 14, 11, 8, 5]},
    {name: 'Table C', x: [2, 3, 5, 8], y: [6, 9, 15, 24]},
    {name: 'Table D', x: [0.5, 2, 4, 10], y: [40, 10, 5, 2]},
    {name: 'Table E', x: [-6, -3, 2, 9], y: [-3, -6, 9, 2]},
    {name: 'Table F', x: [1, 2, 4, 8], y: [16, 8, 2, 1]}
  ];
  T.forEach(t => {
    const p = t.x.map((x, i) => x * t.y[i]), q = t.x.map((x, i) => t.y[i] / x);
    t.p = p; t.q = q;
    t.type = p.every(v => near(v, p[0])) ? 'inverse' : q.every(v => near(v, q[0])) ? 'direct' : 'neither';
  });
  let cur = 0, showP = false, showQ = false, guess = null;
  const chips = $('tblChips'), tb = $('tblShow'), why = $('tblWhy');
  T.forEach((t, i) => { const b = document.createElement('button'); b.textContent = t.name; b.onclick = () => { cur = i; showP = showQ = false; guess = null; render(); }; chips.appendChild(b); });
  function render() {
    const t = T[cur];
    [...chips.children].forEach((b, i) => b.classList.toggle('sel', i === cur));
    let h = `<tr><th>x</th>${t.x.map(v => `<td>${fmt(v)}</td>`).join('')}</tr><tr><th>y</th>${t.y.map(v => `<td>${fmt(v)}</td>`).join('')}</tr>`;
    if (showP) h += `<tr class="calc"><th>x · y</th>${t.p.map(v => `<td>${fmt(v)}</td>`).join('')}</tr>`;
    if (showQ) h += `<tr class="calc"><th>y ÷ x</th>${t.q.map(v => `<td>${fmt(v)}</td>`).join('')}</tr>`;
    tb.innerHTML = h;
    document.querySelectorAll('#tblGuess button').forEach(b => b.classList.toggle('sel', b.dataset.g === guess));
    if (!guess) { why.className = 'explain'; why.innerHTML = 'Make your call, or reveal a row to investigate first.'; return; }
    const right = guess === t.type;
    why.className = 'explain ' + (right ? 'good' : 'bad');
    let msg = right ? '<span class="ok-t">Correct.</span> ' : '<span class="bad-t">Not quite.</span> ';
    if (t.type === 'inverse') msg += `Every product <span class="m"><i>x</i> · <i>y</i></span> is ${fmt(t.p[0])}, so this is an inverse variation with <span class="m"><i>k</i> = ${fmt(t.p[0])}</span>: <span class="m"><i>y</i> = ${fmt(t.p[0])}/<i>x</i></span>.`;
    else if (t.type === 'direct') msg += `Every quotient <span class="m"><i>y</i> ÷ <i>x</i></span> is ${fmt(t.q[0])}, so this is a direct variation: <span class="m"><i>y</i> = ${fmt(t.q[0])}<i>x</i></span>. Here <i>y</i> goes up as <i>x</i> goes up.`;
    else msg += `The products aren’t all the same and neither are the quotients, so it’s neither. ` + (t.name === 'Notes B' ? '<i>y</i> drops by 3 each step, so this table is linear, not inverse.' : t.name === 'Table F' ? 'It looks like halving, but <i>y</i> drops from 8 to 2 when <i>x</i> only doubles from 2 to 4. Products of 16, 16, 8, 8 aren’t constant.' : '');
    why.innerHTML = msg;
  }
  document.querySelectorAll('#tblGuess button').forEach(b => b.onclick = () => { guess = b.dataset.g; showP = showQ = true; render(); });
  $('tblProd').onclick = () => { showP = true; render(); };
  $('tblQuot').onclick = () => { showQ = true; render(); };
  render();
})();

/* ---------- 02 worked example + practice ---------- */
(() => {
  const steps = [...document.querySelectorAll('#exSteps .step')], btn = $('exNext');
  let n = 0;
  const render = () => { steps.forEach((s, i) => s.classList.toggle('shown', i < n)); btn.disabled = n >= steps.length; btn.textContent = n >= steps.length ? 'Done' : `Show step ${n + 1}`; };
  btn.onclick = () => { n++; render(); };
  $('exReset').onclick = () => { n = 0; render(); };
  render();
})();
(() => {
  const nice = v => Number.isFinite(v) && Math.abs(v * 100 - Math.round(v * 100)) < 1e-9 && v !== 0;
  let P;
  function gen() {
    for (;;) {
      const k = pick([12, 18, 20, 24, 30, 36, 40, 48, 60, 72, 0.8, 1.5, 4.5, -24, -36]);
      const x0 = pick([2, 3, 4, 5, 6, 8, 10, 12, -3, -4, -6]);
      const x1 = pick([2, 3, 4, 5, 6, 8, 9, 10, 12, 15, -2, -5, -8]);
      const y0 = k / x0, y1 = k / x1;
      if (x0 !== x1 && nice(y0) && nice(y1)) return {k, x0, y0: fmt(y0), x1, y1};
    }
  }
  function show(p) {
    P = p;
    $('kPrompt').innerHTML = `<i>x</i> and <i>y</i> vary inversely, and <span class="m"><i>x</i> = ${fmt(p.x0)}</span> when <span class="m"><i>y</i> = ${p.y0}</span>. Find <i>k</i>, then find <i>y</i> when <span class="m"><i>x</i> = ${fmt(p.x1)}</span>.`;
    ['kK', 'kY'].forEach(id => { $(id).value = ''; $(id).className = ''; });
    $('kWhy').className = 'explain'; $('kWhy').innerHTML = '';
  }
  $('kNew').onclick = () => show(gen());
  $('kTry').onclick = () => show({k: 3, x0: 6, y0: '1/2', x1: 15, y1: 0.2});
  $('kCheck').onclick = () => {
    const K = parseNum($('kK').value), Y = parseNum($('kY').value), x0 = P.x0, y0 = parseNum(P.y0);
    const kOk = near(K, P.k), yOk = near(Y, P.y1);
    $('kK').className = isNaN(K) ? '' : kOk ? 'ok' : 'bad';
    $('kY').className = isNaN(Y) ? '' : yOk ? 'ok' : 'bad';
    const w = $('kWhy');
    if (kOk && yOk) { w.className = 'explain good'; w.innerHTML = `<span class="ok-t">Both correct.</span> <span class="m"><i>k</i> = (${fmt(x0)})(${P.y0}) = ${fmt(P.k)}</span>, so <span class="m"><i>y</i> = ${fmt(P.k)}/<i>x</i></span> and <span class="m"><i>y</i> = ${fmt(P.k)}/${fmt(P.x1)} = ${fmt(P.y1)}</span>. Try another one.`; return; }
    w.className = 'explain bad';
    let m = '';
    if (isNaN(K)) m = 'Start with <i>k</i>. Multiply the <i>x</i> and <i>y</i> you were given. ';
    else if (!kOk) {
      if (near(K, y0 / x0) || near(K, x0 / y0)) m = 'It looks like you divided. That’s how you find <i>k</i> for <em>direct</em> variation. For inverse variation, multiply: <span class="m"><i>k</i> = <i>xy</i></span>. ';
      else if (near(K, -P.k)) m = 'Check the sign of <i>k</i>. A negative times a positive is negative. ';
      else m = '<i>k</i> isn’t right yet. Multiply the two given values: <span class="m"><i>k</i> = <i>xy</i></span>. ';
    } else m = '<span class="ok-t"><i>k</i> is right.</span> ';
    if (kOk && !isNaN(Y) && !yOk) {
      if (near(Y, P.k * P.x1)) m += 'For the new <i>y</i>, you multiplied by <i>x</i>. That would be direct variation. Divide instead: <span class="m"><i>y</i> = <i>k</i>/<i>x</i></span>.';
      else m += `Now substitute into <span class="m"><i>y</i> = ${fmt(P.k)}/<i>x</i></span> using the new <i>x</i>.`;
    } else if (kOk && isNaN(Y)) m += 'Now substitute the new <i>x</i> into <span class="m"><i>y</i> = <i>k</i>/<i>x</i></span>.';
    w.innerHTML = m;
  };
  show(gen());
})();

/* ---------- 03 parent function ---------- */
(() => {
  const cv = $('pCanvas'), sl = $('pX'), out = $('pXo'), rd = $('pRead'), why = $('pWhy');
  let geo;
  function draw() {
    const x = +sl.value, y = x === 0 ? null : 1 / x;
    geo = drawGraph(cv, {a: 1, h: 0, k: 0, point: y === null ? null : [x, y]});
    out.textContent = fmt(x);
    if (Math.abs(x) < 1e-9) {
      rd.innerHTML = `<i>x</i> = 0, &nbsp;<i>y</i> = 1/0 is <strong>undefined</strong>`;
      why.innerHTML = 'There’s no point here. You can’t divide by zero, so the graph has a break at <span class="m"><i>x</i> = 0</span>. That line is the <strong>vertical asymptote</strong>.';
      return;
    }
    rd.innerHTML = `<i>x</i> = ${fmt(x)}, &nbsp;<i>y</i> = 1/${fmt(x)} = ${fmt(y)}`;
    if (Math.abs(x) <= 0.5) why.innerHTML = `Close to 0, dividing 1 by a tiny number makes a ${y > 0 ? 'huge positive' : 'huge negative'} result. The point ${Math.abs(y) > 8 ? 'is off the top of the grid' : 'is climbing'}: the curve hugs the vertical asymptote <span class="m"><i>x</i> = 0</span>.`;
    else if (Math.abs(x) >= 4) why.innerHTML = `For large ${x > 0 ? 'positive' : 'negative'} <i>x</i>, <i>y</i> is very close to 0 but never reaches it. The curve hugs the horizontal asymptote <span class="m"><i>y</i> = 0</span>.`;
    else why.innerHTML = x > 0 ? 'Positive <i>x</i> gives positive <i>y</i>, so this branch is in Quadrant I.' : 'Negative <i>x</i> gives negative <i>y</i>, so this branch is in Quadrant III.';
  }
  sl.oninput = draw;
  document.querySelectorAll('#parent [data-x]').forEach(b => b.onclick = () => { sl.value = b.dataset.x; draw(); });
  const drag = e => {
    if (e.type === 'pointermove' && !e.buttons) return;
    const r = cv.getBoundingClientRect(), px = (e.clientX - r.left) * cv.width / r.width;
    let x = (px - cv.width / 2) / geo.s; x = Math.max(-8, Math.min(8, Math.round(x * 20) / 20));
    sl.value = x; draw();
  };
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); drag(e); });
  cv.addEventListener('pointermove', drag);
  onTheme(draw);
})();

/* ---------- 04 translations ---------- */
(() => {
  const A = $('sA'), H = $('sH'), K = $('sK'), cv = $('sCanvas');
  function draw() {
    let a = +A.value; const h = +H.value, k = +K.value;
    if (a === 0) { a = A.dataset.last === '1' ? -1 : 1; A.value = a; }
    A.dataset.last = a;
    $('sAo').textContent = fmt(a); $('sHo').textContent = fmt(h); $('sKo').textContent = fmt(k);
    $('sEq').innerHTML = eqHTML(a, h, k);
    drawGraph(cv, {a, h, k, parent: true, pts: [[h - 1, k - a], [h + 1, k + a]].filter(p => Math.abs(p[1]) <= 8.5)});
    $('sFacts').innerHTML = `<dt>Vertical asymptote</dt><dd><i>x</i> = ${fmt(h)}</dd><dt>Horizontal asymptote</dt><dd><i>y</i> = ${fmt(k)}</dd><dt>Domain</dt><dd>{<i>x</i> | <i>x</i> ≠ ${fmt(h)}}</dd><dt>Range</dt><dd>{<i>y</i> | <i>y</i> ≠ ${fmt(k)}}</dd>`;
    const moves = [];
    if (h) moves.push(`${h > 0 ? 'right' : 'left'} ${Math.abs(h)}`);
    if (k) moves.push(`${k > 0 ? 'up' : 'down'} ${Math.abs(k)}`);
    let w = moves.length ? `Compared with <span class="m"><i>y</i> = 1/<i>x</i></span> (gray), the graph moved <strong>${moves.join(' and ')}</strong>. ` : 'No shift: the center is still the origin. ';
    if (h) w += `The denominator is <span class="m"><i>x</i> ${h > 0 ? MINUS + ' ' + h : '+ ' + -h}</span>, which is zero when <span class="m"><i>x</i> = ${fmt(h)}</span>. `;
    if (Math.abs(a) > 1) w += `<span class="m">|<i>a</i>| = ${Math.abs(a)}</span> stretches the curves away from the center. `;
    if (a < 0) w += 'Because <i>a</i> is negative, the curves are flipped into the upper-left and lower-right corners. ';
    w += `The two blue dots are 1 unit left and right of the center, at height <span class="m"><i>k</i> ∓ <i>a</i></span>.`;
    $('sWhy').innerHTML = w;
  }
  [A, H, K].forEach(s => s.oninput = draw);
  document.querySelectorAll('#shift [data-p]').forEach(b => b.onclick = () => { const [a, h, k] = b.dataset.p.split(','); A.value = a; H.value = h; K.value = k; draw(); });
  onTheme(draw);
})();

/* ---------- 05 four facts ---------- */
(() => {
  let P, streak = 0, shown = false, last = '';
  const ids = ['rVA', 'rHA', 'rD', 'rR'];
  function gen() {
    let p;
    do {
      p = {a: pick([1, 1, 1, 2, 3, 4, -1, -1, -2]), h: randInt(-6, 6), k: randInt(-6, 6)};
    } while (p.h === 0 && p.k === 0 || JSON.stringify(p) === last);
    last = JSON.stringify(p); return p;
  }
  function draw() { if (shown) drawGraph($('rCanvas'), {a: P.a, h: P.h, k: P.k}); }
  function show(p) {
    P = p; shown = false; $('rGraphBox').style.display = 'none';
    $('rEq').innerHTML = eqHTML(p.a, p.h, p.k, 'f');
    ids.forEach(id => { $(id).value = ''; $(id).className = ''; });
    $('rWhy').className = 'explain'; $('rWhy').innerHTML = '';
  }
  $('rNew').onclick = () => show(gen());
  $('rShow').onclick = () => { shown = true; $('rGraphBox').style.display = 'block'; draw(); };
  $('rCheck').onclick = () => {
    const v = ids.map(id => parseNum($(id).value)), want = [P.h, P.k, P.h, P.k];
    const ok = v.map((x, i) => near(x, want[i]));
    ids.forEach((id, i) => $(id).className = isNaN(v[i]) ? '' : ok[i] ? 'ok' : 'bad');
    const w = $('rWhy');
    if (ok.every(Boolean)) {
      streak++; w.className = 'explain good';
      w.innerHTML = `<span class="ok-t">All four correct.</span> Center at <span class="m">(${fmt(P.h)}, ${fmt(P.k)})</span>. Press <strong>Show the graph</strong> to see it, or try a new one.`;
    } else {
      streak = 0; w.className = 'explain bad';
      const tips = [];
      if (v.some(isNaN)) tips.push('Fill in all four boxes with a number.');
      if (!ok[0] && near(v[0], -P.h) && P.h) tips.push(`<strong>Sign trap:</strong> the vertical asymptote is where the denominator equals zero. Solve <span class="m"><i>x</i> ${P.h > 0 ? MINUS + ' ' + P.h : '+ ' + -P.h} = 0</span>.`);
      else if (!ok[0] && near(v[0], P.k) && near(v[1], P.h)) tips.push('You swapped them. The vertical asymptote comes from the denominator, and the horizontal one from the number added at the end.');
      else if (!ok[0] && !isNaN(v[0])) tips.push('Vertical asymptote: what <i>x</i>-value makes the denominator zero?');
      if (!ok[1] && !isNaN(v[1]) && !(near(v[0], P.k) && near(v[1], P.h))) tips.push(near(v[1], P.a) ? 'The numerator is <i>a</i>, the stretch. It doesn’t move the horizontal asymptote.' : 'Horizontal asymptote: it’s the number added or subtracted after the fraction (0 if there isn’t one).');
      if ((!ok[2] && !isNaN(v[2])) || (!ok[3] && !isNaN(v[3]))) tips.push('The domain leaves out the vertical asymptote’s <i>x</i>. The range leaves out the horizontal asymptote’s <i>y</i>.');
      w.innerHTML = '<span class="bad-t">Not yet.</span> ' + tips.join(' ');
    }
    $('rStreak').textContent = streak ? `Streak: ${streak}` : '';
  };
  onTheme(draw);
  show(gen());
})();

/* ---------- 07 quiz ---------- */
(() => {
  const fr = (n, d) => `<span class="frac"><span>${n}</span><span>${d}</span></span>`;
  const Q = [
    {q: 'Which equation is an inverse variation?', opts: ['<i>y</i> = 5<i>x</i>', '<i>y</i> = ' + fr(5, '<i>x</i>'), '<i>y</i> = <i>x</i> + 5', '<i>y</i> = ' + fr('<i>x</i>', 5)], a: 1,
     why: 'Inverse variation has the form <span class="m"><i>y</i> = <i>k</i>/<i>x</i></span>, with <i>x</i> in the denominator. <span class="m"><i>y</i> = <i>x</i>/5</span> is direct variation with <span class="m"><i>k</i> = 1/5</span>.'},
    {q: 'In an inverse variation, <i>x</i> = 8 when <i>y</i> = 3. What is <i>k</i>?', opts: ['24', fr(8, 3), fr(3, 8), '11'], a: 0,
     why: 'For inverse variation, <span class="m"><i>k</i> = <i>xy</i> = 8 · 3 = 24</span>. Dividing gives the constant for direct variation.'},
    {q: 'Using the same inverse variation, what is <i>y</i> when <i>x</i> = 4?', opts: ['96', '12', '6', '32'], a: 2,
     why: '<span class="m"><i>y</i> = 24/4 = 6</span>. <i>x</i> was cut in half (8 to 4), so <i>y</i> doubled (3 to 6).'},
    {q: 'Which table shows an inverse variation?', opts: ['<i>x</i>: 1, 2, 3 &nbsp; <i>y</i>: 6, 3, 2', '<i>x</i>: 1, 2, 3 &nbsp; <i>y</i>: 6, 12, 18', '<i>x</i>: 1, 2, 3 &nbsp; <i>y</i>: 6, 5, 4', '<i>x</i>: 1, 2, 3 &nbsp; <i>y</i>: 6, 4, 2'], a: 0,
     why: 'The products are 6, 6, 6. The second table is direct (<span class="m"><i>y</i> = 6<i>x</i></span>). The last two go down but their products aren’t constant.'},
    {q: 'What is the vertical asymptote of ' + '<span class="m"><i>g</i>(<i>x</i>) = ' + fr(1, '<i>x</i> + 5') + ' − 2</span>?', opts: ['<i>x</i> = 5', '<i>x</i> = −5', '<i>x</i> = −2', '<i>x</i> = 2'], a: 1,
     why: 'The denominator <span class="m"><i>x</i> + 5</span> is zero when <span class="m"><i>x</i> = −5</span>. The plus sign means the graph moved left.'},
    {q: 'What is the horizontal asymptote of that same function?', opts: ['<i>y</i> = 0', '<i>y</i> = 2', '<i>y</i> = −2', '<i>y</i> = −5'], a: 2,
     why: 'The −2 added at the end shifts everything down 2, including the horizontal asymptote.'},
    {q: 'What is the range of ' + '<span class="m"><i>f</i>(<i>x</i>) = ' + fr(1, '<i>x</i> − 1') + ' + 4</span>?', opts: ['{<i>y</i> | <i>y</i> ≠ 4}', '{<i>y</i> | <i>y</i> ≠ 1}', '{<i>y</i> | <i>y</i> ≠ −1}', 'all real numbers'], a: 0,
     why: 'The range leaves out the horizontal asymptote, <span class="m"><i>y</i> = 4</span>. <span class="m">1/(<i>x</i> − 1)</span> is never 0, so <i>f</i>(<i>x</i>) is never 4.'},
    {q: 'Which is true about ' + '<span class="m"><i>g</i>(<i>x</i>) = −' + fr(3, '<i>x</i> − 2') + '</span>?', opts: ['Asymptotes <i>x</i> = −2 and <i>y</i> = −3', 'Asymptotes <i>x</i> = 2 and <i>y</i> = −3', 'Asymptotes <i>x</i> = 2 and <i>y</i> = 0, curves upper-left and lower-right', 'Asymptotes <i>x</i> = 2 and <i>y</i> = 0, curves upper-right and lower-left'], a: 2,
     why: 'Nothing is added at the end, so the horizontal asymptote is <span class="m"><i>y</i> = 0</span>. The vertical asymptote is <span class="m"><i>x</i> = 2</span>. Since <span class="m"><i>a</i> = −3</span> is negative, the curves flip into the upper-left and lower-right.'},
    {q: 'As <i>x</i> gets very large, what happens to <i>y</i> = 1/<i>x</i>?', opts: ['It gets very large', 'It gets close to 0', 'It equals 0', 'It gets close to 1'], a: 1,
     why: 'Dividing 1 by a huge number gives a tiny number, but it never actually equals 0. That’s why <span class="m"><i>y</i> = 0</span> is an asymptote.'}
  ];
  const box = $('quizBox'), sc = $('score');
  function build() {
    let right = 0, tried = 0;
    sc.textContent = `Score: 0 / ${Q.length}`;
    box.innerHTML = '';
    Q.forEach((item, qi) => {
      const d = document.createElement('div'); d.className = 'quiz';
      d.innerHTML = `<div class="q">${qi + 1}. ${item.q}</div><div class="opts"></div><div class="fb"></div>`;
      const opts = d.querySelector('.opts'), fb = d.querySelector('.fb');
      item.opts.forEach((o, oi) => {
        const b = document.createElement('button'); b.innerHTML = o;
        b.onclick = () => {
          opts.querySelectorAll('button').forEach(x => x.disabled = true);
          opts.children[item.a].classList.add('right');
          if (oi !== item.a) b.classList.add('wrong'); else right++;
          tried++;
          fb.innerHTML = (oi === item.a ? '<span class="ok-t">Correct.</span> ' : '<span class="bad-t">Not quite.</span> ') + item.why;
          fb.style.display = 'block';
          sc.textContent = `Score: ${right} / ${Q.length}` + (tried === Q.length ? (right === Q.length ? '. Perfect. You’re ready for the homework.' : '. Read the explanations, then reset and try again.') : '');
        };
        opts.appendChild(b);
      });
      box.appendChild(d);
    });
  }
  $('quizReset').onclick = build;
  build();
})();

/* ---------- 08 self-assessment ---------- */
(() => {
  const msg = [
    'That’s useful to know. Redo the labs in sections 02 and 05 until you can get a streak of 3, and bring one specific question to class.',
    'Pick the part that feels shakiest (finding <i>k</i>, or reading asymptotes) and do five more practice problems in section 02 or 05.',
    'You’re close. The usual slip at this level is the sign of <i>h</i>. Try to get a streak of 5 in section 05.',
    'Nice. Check one of your homework graphs by moving the sliders in section 04 to match it.',
    'Great. Explain to a classmate why <span class="m"><i>x</i> + 3</span> in the denominator moves the graph left.'
  ];
  const btns = [...document.querySelectorAll('#rating button')];
  btns.forEach((b, i) => b.onclick = () => { btns.forEach(x => x.classList.toggle('sel', x === b)); $('rateWhy').innerHTML = msg[i]; });
})();

/* ---------- nav highlight ---------- */
(() => {
  const links = [...document.querySelectorAll('nav a[href^="#"]')];
  const obs = new IntersectionObserver(es => {
    es.forEach(e => { if (e.isIntersecting) links.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id)); });
  }, {rootMargin: '-30% 0px -60% 0px'});
  links.forEach(a => { const s = document.querySelector(a.getAttribute('href')); if (s) obs.observe(s); });
})();
