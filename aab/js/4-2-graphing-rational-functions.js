/* AAB 4-2 Graphing Rational Functions (needs rational.js) */
const $ = id => document.getElementById(id);
const {MINUS, fmt, near, deg, lead, ev, parsePoly, polyHTML, factorHTML, roots, analyze, samplePoints,
  intervalText, rangeWords, rangeHasRounding, parseList, sameSet, removePoint} = Rat;
const X = '<i>x</i>', Y = '<i>y</i>';
const pick = a => a[Math.floor(Math.random() * a.length)];
const randInt = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const ALL = [{lo: -Infinity, hi: Infinity, loC: false, hiC: false}];
const fracHTML = (N, D, name = 'f') => `<i>${name}</i>(${X}) = <span class="frac"><span>${polyHTML(N)}</span><span>${polyHTML(D)}</span></span>`;
const joinAnd = a => a.length <= 1 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const xs = vals => joinAnd(vals.map(v => `${X} = ${fmt(v)}`));

/* ---------- drawing ---------- */
const css = v => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
function drawRat(cv, A, o = {}) {
  const ctx = cv.getContext('2d'), W = cv.width, R = o.R || 8, step = o.step ?? 6;
  const s = W / (2 * R + 1.4), Xp = x => W / 2 + x * s, Yp = y => W / 2 - y * s;
  const ink = css('--ink'), muted = css('--muted');
  ctx.clearRect(0, 0, W, W); ctx.fillStyle = css('--field'); ctx.fillRect(0, 0, W, W);
  ctx.lineWidth = Math.max(1, W / 560); ctx.strokeStyle = css('--line');
  for (let i = -R; i <= R; i++) {
    ctx.beginPath(); ctx.moveTo(Xp(i), Yp(-R - .5)); ctx.lineTo(Xp(i), Yp(R + .5)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(Xp(-R - .5), Yp(i)); ctx.lineTo(Xp(R + .5), Yp(i)); ctx.stroke();
  }
  ctx.strokeStyle = ink; ctx.lineWidth = W / 320;
  ctx.beginPath(); ctx.moveTo(Xp(-R - .5), Yp(0)); ctx.lineTo(Xp(R + .5), Yp(0)); ctx.moveTo(Xp(0), Yp(-R - .5)); ctx.lineTo(Xp(0), Yp(R + .5)); ctx.stroke();
  if (o.labels !== false) {
    ctx.fillStyle = muted; ctx.font = `${W / 44}px "Atkinson Hyperlegible", sans-serif`;
    const st = R > 8 ? 2 : 2;
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    for (let i = -R; i <= R; i += st) if (i) ctx.fillText(i < 0 ? MINUS + -i : i, Xp(i), Yp(0) + W / 170);
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    for (let i = -R; i <= R; i += st) if (i) ctx.fillText(i < 0 ? MINUS + -i : i, Xp(0) - W / 150, Yp(i));
  }
  if (!A) return;
  ctx.save();
  ctx.beginPath(); ctx.rect(Xp(-R - .55), Yp(R + .55), (2 * R + 1.1) * s, (2 * R + 1.1) * s); ctx.clip();
  /* asymptotes */
  ctx.strokeStyle = css('--red'); ctx.lineWidth = W / 280; ctx.setLineDash([W / 70, W / 110]);
  if (step >= 1) A.vas.forEach(v => { ctx.beginPath(); ctx.moveTo(Xp(v), Yp(-R - 1)); ctx.lineTo(Xp(v), Yp(R + 1)); ctx.stroke(); });
  if (step >= 2 && A.ha !== null) { ctx.beginPath(); ctx.moveTo(Xp(-R - 1), Yp(A.ha)); ctx.lineTo(Xp(R + 1), Yp(A.ha)); ctx.stroke(); }
  ctx.setLineDash([]);
  /* range band on the y-axis */
  if (step >= 6 && A.range && o.band !== false) {
    const g = css('--green');
    ctx.strokeStyle = g; ctx.globalAlpha = .5; ctx.lineWidth = W / 55; ctx.lineCap = 'butt';
    A.range.forEach(iv => {
      const lo = Math.max(iv.lo, -R - .5), hi = Math.min(iv.hi, R + .5);
      if (lo > hi) return;
      ctx.beginPath(); ctx.moveTo(Xp(0), Yp(lo)); ctx.lineTo(Xp(0), Yp(Math.max(hi, lo + .02))); ctx.stroke();
    });
    ctx.globalAlpha = 1; ctx.lineWidth = W / 300;
    A.range.forEach(iv => [[iv.lo, iv.loC], [iv.hi, iv.hiC]].forEach(([e, c]) => {
      if (!isFinite(e) || Math.abs(e) > R + .5) return;
      ctx.beginPath(); ctx.arc(Xp(0), Yp(e), W / 85, 0, 7);
      ctx.fillStyle = c ? g : css('--field'); ctx.fill(); ctx.strokeStyle = g; ctx.stroke();
    }));
  }
  /* curve */
  if (step >= 5) {
    ctx.strokeStyle = css('--blue'); ctx.lineWidth = W / 160; ctx.lineJoin = 'round';
    const cuts = A.vas.filter(v => v > -R - 1 && v < R + 1), edges = [-R - 1.5, ...cuts, R + 1.5];
    for (let i = 0; i < edges.length - 1; i++) {
      const lo = edges[i] + (i > 0 ? 1e-4 : 0), hi = edges[i + 1] - (i < edges.length - 2 ? 1e-4 : 0);
      ctx.beginPath(); const n = 900;
      for (let j = 0; j <= n; j++) {
        const t = (1 - Math.cos(Math.PI * j / n)) / 2, x = lo + (hi - lo) * t;
        const y = Math.max(-80, Math.min(80, A.f(x)));
        j ? ctx.lineTo(Xp(x), Yp(y)) : ctx.moveTo(Xp(x), Yp(y));
      }
      ctx.stroke();
    }
    (o.pts || []).forEach(p => { if (Math.abs(p.y) > R + .3) return; ctx.fillStyle = css('--blue'); ctx.beginPath(); ctx.arc(Xp(p.x), Yp(p.y), W / 120, 0, 7); ctx.fill(); });
  }
  const dot = (x, y) => { ctx.fillStyle = css('--gold'); ctx.strokeStyle = ink; ctx.lineWidth = W / 380; ctx.beginPath(); ctx.arc(Xp(x), Yp(y), W / 80, 0, 7); ctx.fill(); ctx.stroke(); };
  if (step >= 3) A.zeros.forEach(z => dot(z, 0));
  if (step >= 4 && A.yint !== null && Math.abs(A.yint) <= R + .3) dot(0, A.yint);
  ctx.restore();
}
const redrawers = [];
const onTheme = f => { redrawers.push(f); f(); };
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => redrawers.forEach(f => f()));
document.fonts && document.fonts.ready.then(() => redrawers.forEach(f => f()));

/* hero */
(() => { const A = analyze(parsePoly('x^2-1'), parsePoly('x^2-9')); onTheme(() => drawRat($('heroCanvas'), A, {R: 7, labels: false, step: 5})); })();

/* ---------- step text ---------- */
function solveText(P) {
  const d = deg(P), r = roots(P), vals = [...new Set(r.roots.map(v => +v.toFixed(9)))];
  if (d <= 0) return {html: `The ${'expression'} is the constant ${polyHTML(P)}, which is never 0.`, vals: []};
  if (d === 1) return {html: `${polyHTML(P)} = 0 &nbsp;→&nbsp; ${xs(vals)}`, vals};
  if (r.kind === 'none') return {html: `${polyHTML(P)} = 0 has no real solutions.`, vals: []};
  const fac = factorHTML(P);
  if (fac) return {html: `${polyHTML(P)} = 0 &nbsp;→&nbsp; ${fac} = 0 &nbsp;→&nbsp; ${vals.map(v => `${X} = ${fmt(v)}`).join(' or ')}`, vals};
  return {html: `${polyHTML(P)} = 0 doesn’t factor nicely. The quadratic formula gives ${vals.map(v => `${X} ≈ ${fmt(v)}`).join(' or ')}.`, vals};
}
function rangeExplain(A, R) {
  if (!A.range) return 'This graph has a slant asymptote, so its range isn’t part of this lesson.';
  const S = A.range, words = rangeWords(S), ha = A.ha;
  const round = rangeHasRounding(S) ? ' Endpoints that aren’t nice numbers are rounded to two decimal places.' : '';
  if (A.dD === 1) return `Every ${Y}-value except the horizontal asymptote, ${Y} = ${fmt(ha)}. A linear-over-linear graph never touches its horizontal asymptote.`;
  if (words === 'all real numbers') return `The green bar covers the whole ${Y}-axis: the graph reaches every ${Y}-value.` + (A.cross.length ? ` It even crosses its horizontal asymptote at ${xs(A.cross)}, so ${Y} = ${fmt(ha)} is included.` : '');
  if (words) return `Every ${Y}-value except ${Y} = ${fmt(ha)}: the graph gets closer and closer to its horizontal asymptote but never touches it.`;
  const parts = [];
  for (let i = 0; i < S.length - 1; i++) parts.push(`No part of the graph has ${Y}-values between ${fmt(S[i].hi)} and ${fmt(S[i + 1].lo)}.`);
  if (isFinite(S[0].lo)) parts.push(`The lowest point on the graph is at ${Y} = ${fmt(S[0].lo)}.`);
  if (isFinite(S[S.length - 1].hi)) parts.push(`The highest point on the graph is at ${Y} = ${fmt(S[S.length - 1].hi)}.`);
  const closed = S.flatMap(iv => [iv.loC && isFinite(iv.lo) ? iv.lo : null, iv.hiC && isFinite(iv.hi) ? iv.hi : null]).filter(v => v !== null);
  if (closed.length) parts.push(`${joinAnd(closed.map(v => `${Y} = ${fmt(v)}`))} ${closed.length > 1 ? 'are the heights of turning points' : 'is the height of a turning point'}, so ${closed.length > 1 ? 'they get brackets' : 'it gets a bracket'}.`);
  const open = S.flatMap(iv => [!iv.loC && isFinite(iv.lo) ? iv.lo : null, !iv.hiC && isFinite(iv.hi) ? iv.hi : null]).filter(v => v !== null);
  if (open.length && ha !== null && open.every(v => near(v, ha))) parts.push(`${Y} = ${fmt(ha)} is the horizontal asymptote, which the graph never reaches, so it gets a parenthesis.`);
  const off = S.flatMap(iv => [iv.lo, iv.hi]).filter(v => isFinite(v) && Math.abs(v) > R);
  if (off.length) parts.push(`(${joinAnd(off.map(fmt))} is off the edge of this grid, so you can’t see that turning point here.)`);
  if (A.cross.length) parts.push(`The graph crosses its horizontal asymptote at ${xs(A.cross)}.`);
  return parts.join(' ') + round;
}
function buildSteps(A, R) {
  const s = [];
  const den = solveText(A.D), num = solveText(A.N);
  s.push({t: 'Vertical asymptotes', b: `Set the denominator equal to 0: ${den.html}`,
    r: den.vals.length ? `Vertical asymptote${den.vals.length > 1 ? 's' : ''}: ${xs(den.vals)}` : 'No vertical asymptotes'});
  const dg = `The top has degree ${A.dN <= 0 ? 0 : A.dN} and the bottom has degree ${A.dD}.`;
  s.push({t: 'Horizontal asymptote', b: A.haCase === 1 ? `${dg} The top is smaller (Case 1), so the fraction shrinks toward 0.`
      : A.haCase === 3 ? `${dg} They match (Case 3), so divide the leading coefficients: ${Y} = ${fmt(lead(A.N))}/${fmt(lead(A.D))}.`
      : `${dg} The top is bigger (Case 2), so there’s no horizontal asymptote. (This graph has a slant asymptote, which isn’t part of this lesson.)`,
    r: A.ha === null ? 'No horizontal asymptote' : `Horizontal asymptote: ${Y} = ${fmt(A.ha)}`});
  s.push({t: `${X}-intercepts`, b: deg(A.N) <= 0 ? `The numerator is ${polyHTML(A.N)}. It’s never 0, so the graph never touches the ${X}-axis.` : `Set the numerator equal to 0: ${num.html}`,
    r: num.vals.length ? num.vals.map(v => `(${fmt(v)}, 0)`).join(', ') : `No ${X}-intercepts`});
  const N0 = ev(A.N, 0), D0 = ev(A.D, 0);
  s.push({t: `${Y}-intercept`, b: A.yint === null ? `${X} = 0 makes the denominator zero. It’s a vertical asymptote, so the graph never crosses the ${Y}-axis.`
      : `Substitute ${X} = 0: <i>f</i>(0) = ${fmt(N0)}/${fmt(D0)} = ${fmt(A.yint)}.`,
    r: A.yint === null ? `No ${Y}-intercept` : `(0, ${fmt(A.yint)})`});
  const pts = samplePoints(A, R);
  s.push({t: 'More points, then sketch', b: `Two points in every piece, so there are points on both sides of each vertical asymptote:
    <div class="scroll" style="margin:0"><table><tr><th>${X}</th>${pts.map(p => `<td>${fmt(p.x)}</td>`).join('')}</tr><tr><th><i>f</i>(${X})</th>${pts.map(p => `<td>${Math.abs(p.y) < 100 ? (Rat.isNice(p.y) ? fmt(p.y) : '≈ ' + fmt(p.y)) : 'big'}</td>`).join('')}</tr></table></div>`
    + (A.cross.length && A.ha !== null ? `<p style="margin:8px 0 0">The curve crosses ${Y} = ${fmt(A.ha)} at ${xs(A.cross)}. That’s allowed: a horizontal asymptote only describes the far ends.</p>` : ''),
    r: '', pts});
  const domain = A.vas.length ? `All real numbers except ${joinAnd(A.vas.map(fmt))}` : 'All real numbers';
  s.push({t: 'Domain and range', b: `<strong>Domain:</strong> leave out the vertical asymptotes. <strong>Range:</strong> ${rangeExplain(A, R)}`,
    r: `Domain: ${domain}<br>Range: ${A.range ? intervalText(A.range) + (rangeWords(A.range) ? ` <span class="muted" style="font-weight:400">(${rangeWords(A.range)})</span>` : '') : 'not part of this lesson'}`});
  return s;
}

/* ---------- graph lab ---------- */
function GraphLab(el, cfg) {
  const R = cfg.R || 10;
  el.innerHTML = `
    <div class="lab-title">${cfg.title}</div>
    <div class="chips"></div>
    <div class="fin"><span class="m"><i>f</i>(${X}) =</span>
      <span class="fracin"><input type="text" class="n" aria-label="numerator" autocomplete="off" spellcheck="false"><span class="bar"></span><input type="text" class="d" aria-label="denominator" autocomplete="off" spellcheck="false"></span>
      <button class="go">Graph it</button></div>
    <p class="hint">Or type your own. Use standard form and ^ for exponents, like <span class="m">2x^2 - 8</span>.</p>
    <div class="explain status"></div>
    <div class="glab-grid">
      <div><canvas width="1000" height="1000" aria-label="Graph"></canvas>
        <div class="legend"><span>f(x)</span><span class="asy">asymptotes</span><span class="dot">intercepts</span><span class="rng">range</span></div></div>
      <div><ol class="gsteps"></ol>
        <div class="row"><button class="primary next">Show step 1</button><button class="all">Show all</button><button class="reset">Start over</button></div></div>
    </div>`;
  const q = c => el.querySelector(c);
  const chips = q('.chips'), nIn = q('.n'), dIn = q('.d'), cv = q('canvas'), list = q('.gsteps'), status = q('.status'), nextB = q('.next');
  let A = null, steps = [], step = 0, pts = [];
  function draw() { drawRat(cv, A, {R, step, pts}); }
  function render() {
    list.innerHTML = steps.map((s, i) => `<li class="gstep ${i < step ? 'shown' : ''} ${i === step - 1 ? 'cur' : ''}"><div class="num">${i + 1}</div><div><strong>${s.t}</strong><div class="body">${s.b}${s.r ? `<div class="res">${s.r}</div>` : ''}</div></div></li>`).join('');
    nextB.disabled = !A || step >= steps.length;
    nextB.textContent = !A ? 'Show step 1' : step >= steps.length ? 'Done' : `Show step ${step + 1}`;
    draw();
  }
  function load(ns, ds, fromChip) {
    nIn.value = ns; dIn.value = ds;
    const N = parsePoly(ns), D = parsePoly(ds);
    status.className = 'explain status bad';
    A = null; steps = []; step = 0;
    if (!N || !D) status.innerHTML = 'I couldn’t read that. Type each polynomial in standard form, like <span class="m">x^2 + 2x - 15</span>.';
    else if (deg(D) < 1) status.innerHTML = 'The bottom needs an <i>x</i> in it, or there’s nothing to graph here.';
    else if (deg(D) > 2 || deg(N) > 3) status.innerHTML = 'Keep the bottom to degree 2 or less for this lesson.';
    else {
      const a = analyze(N, D);
      if (a.hole) status.innerHTML = `The top and bottom share a factor, so this graph has a <strong>hole</strong>. Holes aren’t part of this lesson. Try another.`;
      else {
        A = a; steps = buildSteps(A, R); pts = steps[4].pts;
        status.className = 'explain status';
        status.innerHTML = `${fracHTML(A.N, A.D)} &nbsp; <span class="muted">Press <strong>Show step 1</strong> and predict each answer before it appears.</span>`;
      }
    }
    [...chips.children].forEach(b => b.classList.toggle('sel', fromChip && b.dataset.n === ns && b.dataset.d === ds));
    render();
  }
  cfg.presets.forEach(([label, n, d]) => {
    const b = document.createElement('button'); b.className = 'chip-btn';
    b.innerHTML = label; b.dataset.n = n; b.dataset.d = d;
    b.onclick = () => load(n, d, true); chips.appendChild(b);
  });
  q('.go').onclick = () => load(nIn.value, dIn.value, false);
  [nIn, dIn].forEach(i => i.addEventListener('keydown', e => { if (e.key === 'Enter') load(nIn.value, dIn.value, false); }));
  nextB.onclick = () => { if (A && step < steps.length) { step++; render(); } };
  q('.all').onclick = () => { if (A) { step = steps.length; render(); } };
  q('.reset').onclick = () => { step = 0; render(); };
  onTheme(draw);
  load(cfg.presets[0][1], cfg.presets[0][2], true);
}
const lbl = (n, d) => `<span class="m">(${polyHTML(parsePoly(n))}) / (${polyHTML(parsePoly(d))})</span>`;
GraphLab($('labLin'), {title: 'Lab: graph it in six steps', R: 10, presets: [
  ['Worked example', '2x-4', 'x+1'],
  [lbl('3x+6', 'x-2'), '3x+6', 'x-2'],
  [lbl('-x+2', '2x+2'), '-x+2', '2x+2'],
  [lbl('4x', 'x+3'), '4x', 'x+3']]});
GraphLab($('labQuad'), {title: 'Lab: three pieces', R: 10, presets: [
  ['Notes Example 1', '4x^2-9', 'x^2+2x-15'],
  ['Notes Example 2', 'x^2-1', 'x^2-9'],
  [lbl('x^2-4', 'x^2-2x-3'), 'x^2-4', 'x^2-2x-3'],
  [lbl('-x^2+x+2', 'x^2-16'), '-x^2+x+2', 'x^2-16']]});
GraphLab($('labCase'), {title: 'Lab: Case 1 graphs', R: 10, presets: [
  ['Notes, last page', '3x-2', 'x^2+7x+12'],
  ['Notes Example 3b', 'x+2', '2x^2+4x-6'],
  ['Notes Case 1', 'x+4', 'x^2+1'],
  [lbl('6', 'x^2-4x'), '6', 'x^2-4x'],
  [lbl('-5', 'x^2-1'), '-5', 'x^2-1']]});

/* ---------- which case? ---------- */
(() => {
  const items = [
    ['Notes 3a', '2x^2+x-9', 'x^2-2x-8'], ['Notes 3b', 'x+2', '2x^2+4x-6'], ['Notes 3c', '2x^2-12x', 'x+5'],
    ['Function D', '5x', 'x^2-4'], ['Function E', '3x^2', 'x-1'], ['Function F', '-6x^2+1', '2x^2+3'],
    ['Function G', 'x^3+2', 'x^2+4'], ['Function H', '8x-1', '4x+5']].map(([name, n, d]) => ({name, N: parsePoly(n), D: parsePoly(d)}));
  let cur = 0, guess = null;
  const chips = $('caseChips'), why = $('caseWhy');
  items.forEach((it, i) => { const b = document.createElement('button'); b.textContent = it.name; b.onclick = () => { cur = i; guess = null; render(); }; chips.appendChild(b); });
  function render() {
    const it = items[cur], A = analyze(it.N, it.D);
    [...chips.children].forEach((b, i) => b.classList.toggle('sel', i === cur));
    $('caseEq').innerHTML = fracHTML(it.N, it.D);
    document.querySelectorAll('#caseBtns button').forEach(b => b.classList.toggle('sel', +b.dataset.c === guess));
    if (!guess) { why.className = 'explain'; why.innerHTML = 'Compare the highest powers of <i>x</i> on top and bottom.'; $('caseTblBox').style.display = 'none'; return; }
    const ok = guess === A.haCase;
    why.className = 'explain ' + (ok ? 'good' : 'bad');
    const dg = `The top has degree ${A.dN} and the bottom has degree ${A.dD}`;
    why.innerHTML = (ok ? '<span class="ok-t">Correct.</span> ' : '<span class="bad-t">Not quite.</span> ') +
      (A.haCase === 1 ? `${dg}. The top is smaller, so the horizontal asymptote is ${Y} = 0.`
      : A.haCase === 2 ? `${dg}. The top is bigger, so there’s no horizontal asymptote. Look at the table: the values keep growing.`
      : `${dg}. They match, so divide the leading coefficients: ${Y} = ${fmt(lead(it.N))}/${fmt(lead(it.D))} = ${fmt(A.ha)}.`);
    const xv = [10, 100, 1000, 10000];
    $('caseTbl').innerHTML = `<tr><th>x</th>${xv.map(v => `<td>${v.toLocaleString()}</td>`).join('')}</tr><tr class="calc"><th>f(x)</th>${xv.map(v => { const y = A.f(v); return `<td>${Math.abs(y) >= 1000 ? Math.round(y).toLocaleString().replace('-', MINUS) : fmt(+y.toFixed(4))}</td>`; }).join('')}</tr>`;
    $('caseTblBox').style.display = 'block';
  }
  document.querySelectorAll('#caseBtns button').forEach(b => b.onclick = () => { guess = +b.dataset.c; render(); });
  $('caseNext').onclick = () => { cur = (cur + 1) % items.length; guess = null; render(); };
  render();
})();

/* ---------- practice ---------- */
(() => {
  let type = 'lin', A = null, last = '', streak = 0, rangeDone = false;
  const ids = ['pVA', 'pHA', 'pXI', 'pYI', 'pD'];
  const mul = (p, q) => { const r = new Array(p.length + q.length - 1).fill(0); p.forEach((a, i) => q.forEach((b, j) => r[i + j] += a * b)); return r; };
  const lin = (k, r) => [-k * r, k];
  function gen(t) {
    for (let tries = 0; tries < 500; tries++) {
      let N, D;
      if (t === 'lin') {
        const a = pick([1, 2, 3, -1, -2, -3]), r = randInt(-5, 5), c = pick([1, 1, 1, 2, -1]), s = randInt(-5, 5);
        if (s === r || (c === 2 && Math.abs(s) > 4)) continue;
        N = lin(a, r); D = lin(c, s);
      } else if (t === 'quad') {
        const a = pick([1, 1, 2, -1, -2]), r1 = randInt(-5, 5), r2 = randInt(-5, 5), s1 = randInt(-5, 5), s2 = randInt(-5, 5);
        if (r1 === r2 || s1 === s2 || Math.abs(s1 - s2) < 2) continue;
        N = mul(lin(a, r1), [-r2, 1]); D = mul([-s1, 1], [-s2, 1]);
      } else {
        const s1 = randInt(-4, 4), s2 = randInt(-4, 4);
        if (s1 === s2 || Math.abs(s1 - s2) < 2) continue;
        N = Math.random() < .5 ? [pick([2, 3, 4, 6, -2, -3, -4, -6])] : lin(pick([1, 2, -1, 3]), randInt(-4, 4));
        D = mul([-s1, 1], [-s2, 1]);
      }
      const a = analyze(N, D), key = JSON.stringify([N, D]);
      if (a.hole || key === last || !a.range) continue;
      last = key; return a;
    }
  }
  function show() {
    const t = type === 'mix' ? pick(['lin', 'quad', 'case1']) : type;
    A = gen(t); rangeDone = false;
    $('pEq').innerHTML = fracHTML(A.N, A.D);
    ids.forEach(id => { $(id).value = ''; $(id).className = ''; });
    $('pWhy').className = 'explain'; $('pWhy').innerHTML = '';
    $('pGraphBox').style.display = 'none';
    document.querySelectorAll('#pType button').forEach(b => b.classList.toggle('sel', b.dataset.t === type));
  }
  function draw() { if (A && $('pGraphBox').style.display !== 'none') drawRat($('pCanvas'), A, {R: 8, step: rangeDone ? 6 : 5}); }
  document.querySelectorAll('#pType button').forEach(b => b.onclick = () => { type = b.dataset.t; show(); });
  $('pNew').onclick = show;
  $('pCheck').onclick = () => {
    const got = ids.map(id => parseList($(id).value));
    const want = [A.vas, A.ha === null ? [] : [A.ha], A.zeros, A.yint === null ? [] : [A.yint], A.vas];
    const ok = got.map((g, i) => g !== null && sameSet(g, want[i]));
    ids.forEach((id, i) => $(id).className = got[i] === null ? '' : ok[i] ? 'ok' : 'bad');
    const w = $('pWhy');
    if (ok.every(Boolean)) {
      streak++; w.className = 'explain good';
      w.innerHTML = `<span class="ok-t">All five correct.</span> Now press <strong>Show the graph</strong> and find the range.`;
    } else {
      streak = 0; w.className = 'explain bad';
      const tips = [], neg = a => a.map(v => -v), [va, ha, xi, yi, dm] = got;
      if (got.some(g => g === null)) tips.push('Fill in every box with numbers, or <strong>none</strong>.');
      if (va && !ok[0]) {
        if (A.vas.some(v => v !== 0) && sameSet(va, neg(A.vas))) tips.push('<strong>Vertical asymptotes:</strong> check your signs. Solve “denominator = 0”, don’t just copy the numbers from the factors.');
        else if (sameSet(va, A.zeros) && A.zeros.length) tips.push('<strong>Vertical asymptotes</strong> come from the <em>denominator</em>. You used the numerator.');
        else tips.push('<strong>Vertical asymptotes:</strong> set the denominator equal to 0, factor, and solve.');
      }
      if (ha && !ok[1]) {
        const l = lead(A.N) / lead(A.D);
        if (A.haCase === 1 && ha.length === 1 && near(ha[0], l)) tips.push('<strong>Horizontal asymptote:</strong> compare degrees first. The top’s degree is smaller, so it’s Case 1.');
        else if (A.yint !== null && ha.length === 1 && near(ha[0], A.yint)) tips.push('<strong>Horizontal asymptote:</strong> you divided the constants, which gives the <em>y</em>-intercept. Use the leading coefficients.');
        else if (A.haCase === 3 && ha.length === 1 && near(ha[0], 1 / l)) tips.push('<strong>Horizontal asymptote:</strong> that’s upside down. Divide top by bottom.');
        else tips.push(`<strong>Horizontal asymptote:</strong> the top has degree ${A.dN <= 0 ? 0 : A.dN} and the bottom has degree ${A.dD}. Which case is that?`);
      }
      if (xi && !ok[2]) {
        if (!A.zeros.length) tips.push('<strong><em>x</em>-intercepts:</strong> the numerator is a constant, so it’s never 0.');
        else if (sameSet(xi, A.vas)) tips.push('<strong><em>x</em>-intercepts</strong> come from the <em>numerator</em>. You used the denominator.');
        else if (sameSet(xi, neg(A.zeros))) tips.push('<strong><em>x</em>-intercepts:</strong> check your signs when you solve “numerator = 0”.');
        else tips.push('<strong><em>x</em>-intercepts:</strong> set the numerator equal to 0 and solve.');
      }
      if (yi && !ok[3]) {
        if (A.yint === null) tips.push(`<strong><em>y</em>-intercept:</strong> what happens to the denominator when <em>x</em> = 0?`);
        else if (A.ha !== null && yi.length === 1 && near(yi[0], A.ha)) tips.push('<strong><em>y</em>-intercept:</strong> that’s the horizontal asymptote. Substitute <em>x</em> = 0 instead.');
        else tips.push('<strong><em>y</em>-intercept:</strong> substitute <em>x</em> = 0 into the top and the bottom, then divide.');
      }
      if (dm && !ok[4]) tips.push(sameSet(dm, A.zeros) && A.zeros.length ? '<strong>Domain:</strong> the values to leave out make the <em>denominator</em> zero.' : '<strong>Domain:</strong> leave out exactly the vertical asymptotes.');
      w.innerHTML = '<span class="bad-t">Not yet.</span> ' + tips.join(' ');
    }
    $('pStreak').textContent = streak ? `Streak: ${streak}` : '';
  };
  $('pShow').onclick = () => {
    $('pGraphBox').style.display = 'block'; draw();
    const right = intervalText(A.range);
    const opts = [right];
    const add = S => { const t = intervalText(S); if (!opts.includes(t)) opts.push(t); };
    if (A.ha !== null) add(removePoint(ALL, A.ha));
    add(ALL);
    if (A.vas.length) add(removePoint(ALL, A.vas[0]));
    if (opts.length < 4 && A.zeros.length) add(removePoint(ALL, A.zeros[0]));
    const box = $('pRange'), rw = $('pRangeWhy');
    box.innerHTML = ''; rw.className = 'explain'; rw.innerHTML = rangeHasRounding(A.range) ? 'Some endpoints are rounded to two decimal places.' : '';
    shuffle(opts.slice(0, 4)).forEach(o => {
      const b = document.createElement('button'); b.textContent = o;
      b.onclick = () => {
        box.querySelectorAll('button').forEach(x => { x.disabled = true; if (x.textContent === right) x.classList.add('right'); });
        if (o !== right) b.classList.add('wrong');
        rangeDone = true; draw();
        let msg = rangeExplain(A, 8);
        const haText = A.ha !== null ? intervalText(removePoint(ALL, A.ha)) : null;
        if (o !== right && o === haText) msg = 'That would be true for linear over linear, but this graph is different. ' + msg;
        else if (o !== right && A.vas.length && o === intervalText(removePoint(ALL, A.vas[0]))) msg = 'That option leaves out a vertical asymptote, which is a domain idea. Range is about <em>y</em>-values. ' + msg;
        rw.className = 'explain ' + (o === right ? 'good' : 'bad');
        rw.innerHTML = (o === right ? '<span class="ok-t">Correct.</span> ' : '<span class="bad-t">Not quite.</span> ') + msg + ' The green bar on the <em>y</em>-axis shows the range.';
      };
      box.appendChild(b);
    });
  };
  onTheme(draw);
  show();
})();

/* ---------- quiz ---------- */
(() => {
  const fr = (n, d) => `<span class="frac"><span>${n}</span><span>${d}</span></span>`;
  const f = (n, d) => `<span class="m"><i>f</i>(${X}) = ${fr(polyHTML(parsePoly(n)), polyHTML(parsePoly(d)))}</span>`;
  const Q = [
    {q: `What are the vertical asymptotes of ${f('x+2', 'x^2-4x-5')}?`, opts: [`${X} = 5 and ${X} = −1`, `${X} = −5 and ${X} = 1`, `${X} = −2`, `${X} = 5 only`], a: 0,
     why: `Set the bottom equal to 0: <span class="m">(${X} − 5)(${X} + 1) = 0</span>, so <span class="m">${X} = 5</span> or <span class="m">${X} = −1</span>. The −2 comes from the top, so it’s an <i>x</i>-intercept.`},
    {q: `What is the horizontal asymptote of ${f('6x^2-1', '3x^2+x')}?`, opts: [`${Y} = 2`, `${Y} = 6`, `${Y} = 0`, 'none'], a: 0,
     why: 'Both are degree 2 (Case 3), so divide the leading coefficients: <span class="m">6/3 = 2</span>.'},
    {q: `What is the horizontal asymptote of ${f('x-7', 'x^2+3')}?`, opts: [`${Y} = 0`, `${Y} = 1`, `${Y} = −7/3`, 'none'], a: 0,
     why: 'The top has degree 1 and the bottom has degree 2. A smaller top is Case 1, so <span class="m"><i>y</i> = 0</span>.'},
    {q: `What is the horizontal asymptote of ${f('x^3+1', 'x^2-4')}?`, opts: ['none', `${Y} = 1`, `${Y} = 0`, `${Y} = −1/4`], a: 0,
     why: 'The top’s degree is bigger (Case 2), so there’s no horizontal asymptote.'},
    {q: `What are the <i>x</i>-intercepts of ${f('x^2-9', 'x^2-x-2')}?`, opts: [`${X} = 3 and ${X} = −3`, `${X} = 2 and ${X} = −1`, `${X} = 9`, 'none'], a: 0,
     why: 'Set the top equal to 0: <span class="m">(<i>x</i> − 3)(<i>x</i> + 3) = 0</span>. The values 2 and −1 come from the bottom, so they’re vertical asymptotes.'},
    {q: `What is the <i>y</i>-intercept of ${f('2x-6', 'x+3')}?`, opts: ['−2', '2', '−3', 'none'], a: 0,
     why: 'Substitute <span class="m"><i>x</i> = 0</span>: <span class="m">−6/3 = −2</span>. The 2 is the horizontal asymptote, which comes from the leading coefficients.'},
    {q: 'Which function has <strong>no</strong> <i>y</i>-intercept?', opts: [f('5', 'x^2+2x'), f('5', 'x^2+2'), f('x+5', 'x-2'), f('x', 'x+5')], a: 0,
     why: 'In <span class="m">5/(<i>x</i><sup>2</sup> + 2<i>x</i>)</span>, the bottom is 0 when <span class="m"><i>x</i> = 0</span>, so <span class="m"><i>x</i> = 0</span> is a vertical asymptote. The last option has a <i>y</i>-intercept at the origin.'},
    {q: `What is the domain of ${f('x+1', 'x^2-9')}?`, opts: ['all real numbers except 3 and −3', 'all real numbers except −1', 'all real numbers except 9', 'all real numbers'], a: 0,
     why: 'The domain leaves out the values that make the denominator zero: <span class="m"><i>x</i><sup>2</sup> − 9 = 0</span> gives <span class="m"><i>x</i> = ±3</span>.'},
    {q: `What is the range of ${f('x+1', 'x-3')}?`, opts: ['all real numbers except 1', 'all real numbers except 3', 'all real numbers except −1', 'all real numbers'], a: 0,
     why: 'Linear over linear: the range is everything except the horizontal asymptote, <span class="m"><i>y</i> = 1/1 = 1</span>. The 3 is a vertical asymptote, which belongs to the domain.'},
    {q: 'True or false: a graph can never cross its horizontal asymptote.', opts: ['True', 'False'], a: 1,
     why: 'False. A horizontal asymptote only describes the far left and far right. Notes Example 1 crosses <span class="m"><i>y</i> = 4</span> at <span class="m"><i>x</i> = 51/8</span>. Vertical asymptotes are the ones a graph never crosses.'}
  ];
  const box = $('quizBox'), sc = $('score');
  function build() {
    let right = 0, tried = 0;
    sc.textContent = `Score: 0 / ${Q.length}`; box.innerHTML = '';
    Q.forEach((item, qi) => {
      const d = document.createElement('div'); d.className = 'quiz';
      d.innerHTML = `<div class="q">${qi + 1}. ${item.q}</div><div class="opts"></div><div class="fb"></div>`;
      const opts = d.querySelector('.opts'), fb = d.querySelector('.fb');
      const order = item.opts.length > 2 ? shuffle(item.opts.map((_, i) => i)) : item.opts.map((_, i) => i);
      order.forEach(oi => { const o = item.opts[oi];
        const b = document.createElement('button'); b.innerHTML = o;
        b.onclick = () => {
          opts.querySelectorAll('button').forEach(x => x.disabled = true);
          opts.children[order.indexOf(item.a)].classList.add('right');
          if (oi !== item.a) b.classList.add('wrong'); else right++;
          tried++;
          fb.innerHTML = (oi === item.a ? '<span class="ok-t">Correct.</span> ' : '<span class="bad-t">Not quite.</span> ') + item.why;
          fb.style.display = 'block';
          sc.textContent = `Score: ${right} / ${Q.length}` + (tried === Q.length ? (right === Q.length ? '. Perfect. You’re ready for the practice.' : '. Read the explanations, then reset and try again.') : '');
        };
        opts.appendChild(b);
      });
      box.appendChild(d);
    });
  }
  $('quizReset').onclick = build; build();
})();

/* ---------- self-assessment ---------- */
(() => {
  const msg = [
    'Thanks for being honest. Step through the notes examples in sections 02 and 03 one step at a time, predicting each answer, and bring one specific question to class.',
    'Pick the part that feels shakiest (asymptotes, intercepts, or range) and do five practice problems in section 05 focused on it.',
    'You’re close. Try for a streak of 3 in section 05 on Mixed, and make sure you can get the range right from the graph.',
    'Nice. Type one of your homework problems into a lab above and check all six facts.',
    'Great. Explain to a classmate why a graph can cross its horizontal asymptote but never a vertical one.'
  ];
  const btns = [...document.querySelectorAll('#rating button')];
  btns.forEach((b, i) => b.onclick = () => { btns.forEach(x => x.classList.toggle('sel', x === b)); $('rateWhy').innerHTML = msg[i]; });
})();

/* ---------- nav highlight ---------- */
(() => {
  const links = [...document.querySelectorAll('nav a[href^="#"]')];
  const obs = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) links.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id)); }), {rootMargin: '-30% 0px -60% 0px'});
  links.forEach(a => { const s = document.querySelector(a.getAttribute('href')); if (s) obs.observe(s); });
})();
