/* Rational-function engine for the AAB Topic 4 pages.
   Polynomials are arrays of coefficients, lowest degree first: 4x^2 - 9  ->  [-9, 0, 4]. */
(function (root) {
  const EPS = 1e-9, MINUS = '−';
  const clean = p => { const q = p.map(c => Math.abs(c) < EPS ? 0 : c); while (q.length > 1 && q[q.length - 1] === 0) q.pop(); return q; };
  const deg = p => { const q = clean(p); return q.length === 1 && q[0] === 0 ? -Infinity : q.length - 1; };
  const lead = p => { const q = clean(p); return q[q.length - 1]; };
  const ev = (p, x) => p.reduceRight((a, c) => a * x + c, 0);
  const near = (a, b, t = 1e-7) => Math.abs(a - b) < t * Math.max(1, Math.abs(a), Math.abs(b));

  /* ---------- numbers ---------- */
  function toFrac(v) {
    if (!isFinite(v)) return null;
    for (let q = 1; q <= 24; q++) { const p = Math.round(v * q); if (Math.abs(v * q - p) < 1e-7) return [p, q]; }
    return null;
  }
  function fmt(v) {
    if (v === null || v === undefined || !isFinite(v)) return '—';
    const f = toFrac(v);
    const s = f ? (f[1] === 1 ? String(Math.abs(f[0])) : `${Math.abs(f[0])}/${f[1]}`) : String(+Math.abs(v).toFixed(2));
    return (v < -EPS ? MINUS : '') + s;
  }
  const isNice = v => !!toFrac(v);
  function parseNum(raw) {
    let s = String(raw == null ? '' : raw).trim().toLowerCase().replace(/[−–—]/g, '-').replace(/\s+/g, '');
    if (s === '') return NaN;
    const f = s.match(/^(-?)\(?(-?\d*\.?\d+)\)?\/\(?(-?\d*\.?\d+)\)?$/);
    if (f) { const v = parseFloat(f[2]) / parseFloat(f[3]); return f[1] ? -v : v; }
    if (/^-?\d*\.?\d+$/.test(s)) return parseFloat(s);
    return NaN;
  }
  /* "3, -2"  or  "x = 3 and x = -2"  ->  [3, -2];  "none" -> [] ; bad -> null */
  function parseList(raw) {
    const s = String(raw || '').toLowerCase().replace(/[−–—]/g, '-').trim();
    if (/^(none|no|no ?[a-z ]*|dne|n\/a|ø|∅|\{\}|-)$/.test(s)) return [];
    if (s === '') return null;
    const parts = s.replace(/[xy]\s*=\s*/g, '').replace(/\band\b|;|\bor\b/g, ',').replace(/[()]/g, '').split(',').map(t => t.trim()).filter(Boolean);
    const out = parts.map(parseNum);
    return out.some(isNaN) ? null : out;
  }
  const sameSet = (a, b) => a.length === b.length && a.every(x => b.some(y => near(x, y))) && b.every(y => a.some(x => near(x, y)));

  /* ---------- polynomial input ---------- */
  function parsePoly(raw) {
    let s = String(raw || '').toLowerCase().replace(/[−–—]/g, '-').replace(/²/g, '^2').replace(/³/g, '^3').replace(/\*\*/g, '^').replace(/[\s*]/g, '');
    if (!s) return null;
    if (!/^[-+0-9.x^/]+$/.test(s)) return null;
    const terms = s.match(/[+-]?[^+-]+/g);
    if (!terms || terms.join('') !== s) return null;
    const p = [0, 0, 0, 0];
    for (const t of terms) {
      const m = t.match(/^([+-]?)(\d*\.?\d*(?:\/\d+)?)(x(?:\^(\d))?)?$/);
      if (!m || (m[2] === '' && !m[3])) return null;
      let c = m[2] === '' ? 1 : parseNum(m[2]);
      if (isNaN(c)) return null;
      if (m[1] === '-') c = -c;
      const e = m[3] ? (m[4] ? +m[4] : 1) : 0;
      if (e > 3) return null;
      p[e] += c;
    }
    return clean(p);
  }

  /* ---------- display ---------- */
  const X = '<i>x</i>';
  function polyHTML(p) {
    p = clean(p);
    if (deg(p) === -Infinity) return '0';
    let out = '';
    for (let e = p.length - 1; e >= 0; e--) {
      const c = p[e]; if (c === 0) continue;
      const a = Math.abs(c), first = out === '';
      const sign = c < 0 ? (first ? MINUS : ` ${MINUS} `) : (first ? '' : ' + ');
      const num = (a === 1 && e > 0) ? '' : fmt(a);
      out += sign + num + (e === 0 ? '' : X + (e > 1 ? `<sup>${e}</sup>` : ''));
    }
    return out;
  }
  /* factor (q x - p) for a rational root p/q */
  function linFactor(r) {
    if (near(r, 0)) return X;
    const [p, q] = toFrac(r);
    return `(${q === 1 ? '' : q}${X} ${p > 0 ? MINUS : '+'} ${Math.abs(p)})`;
  }
  /* factored form as HTML when every real root is rational; otherwise null */
  function factorHTML(p) {
    p = clean(p);
    const d = deg(p);
    if (d <= 0) return polyHTML(p);
    const rr = roots(p);
    if (rr.kind !== 'rational' || rr.roots.length !== d) return null;
    let k = lead(p), body = '';
    const groups = [];
    rr.roots.forEach(r => { const g = groups.find(g => near(g.r, r)); g ? g.n++ : groups.push({r, n: 1}); });
    groups.forEach(g => { k /= Math.pow(toFrac(g.r)[1], g.n); body += linFactor(g.r) + (g.n > 1 ? `<sup>${g.n}</sup>` : ''); });
    if (d === 1 && groups[0] && near(k, lead(p)) && toFrac(groups[0].r)[1] === 1) { /* keep 2x + 4 as 2(x + 2) */ }
    const kk = near(k, 1) ? '' : near(k, -1) ? MINUS : fmt(k);
    if (groups.length === 1 && groups[0].n === 1 && body.startsWith('(') && kk === '') body = body.slice(1, -1);
    return kk + body;
  }

  /* ---------- roots (degree <= 3) ---------- */
  function roots(p) {
    p = clean(p);
    const d = deg(p);
    if (d === -Infinity) return {roots: [], kind: 'all'};
    if (d === 0) return {roots: [], kind: 'none'};
    let rs = [];
    if (d === 1) rs = [-p[0] / p[1]];
    else if (d === 2) {
      const [c, b, a] = p, disc = b * b - 4 * a * c;
      if (disc < -EPS) return {roots: [], kind: 'none'};
      if (Math.abs(disc) <= EPS) rs = [-b / (2 * a), -b / (2 * a)];
      else { const s = Math.sqrt(disc); rs = [(-b - s) / (2 * a), (-b + s) / (2 * a)]; }
    } else {
      /* cubic: scan for sign changes, then bisect */
      const f = x => ev(p, x);
      let prev = -60, fp = f(prev);
      for (let x = -60 + 0.01; x <= 60; x += 0.01) {
        const fx = f(x);
        if (Math.abs(fx) < 1e-12) { rs.push(x); }
        else if (fp * fx < 0) { let lo = prev, hi = x; for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; (f(lo) * f(m) <= 0) ? hi = m : lo = m; } rs.push((lo + hi) / 2); }
        prev = x; fp = fx;
      }
      rs = rs.map(r => { const fr = toFrac(r); return fr && Math.abs(r - fr[0] / fr[1]) < 1e-6 ? fr[0] / fr[1] : r; });
    }
    rs.sort((a, b) => a - b);
    return {roots: rs, kind: rs.every(isNice) ? 'rational' : 'irrational'};
  }
  const uniq = a => a.filter((v, i) => a.findIndex(w => near(v, w)) === i);

  /* ---------- range (degree <= 2 over degree <= 2, top degree <= bottom degree, no holes) ---------- */
  function solveGE0(a, b, c) {
    const I = (lo, hi, loC, hiC) => ({lo, hi, loC, hiC});
    if (Math.abs(a) < EPS) {
      if (Math.abs(b) < EPS) return c >= -EPS ? [I(-Infinity, Infinity, false, false)] : [];
      const r = -c / b;
      return b > 0 ? [I(r, Infinity, true, false)] : [I(-Infinity, r, false, true)];
    }
    const disc = b * b - 4 * a * c;
    if (a > 0) {
      if (disc <= EPS) return [I(-Infinity, Infinity, false, false)];
      const s = Math.sqrt(disc), r1 = (-b - s) / (2 * a), r2 = (-b + s) / (2 * a);
      return [I(-Infinity, Math.min(r1, r2), false, true), I(Math.max(r1, r2), Infinity, true, false)];
    }
    if (disc < -EPS) return [];
    if (Math.abs(disc) <= EPS) { const r = -b / (2 * a); return [I(r, r, true, true)]; }
    const s = Math.sqrt(disc), r1 = (-b - s) / (2 * a), r2 = (-b + s) / (2 * a);
    return [I(Math.min(r1, r2), Math.max(r1, r2), true, true)];
  }
  function removePoint(S, y) {
    const out = [];
    S.forEach(iv => {
      const inside = (y > iv.lo || (near(y, iv.lo) && iv.loC)) && (y < iv.hi || (near(y, iv.hi) && iv.hiC));
      if (!inside) return out.push(iv);
      if (near(iv.lo, iv.hi)) return;
      if (near(y, iv.lo)) return out.push({...iv, lo: y, loC: false});
      if (near(y, iv.hi)) return out.push({...iv, hi: y, hiC: false});
      out.push({lo: iv.lo, hi: y, loC: iv.loC, hiC: false}, {lo: y, hi: iv.hi, loC: false, hiC: iv.hiC});
    });
    return out;
  }
  function rangeOf(N, D) {
    const dN = deg(N), dD = deg(D);
    if (dD < 1 || dD > 2 || dN > dD) return null;
    const n = [N[0] || 0, N[1] || 0, N[2] || 0], d = [D[0] || 0, D[1] || 0, D[2] || 0];
    if (dD === 1) {
      /* (n1 x + n0)/(d1 x + d0): every y except n1/d1 */
      return removePoint([{lo: -Infinity, hi: Infinity, loC: false, hiC: false}], n[1] / d[1]);
    }
    /* y is in the range when (n2 - y d2)x^2 + (n1 - y d1)x + (n0 - y d0) = 0 has a real solution */
    const q2 = d[1] * d[1] - 4 * d[2] * d[0];
    const q1 = -2 * n[1] * d[1] + 4 * (n[2] * d[0] + d[2] * n[0]);
    const q0 = n[1] * n[1] - 4 * n[2] * n[0];
    let S = solveGE0(q2, q1, q0);
    const y0 = n[2] / d[2], B0 = n[1] - d[1] * y0, C0 = n[0] - d[0] * y0;
    if (Math.abs(B0) < 1e-9 && Math.abs(C0) > 1e-9) S = removePoint(S, y0);
    return S;
  }
  const intervalText = S => {
    if (!S) return null;
    if (!S.length) return '∅';
    return S.map(iv => {
      if (near(iv.lo, iv.hi)) return `{${fmt(iv.lo)}}`;
      const lo = iv.lo === -Infinity ? MINUS + '∞' : fmt(iv.lo), hi = iv.hi === Infinity ? '∞' : fmt(iv.hi);
      return `${iv.loC ? '[' : '('}${lo}, ${hi}${iv.hiC ? ']' : ')'}`;
    }).join(' ∪ ');
  };
  /* plain-English version when the range is "all reals" or "all reals except c" */
  function rangeWords(S) {
    if (!S) return null;
    if (S.length === 1 && S[0].lo === -Infinity && S[0].hi === Infinity) return 'all real numbers';
    if (S.length === 2 && S[0].lo === -Infinity && S[1].hi === Infinity && near(S[0].hi, S[1].lo) && !S[0].hiC && !S[1].loC) return `all real numbers except ${fmt(S[0].hi)}`;
    return null;
  }
  const rangeHasRounding = S => !!S && S.some(iv => (isFinite(iv.lo) && !isNice(iv.lo)) || (isFinite(iv.hi) && !isNice(iv.hi)));

  /* ---------- full analysis ---------- */
  function analyze(N, D) {
    N = clean(N); D = clean(D);
    const dN = deg(N), dD = deg(D);
    const rD = roots(D), rN = roots(N);
    const vas = uniq(rD.roots), zeros = uniq(rN.roots);
    const hole = zeros.some(z => vas.some(v => near(z, v)));
    let haCase, ha = null;
    if (dN < dD) { haCase = 1; ha = 0; }
    else if (dN > dD) haCase = 2;
    else { haCase = 3; ha = lead(N) / lead(D); }
    const D0 = ev(D, 0);
    const yint = Math.abs(D0) < EPS ? null : ev(N, 0) / D0;
    const range = (hole || haCase === 2) ? null : rangeOf(N, D);
    /* where the graph crosses its horizontal asymptote: N(x) = ha * D(x) */
    let cross = [];
    if (ha !== null) {
      const diff = N.map((c, i) => c - ha * (D[i] || 0)).concat(D.slice(N.length).map(c => -ha * c));
      const r = roots(diff);
      if (r.kind !== 'all') cross = uniq(r.roots).filter(x => !vas.some(v => near(v, x)));
    }
    return {N, D, dN, dD, vas, zeros, rD, rN, hole, haCase, ha, yint, range, cross,
      f: x => ev(N, x) / ev(D, x)};
  }

  /* two sample x-values in every piece between vertical asymptotes */
  function samplePoints(A, R) {
    const cuts = A.vas.filter(v => v > -R && v < R);
    const edges = [-R, ...cuts, R];
    const pts = [];
    const avoid = x => A.vas.some(v => near(v, x)) || A.zeros.some(z => near(z, x)) || near(x, 0);
    for (let i = 0; i < edges.length - 1; i++) {
      const lo = edges[i], hi = edges[i + 1], leftOpen = i === 0, rightOpen = i === edges.length - 2;
      let cand = [];
      if (!cuts.length) cand = [-3, -1, 1, 3];
      else if (leftOpen) cand = [hi - 1, hi - 2, hi - 3, hi - 0.5];
      else if (rightOpen) cand = [lo + 1, lo + 2, lo + 3, lo + 0.5];
      else {
        const w = hi - lo;
        const step = w >= 2 ? 0.5 : 0.25;
        for (let x = Math.ceil((lo + step / 2) / step) * step; x < hi - step / 2 + 1e-9; x += step) cand.push(+x.toFixed(4));
        if (cand.length > 2) { const a = cand[Math.floor((cand.length - 1) / 4)], b = cand[Math.ceil(3 * (cand.length - 1) / 4)]; cand = [a, b, ...cand]; }
      }
      const pick = [];
      for (const x of cand) { if (pick.length >= (cuts.length ? 2 : 4)) break; if (x > lo && x < hi && !avoid(x) && !pick.some(p => near(p, x))) pick.push(x); }
      pick.sort((a, b) => a - b).forEach(x => pts.push({x, y: A.f(x)}));
    }
    return pts;
  }

  const api = {EPS, MINUS, clean, deg, lead, ev, near, toFrac, fmt, isNice, parseNum, parseList, sameSet, parsePoly, polyHTML, factorHTML, roots, rangeOf, intervalText, rangeWords, rangeHasRounding, analyze, samplePoints, removePoint};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Rat = api;
})(typeof window !== 'undefined' ? window : globalThis);
