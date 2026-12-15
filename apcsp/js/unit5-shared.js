/* Shared by the Unit 5 pages: Python highlighting, a CodeHS-style canvas preview,
   and the step-by-step code-along player. Load before the lesson's own script. */
const U5 = (() => {
  const escC = s => String(s).replace(/[&<>]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
  const KW = /^(def|return|if|elif|else|for|in|while|import|from|and|or|not|True|False|None|break|continue)$/;
  function hl(line) {
    let s = escC(line), out = '', last = 0, m;
    const re = /("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|#.*$|\b[A-Za-z_]\w*\b(?=\s*\()|\b[A-Za-z_]\w*\b|\b\d+(?:\.\d+)?\b)/g;
    while ((m = re.exec(s))) {
      const t = m[0];
      let cls = null;
      if (t[0] === '"' || t[0] === "'") cls = 'st';
      else if (t[0] === '#') cls = 'cm';
      else if (KW.test(t)) cls = 'kw';
      else if (/^[A-Za-z_]/.test(t) && /^\s*\(/.test(s.slice(m.index + t.length))) cls = 'fn';
      if (cls) { out += s.slice(last, m.index) + `<span class="${cls}">${t}</span>`; last = m.index + t.length; }
    }
    return out + s.slice(last);
  }

  /* CodeHS graphics: 400 x 480 canvas. Circle positions are the center, Rectangle the
     upper-left corner, Line the two endpoints, Text the lower-left corner. */
  const W = 400, H = 480;
  const COLORS = {red: '#ee3333', orange: '#f5a033', yellow: '#f2d422', green: '#44cc22', blue: '#1f4fe0', purple: '#8a3fd1', gray: '#bbbbbb', grey: '#bbbbbb', black: '#111111', white: '#ffffff', brown: '#8b5a2b', pink: '#f28cb8', cyan: '#22c6d8'};
  const col = c => COLORS[String(c || 'black').replace(/^Color\./, '')] || c || '#111';
  function canvas(el, shapes, opts = {}) {
    let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${opts.label || 'Canvas preview'}">`;
    if (opts.grid) {
      for (let x = 50; x < W; x += 50) s += `<line class="gl" x1="${x}" y1="0" x2="${x}" y2="${H}"/>`;
      for (let y = 50; y < H; y += 50) s += `<line class="gl" x1="0" y1="${y}" x2="${W}" y2="${y}"/>`;
      for (let x = 100; x < W; x += 100) s += `<text class="gt" x="${x + 3}" y="12">${x}</text>`;
      for (let y = 100; y < H; y += 100) s += `<text class="gt" x="3" y="${y - 3}">${y}</text>`;
    }
    for (const sh of shapes) {
      const c = col(sh.color);
      if (sh.type === 'circle') s += `<circle cx="${sh.x}" cy="${sh.y}" r="${Math.max(0, sh.r)}" fill="${c}"/>`;
      else if (sh.type === 'rect') s += `<rect x="${sh.x}" y="${sh.y}" width="${Math.max(0, sh.w)}" height="${Math.max(0, sh.h)}" fill="${c}"/>`;
      else if (sh.type === 'line') s += `<line x1="${sh.x1}" y1="${sh.y1}" x2="${sh.x2}" y2="${sh.y2}" stroke="${c}" stroke-width="2"/>`;
      else if (sh.type === 'text') { const px = /(\d+)pt/.exec(sh.font || '')?.[1] * 4 / 3 || 16; s += `<text x="${sh.x}" y="${sh.y}" fill="${c}" style="font:${px}px Arial, sans-serif">${escC(sh.s)}</text>`; }
    }
    for (const a of opts.anchors || []) s += `<circle class="anchor" cx="${a.x}" cy="${a.y}" r="6"/>` + (a.label ? `<text class="alabel" x="${Math.min(a.x + 9, W - 120)}" y="${a.y < 24 ? a.y + 20 : a.y - 9}">${escC(a.label)}</text>` : '');
    el.innerHTML = s + '</svg>';
  }

  /* Code-along player.
     ex = {title, goal, steps: [{code: [lines], note: 'html', out: 'text' | null, shapes: [...] | null, tryit: 'html'}]}
     Each step lists the whole program so far; lines that weren't in the previous step are highlighted. */
  function codeAlong(box, ex) {
    const d = document.createElement('div'); d.className = 'ca';
    d.innerHTML = `<h3>${ex.title}</h3><p class="goal">${ex.goal}</p><div class="ca-steps"></div>
      <div class="ca-body"><div class="src"></div><div><div class="note"></div><div class="side"></div></div></div>
      <div class="row" style="margin:12px 0 0"><button class="prev">← Back</button><button class="primary next">Next step →</button><button class="copy">Copy this code</button><span class="copied" aria-live="polite"></span></div>`;
    box.appendChild(d);
    const tabs = d.querySelector('.ca-steps'), src = d.querySelector('.src'), note = d.querySelector('.note'), side = d.querySelector('.side'), msg = d.querySelector('.copied');
    let k = 0; const seen = new Set([0]);
    ex.steps.forEach((st, i) => { const b = document.createElement('button'); b.textContent = i === ex.steps.length - 1 ? 'Done' : `Step ${i + 1}`; b.onclick = () => go(i); tabs.appendChild(b); });
    function go(i) {
      k = i; seen.add(i);
      const st = ex.steps[i], prev = i ? ex.steps[i - 1].code : [];
      const pool = prev.slice();
      src.innerHTML = st.code.map((l, n) => { const j = pool.indexOf(l); const isNew = j < 0; if (!isNew) pool.splice(j, 1); return `<div class="${isNew && i ? 'new' : ''}"><b>${n + 1}</b>${hl(l) || ' '}</div>`; }).join('');
      note.innerHTML = st.note + (st.tryit ? `<div class="try"><strong>Try it:</strong> ${st.tryit}</div>` : '');
      side.innerHTML = '';
      if (st.shapes) { const c = document.createElement('div'); c.className = 'canvas'; side.appendChild(c); canvas(c, st.shapes, {label: 'What the canvas shows after this step'}); }
      if (st.out !== undefined && st.out !== null) { const p = document.createElement('pre'); p.className = 'term'; p.innerHTML = st.out === '' ? '<span class="dim">(no output yet)</span>' : escC(st.out); side.appendChild(p); }
      [...tabs.children].forEach((b, j) => { b.classList.toggle('on', j === k); b.classList.toggle('seen', seen.has(j)); });
      d.querySelector('.prev').disabled = k === 0;
      const nx = d.querySelector('.next'); nx.disabled = k === ex.steps.length - 1; nx.textContent = nx.disabled ? 'Finished' : 'Next step →';
      msg.textContent = '';
    }
    d.querySelector('.prev').onclick = () => { if (k > 0) go(k - 1); };
    d.querySelector('.next').onclick = () => { if (k < ex.steps.length - 1) go(k + 1); };
    d.querySelector('.copy').onclick = async () => {
      const text = ex.steps[k].code.join('\n') + '\n';
      try { await navigator.clipboard.writeText(text); msg.textContent = 'Copied.'; }
      catch (e) { msg.textContent = 'Your browser blocked copying. Select the code and copy it yourself.'; }
    };
    go(0);
  }

  function quiz(box, sc, resetBtn, Q) {
    const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
    let right, tried;
    function build() {
      right = 0; tried = 0; sc.textContent = `Score: 0 / ${Q.length}`;
      box.innerHTML = '';
      Q.forEach((item, qi) => {
        const d = document.createElement('div'); d.className = 'quiz';
        d.innerHTML = `<div class="q">${qi + 1}. ${item.q}</div>` + (item.code ? `<pre class="code">${esc(item.code)}</pre>` : '') + '<div class="opts"></div><div class="fb"></div>';
        const opts = d.querySelector('.opts'), fb = d.querySelector('.fb');
        item.opts.forEach((o, oi) => {
          const b = document.createElement('button'); b.textContent = o;
          b.onclick = () => {
            opts.querySelectorAll('button').forEach(x => x.disabled = true);
            opts.children[item.a].classList.add('right');
            if (oi !== item.a) b.classList.add('wrong'); else right++;
            tried++;
            fb.innerHTML = (oi === item.a ? '<strong style="color:var(--true)">Correct.</strong> ' : '<strong style="color:var(--false)">Not quite.</strong> ') + item.why;
            fb.style.display = 'block';
            sc.textContent = `Score: ${right} / ${Q.length}` + (tried === Q.length ? (right === Q.length ? '. Perfect.' : '. Review the explanations, then reset and try again.') : '');
          };
          opts.appendChild(b);
        });
        box.appendChild(d);
      });
    }
    resetBtn.onclick = build;
    build();
  }

  function navSpy() {
    const links = [...document.querySelectorAll('nav a[href^="#"]')];
    const obs = new IntersectionObserver(es => {
      es.forEach(e => { if (e.isIntersecting) links.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id)); });
    }, {rootMargin: '-30% 0px -60% 0px'});
    links.forEach(a => { const s = document.querySelector(a.getAttribute('href')); if (s) obs.observe(s); });
  }

  return {hl, canvas, codeAlong, quiz, navSpy, W, H};
})();
