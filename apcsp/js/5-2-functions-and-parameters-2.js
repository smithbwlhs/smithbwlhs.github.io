const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const escC = s => String(s).replace(/[&<>]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const FN_NAMES = ['add', 'subtract', 'sum', 'make_sentence', 'trip_time', 'add_numbers', 'show_difference', 'label', 'greet', 'show_phone', 'describe', 'box_volume', 'average', 'tag'];
function hl(line) {
  let s = escC(line), out = '', last = 0, m;
  const re = new RegExp(`("(?:[^"\\\\]|\\\\.)*"|#.*$|\\b(?:def|return|if|else|for|in|while|True|False)\\b|\\b(?:print|range|input|int|str|${FN_NAMES.join('|')})\\b(?=\\s*\\())`, 'g');
  while ((m = re.exec(s))) {
    out += s.slice(last, m.index); const t = m[0];
    out += t[0] === '"' ? `<span class="st">${t}</span>` : t[0] === '#' ? `<span class="cm">${t}</span>` : /^(def|return|if|else|for|in|while|True|False)$/.test(t) ? `<span class="kw">${t}</span>` : `<span class="fn">${t}</span>`;
    last = m.index + t.length;
  }
  return out + s.slice(last);
}
function chipRow(box, items, label, onPick) {
  items.forEach(it => { const b = document.createElement('button'); b.textContent = label(it); b.onclick = () => onPick(it); box.appendChild(b); });
}

/* ---- a tiny model of Python values: {t: 'int' | 'float' | 'str' | 'bool', v} ---- */
class PyErr { constructor(msg, why) { this.msg = msg; this.why = why; } }
const tname = a => a.t;
const isNum = a => a.t === 'int' || a.t === 'float' || a.t === 'bool';
const num = a => a.t === 'bool' ? (a.v ? 1 : 0) : a.v;
const fmtFloat = v => Number.isInteger(v) ? v.toFixed(1) : String(v);
const show = a => a.t === 'str' ? a.v : a.t === 'float' ? fmtFloat(a.v) : a.t === 'bool' ? (a.v ? 'True' : 'False') : String(a.v);
const repr = a => a.t === 'str' ? `'${a.v}'` : show(a);
function op(a, o, b) {
  if (isNum(a) && isNum(b)) {
    const fl = a.t === 'float' || b.t === 'float' || o === '/';
    if (o === '/' && num(b) === 0) throw new PyErr('ZeroDivisionError: division by zero', 'Python can’t divide by zero.');
    const v = o === '+' ? num(a) + num(b) : o === '-' ? num(a) - num(b) : o === '*' ? num(a) * num(b) : num(a) / num(b);
    return {t: fl ? 'float' : 'int', v};
  }
  if (o === '*' && (a.t === 'str') !== (b.t === 'str')) {
    const s = a.t === 'str' ? a : b, n = a.t === 'str' ? b : a;
    if (n.t === 'float') throw new PyErr("TypeError: can't multiply sequence by non-int of type 'float'", 'A string can be repeated a whole number of times, but not 2.5 times.');
    return {t: 'str', v: s.v.repeat(Math.max(0, num(n)))};
  }
  if (o === '*') throw new PyErr("TypeError: can't multiply sequence by non-int of type 'str'", 'Two strings can’t be multiplied together.');
  if (o === '+' && a.t === 'str' && b.t === 'str') return {t: 'str', v: a.v + b.v};
  if (o === '+' && a.t === 'str') throw new PyErr(`TypeError: can only concatenate str (not "${tname(b)}") to str`, 'You can’t join a string and a number with <code>+</code>. One of them would need converting first.');
  throw new PyErr(`TypeError: unsupported operand type(s) for ${o}: '${tname(a)}' and '${tname(b)}'`, 'That math only works on numbers, and one of these values is a string.');
}
const ENV = {};
function atom(src) {
  const s = src.trim();
  if (/^[+-]?\d+$/.test(s)) return {t: 'int', v: parseInt(s, 10)};
  if (/^[+-]?(\d+\.\d*|\.\d+)$/.test(s)) return {t: 'float', v: parseFloat(s)};
  let m;
  if ((m = s.match(/^"([^"]*)"$/)) || (m = s.match(/^'([^']*)'$/))) return {t: 'str', v: m[1]};
  if (s === 'True' || s === 'False') return {t: 'bool', v: s === 'True'};
  if (/^[A-Za-z_]\w*$/.test(s)) {
    if (s in ENV) return ENV[s];
    if (s === 'true' || s === 'false') throw new PyErr(`NameError: name '${s}' is not defined`, 'Booleans are capitalized: <code>True</code> and <code>False</code>.');
    if (/^[A-Za-z]+$/.test(s)) throw new PyErr(`NameError: name '${s}' is not defined`, `Without quotes, Python reads <code>${esc(s)}</code> as a variable name, and there’s no variable by that name. For text, use quotes: <code>"${esc(s)}"</code>.`);
    throw new PyErr(`NameError: name '${s}' is not defined`, 'There’s no variable by that name.');
  }
  if (/^["']/.test(s)) throw new PyErr('SyntaxError: unterminated string literal', 'A string needs a matching quote at each end.');
  throw new PyErr('SyntaxError: invalid syntax', 'This lab understands numbers, strings in quotes, <code>True</code>/<code>False</code>, and <code>+ - * /</code> between them.');
}
function splitTop(s, ch) { const parts = []; let q = null, cur = ''; for (const c of s) { if (q) { if (c === q) q = null; cur += c; continue; } if (c === '"' || c === "'") q = c; if (c === ch) { parts.push(cur); cur = ''; } else cur += c; } parts.push(cur); return parts; }
function evalExpr(src) {
  const s = src.trim();
  for (const ops of ['+-', '*/']) {   /* lowest precedence first, rightmost operator splits */
    let q = null;
    for (let i = s.length - 1; i > 0; i--) {
      const c = s[i];
      if (c === '"' || c === "'") { q = q === c ? null : (q || c); continue; }
      if (q) continue;
      if (ops.includes(c) && !'+-*/'.includes(s.slice(0, i).trim().slice(-1)) && s.slice(0, i).trim()) return op(evalExpr(s.slice(0, i)), c, evalExpr(s.slice(i + 1)));
    }
  }
  return atom(s);
}
/* call a function with several parameters: checks the argument count like Python does */
const nameList = ns => ns.length === 1 ? `'${ns[0]}'` : ns.length === 2 ? `'${ns[0]}' and '${ns[1]}'` : ns.slice(0, -1).map(n => `'${n}'`).join(', ') + `, and '${ns[ns.length - 1]}'`;
function callArgs(fname, params, src) {
  const raw = src.trim() === '' ? [] : splitTop(src, ',');
  if (raw.length < params.length) { const miss = params.slice(raw.length); throw new PyErr(`TypeError: ${fname}() missing ${miss.length} required positional argument${miss.length > 1 ? 's' : ''}: ${nameList(miss)}`, `The function has ${params.length} parameters, so every call needs ${params.length} arguments. Python fills them left to right, and ran out before reaching ${miss.map(n => `<code>${n}</code>`).join(' and ')}.`); }
  if (raw.length > params.length) throw new PyErr(`TypeError: ${fname}() takes ${params.length} positional argument${params.length > 1 ? 's' : ''} but ${raw.length} were given`, `There are only ${params.length} parameters to fill, so the extra argument has nowhere to go.`);
  return raw.map(evalExpr);
}
const pmRows = (params, args) => params.map((p, i) => `<span class="p">${p}</span><span class="arr">←</span><span class="a">${esc(repr(args[i]))}</span>`).join('');

/* hero: add vs subtract, swap */
(() => {
  const F = [{name: 'add', sym: '+'}, {name: 'subtract', sym: '-'}];
  let cur = F[1];
  const A = $('h2A'), B = $('h2B'), pm = $('h2Pm'), out = $('h2Out');
  function run() {
    $('h2Name').textContent = cur.name;
    try {
      const a = atom(A.value), b = atom(B.value), r = op(a, cur.sym, b);
      pm.innerHTML = pmRows(['first', 'second'], [a, b]);
      out.innerHTML = `prints <b>${esc(show(r))}</b> &nbsp;(first ${cur.sym} second)`;
    } catch (e) { pm.innerHTML = ''; out.innerHTML = `<span style="color:var(--false)">${esc(e.msg)}</span>`; }
  }
  chipRow($('h2Chips'), F, f => `${f.name}(first, second)`, f => { cur = f; run(); });
  $('h2Swap').onclick = () => { [A.value, B.value] = [B.value, A.value]; run(); };
  A.addEventListener('input', run); B.addEventListener('input', run); run();
})();

/* 01 match by position */
(() => {
  const P = ['animal', 'action', 'place'];
  const inp = $('msIn'), pm = $('msPm'), out = $('msOut'), why = $('msWhy');
  function run() {
    const call = `make_sentence(${inp.value})`;
    try {
      const args = callArgs('make_sentence', P, inp.value);
      pm.innerHTML = pmRows(P, args);
      let s = op({t: 'str', v: 'The '}, '+', args[0]); s = op(s, '+', {t: 'str', v: ' '}); s = op(s, '+', args[1]); s = op(s, '+', {t: 'str', v: ' to the '}); s = op(s, '+', args[2]); s = op(s, '+', {t: 'str', v: '.'});
      out.innerHTML = `<span class="dim">&gt;&gt;&gt; ${escC(call)}</span>\n${escC(s.v)}`;
      why.innerHTML = args[0].v === 'dog' && args[2].v === 'park' ? 'First argument to the first parameter, second to second, third to third.' : 'Python paired them up by position only. It has no idea a park can’t run; it just did what the order said.';
    } catch (e) {
      if (!(e instanceof PyErr)) throw e;
      try { const args = splitTop(inp.value, ',').map(evalExpr); pm.innerHTML = pmRows(P.slice(0, args.length), args); } catch (x) { pm.innerHTML = ''; }
      out.innerHTML = `<span class="dim">&gt;&gt;&gt; ${escC(call)}</span>\n<span class="err">${escC(e.msg)}</span>`;
      why.innerHTML = e.why;
    }
  }
  chipRow($('msChips'), ['"dog", "runs", "park"', '"park", "runs", "dog"', '"cat", "naps", "couch"', '"dog", "park"', '"dog", "runs", "park", "now"', '"dog", "runs", 5'], x => x, x => { inp.value = x; run(); });
  inp.addEventListener('input', run); run();
})();

/* 02 stepper: 5.2.3 Sum Function */
(() => {
  const L = ['def sum(first, second):', '    total = first + second', '    print(total)', '', 'sum(1, 1)', 'sum(5, 10)', '', 'x = 10', 'y = 104', 'sum(x, y)'];
  const S = [{line: -1, main: {}, fn: null, out: [], msg: 'Press <strong>Run next step</strong>. Before each click, predict which line runs next.'}];
  S.push({line: 0, main: {}, fn: null, out: [], msg: 'Python remembers the function <code>sum</code> and its two parameters. The body doesn’t run yet.'});
  const out = [], main = {};
  function call(line, argText, a, b, extra = '') {
    S.push({line, main: {...main}, fn: null, out: out.slice(), msg: `A call with two arguments: <code>${argText}</code>${extra}. Python jumps into the function.`});
    S.push({line: 0, wait: line, main: {...main}, fn: {first: a, second: b}, out: out.slice(), msg: `Matched by position: <code>first = ${a}</code>, <code>second = ${b}</code>.`});
    S.push({line: 1, wait: line, main: {...main}, fn: {first: a, second: b, total: a + b}, out: out.slice(), msg: `<code>${a} + ${b}</code> is ${a + b}, stored in <code>total</code>.`});
    out.push(String(a + b));
    S.push({line: 2, wait: line, main: {...main}, fn: {first: a, second: b, total: a + b}, out: out.slice(), msg: `Prints ${a + b}. The function is done.`});
    S.push({line, main: {...main}, fn: 'gone', out: out.slice(), msg: `Back to line ${line + 1}, and on to the next line.`});
  }
  call(4, '1, 1', 1, 1); call(5, '5, 10', 5, 10);
  main.x = 10; S.push({line: 7, main: {...main}, fn: null, out: out.slice(), msg: '<code>x</code> is 10.'});
  main.y = 104; S.push({line: 8, main: {...main}, fn: null, out: out.slice(), msg: '<code>y</code> is 104.'});
  call(9, 'x, y', 10, 104, ', two variables, so Python passes in their values');
  S.push({line: -1, main: {...main}, fn: 'gone', out: out.slice(), msg: 'Done: three calls, three totals. Each call got its own fresh <code>first</code>, <code>second</code>, and <code>total</code>.'});
  let k = 0;
  const src = $('smSrc'), mv = $('smMain'), fv = $('smFn'), fw = $('smFnWrap'), o = $('smOut'), why = $('smWhy'), step = $('smStep');
  const table = vars => '<div><span class="h">variable</span><span class="h">value</span></div>' + (Object.keys(vars).length ? Object.entries(vars).map(([n, v]) => `<div><span>${n}</span><span>${v}</span></div>`).join('') : '<div><span style="color:var(--muted)">(none yet)</span><span></span></div>');
  function render() {
    const s = S[k];
    src.innerHTML = L.map((l, i) => `<div class="${i === s.line ? 'cur' : i === s.wait ? 'wait' : ''}"><b>${i + 1}</b>${hl(l) || ' '}${i === s.wait ? '<span class="tag">waiting</span>' : ''}</div>`).join('');
    mv.innerHTML = table(s.main);
    fw.classList.toggle('gone', !s.fn || s.fn === 'gone');
    fv.innerHTML = s.fn && s.fn !== 'gone' ? table(s.fn) : `<div><span style="color:var(--muted)">${s.fn === 'gone' ? '(finished: its variables are gone)' : '(not running)'}</span><span></span></div>`;
    o.textContent = s.out.join('\n') || '# output';
    why.innerHTML = s.msg;
    step.disabled = k >= S.length - 1; step.textContent = step.disabled ? 'Finished' : 'Run next step';
  }
  step.onclick = () => { if (k < S.length - 1) { k++; render(); } };
  $('smReset').onclick = () => { k = 0; render(); };
  render();
})();

/* 03 trip_time steps */
(() => {
  const A = $('ttA'), B = $('ttB'), tbl = $('ttTable'), out = $('ttOut'), why = $('ttWhy');
  function run() {
    try {
      const miles = atom(A.value), mph = atom(B.value);
      const hours = op(miles, '/', mph), minutes = op(hours, '*', {t: 'int', v: 60});
      tbl.innerHTML = `<table class="tt"><tr><th>line</th><th>work</th><th>stored</th></tr>
        <tr><td>call</td><td>miles ← ${esc(repr(miles))}, mph ← ${esc(repr(mph))}</td><td>—</td></tr>
        <tr><td>step 1</td><td>${esc(show(miles))} / ${esc(show(mph))}</td><td><strong>hours = ${esc(show(hours))}</strong></td></tr>
        <tr><td>step 2</td><td>${esc(show(hours))} * 60</td><td><strong>minutes = ${esc(show(minutes))}</strong></td></tr></table>`;
      out.textContent = [miles, {t: 'str', v: 'miles at'}, mph, {t: 'str', v: 'mph ='}, minutes, {t: 'str', v: 'minutes'}].map(show).join(' ');
      why.innerHTML = 'Each step uses the one before it, so if the final answer is wrong you can check the steps one at a time. The <code>print</code> uses commas, so Python puts one space between each piece, and numbers don’t need <code>str()</code>.';
    } catch (e) {
      if (!(e instanceof PyErr)) throw e;
      tbl.innerHTML = ''; out.innerHTML = `<span class="err">${escC(e.msg)}</span>`; why.innerHTML = e.why;
    }
  }
  A.addEventListener('input', run); B.addEventListener('input', run); run();
})();

/* 04 which print matches */
(() => {
  const WANT = 'Rex (dog): 4 years';
  const O = [
    {code: 'print(name, "(", kind, "):", age, "years")', out: 'Rex ( dog ): 4 years', why: 'Every comma adds a space, including inside the parentheses where you don’t want one.'},
    {code: 'print(name + " (" + kind + "): " + age + " years")', out: null, err: 'TypeError: can only concatenate str (not "int") to str', why: '<code>age</code> is a number, and <code>+</code> can’t join a number to a string.'},
    {code: 'print(name + "(" + kind + "):" + str(age) + "years")', out: 'Rex(dog):4years', why: '<code>+</code> adds nothing between pieces, so any spaces you want have to be inside the quotes.'},
    {code: 'print(name + " (" + kind + "): " + str(age) + " years")', out: WANT, why: 'Every space is inside a string, and <code>str(age)</code> turns 4 into <code>"4"</code> so <code>+</code> can join it.'},
    {code: 'print(name, "(" + kind + "):", age, "years")', out: WANT, why: 'A mix works too: <code>+</code> where you need no space, commas where you need exactly one. Commas also handle the number without <code>str()</code>.'}
  ];
  const list = $('fmList'), out = $('fmOut'), why = $('fmWhy');
  list.innerHTML = O.map((o, i) => `<label><input type="radio" name="fm" value="${i}"><span>${hl(o.code)}</span></label>`).join('');
  list.addEventListener('change', e => {
    const o = O[+e.target.value];
    out.innerHTML = o.err ? `<span class="err">${escC(o.err)}</span>` : escC(o.out) + '\n' + (o.out === WANT ? '<span class="ok">✓ exact match</span>' : `<span class="err">✗ wanted: ${escC(WANT)}</span>`);
    why.innerHTML = o.why;
  });
  out.innerHTML = '<span class="dim"># pick a print statement</span>';
})();

/* 05 decoder */
(() => {
  const E = [
    {label: 'one argument short', code: 'def add_numbers(first, second):\n    print(first + second)\n\nadd_numbers(5)', msg: "TypeError: add_numbers() missing 1 required positional argument: 'second'", why: '5 went to <code>first</code>, and nothing was left for <code>second</code>.'},
    {label: 'one argument extra', code: 'def add_numbers(first, second):\n    print(first + second)\n\nadd_numbers(1, 2, 3)', msg: 'TypeError: add_numbers() takes 2 positional arguments but 3 were given', why: 'Two parameters, three arguments: the 3 has nowhere to go.'},
    {label: 'arguments swapped', code: 'def show_difference(a, b):\n    print(a - b)\n\n# wanted 9 - 2\nshow_difference(2, 9)', msg: '-7', why: 'No error, just a wrong answer. Python matched 2 to <code>a</code> and 9 to <code>b</code>. When order matters, check the call against the <code>def</code>.'},
    {label: 'string + number', code: 'def label(name, age):\n    print(name + " is " + age)\n\nlabel("Rex", 4)', msg: 'TypeError: can only concatenate str (not "int") to str', why: '<code>+</code> only joins strings. Use <code>str(age)</code>, or commas instead of <code>+</code>.'},
    {label: 'phone without quotes', code: 'def show_phone(phone):\n    print(phone)\n\nshow_phone(555-3507)', msg: '-2952', why: 'Without quotes, <code>555-3507</code> is a subtraction. Pass it as <code>"555-3507"</code>.'},
    {label: 'quotes around a parameter', code: 'def greet(name):\n    print("Hi " + "name")\n\ngreet("Kai")', msg: 'Hi name', why: 'In quotes, <code>"name"</code> is just the word name. To use the parameter’s value, leave the quotes off: <code>"Hi " + name</code>.'},
    {label: 'missing comma in def', code: 'def add_numbers(first second):\n    print(first + second)', msg: 'SyntaxError: invalid syntax', why: 'Parameters are separated by commas.'},
    {label: 'same name twice', code: 'def add_numbers(n, n):\n    print(n + n)', msg: "SyntaxError: duplicate argument 'n' in function definition", why: 'Each parameter needs its own name, or Python can’t tell which value is which.'}
  ];
  const code = $('erCode'), msg = $('erMsg'), why = $('erWhy');
  function showE(e) { code.innerHTML = e.code.split('\n').map(hl).join('\n'); msg.textContent = e.msg; msg.style.color = /^(-|Hi)/.test(e.msg) ? 'var(--muted)' : ''; why.innerHTML = e.why; }
  chipRow($('erChips'), E, e => e.label, showE);
  showE(E[0]);
})();

/* 08 quiz */
(() => {
  const Q = [
    {q: 'What does this print?', code: 'def show_difference(a, b):\n    print(a - b)\n\nshow_difference(3, 10)', opts: ['7', '-7', '13', 'An error'], a: 1, why: '<code>a</code> is 3 and <code>b</code> is 10, so 3 − 10 = −7.'},
    {q: 'What does this print?', code: 'def describe(name, age):\n    print(name, "is", age)\n\ndescribe(15, "Kai")', opts: ['Kai is 15', '15 is Kai', 'An error', 'name is age'], a: 1, why: 'Arguments match by position, not by meaning: <code>name</code> got 15 and <code>age</code> got "Kai".'},
    {q: 'What does this print?', code: 'def add_numbers(a, b):\n    print(a + b)\n\nadd_numbers("4", "5")', opts: ['9', '45', '4 5', 'An error'], a: 1, why: 'The quotes make them strings, and <code>+</code> joins strings.'},
    {q: 'Which call works with this function?', code: 'def box_volume(length, width, height):\n    print(length * width * height)', opts: ['box_volume(2, 3)', 'box_volume(2 3 4)', 'box_volume(2, 3, 4)', 'box_volume(length, width, height)'], a: 2, why: 'Three parameters need three arguments, separated by commas. The last option would only work if those variables existed outside the function.'},
    {q: 'What does this print?', code: 'def average(a, b):\n    print((a + b) / 2)\n\naverage(4, 4)', opts: ['4', '4.0', '8', '2.0'], a: 1, why: '(4 + 4) / 2 is 4, and <code>/</code> always gives a float: 4.0.'},
    {q: 'What does this print?', code: 'print(555-3507)', opts: ['555-3507', '-2952', 'An error'], a: 1, why: 'Without quotes it’s subtraction.'},
    {q: 'What does this print?', code: 'def tag(name, kind):\n    print(name + " (" + kind + ")")\n\ntag("Rex", "dog")', opts: ['Rex (dog)', 'Rex(dog)', 'Rex ( dog )', 'name (kind)'], a: 0, why: '<code>+</code> adds nothing between pieces; the only space is the one inside <code>" ("</code>.'},
    {q: 'What does this AP pseudocode display?', code: 'PROCEDURE combine(x, y)\n{\n   DISPLAY(x * 10 + y)\n}\n\ncombine(3, 7)\ncombine(7, 3)', opts: ['37 73', '37 37', '10 10', '73 37'], a: 0, why: 'First call: 3 × 10 + 7 = 37. Second call swaps them: 7 × 10 + 3 = 73.'}
  ];
  const box = $('quizBox'), sc = $('score');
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
          sc.textContent = `Score: ${right} / ${Q.length}` + (tried === Q.length ? (right === Q.length ? '. Perfect, you’re ready for the CodeHS quiz.' : '. Review the explanations, then reset and try again.') : '');
        };
        opts.appendChild(b);
      });
      box.appendChild(d);
    });
  }
  $('quizReset').onclick = build;
  build();
})();

/* highlight the current section in the nav */
(() => {
  const links = [...document.querySelectorAll('nav a[href^="#"]')];
  const obs = new IntersectionObserver(es => {
    es.forEach(e => { if (e.isIntersecting) links.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id)); });
  }, {rootMargin: '-30% 0px -60% 0px'});
  links.forEach(a => { const s = document.querySelector(a.getAttribute('href')); if (s) obs.observe(s); });
})();

/* 06 code-along */
(() => {
  const box = $('caBox');
  const P = ['# Prints the perimeter of a rectangle', 'def perimeter(width, height):', '    total = 2 * width + 2 * height'];
  U5.codeAlong(box, {title: 'Example 1: Perimeter of a rectangle', goal: 'Two parameters, one calculation, one print.', steps: [
    {code: P, note: '<p>Two parameters, separated by a comma. The body can use both.</p>'},
    {code: [...P, '    print("Perimeter:", total)'], out: '', note: '<p>Print with a label so the output makes sense on its own.</p>'},
    {code: [...P, '    print("Perimeter:", total)', '', 'perimeter(5, 3)', 'perimeter(10, 10)'], out: 'Perimeter: 16\nPerimeter: 40', note: '<p>In <code>perimeter(5, 3)</code>, 5 goes to <code>width</code> and 3 to <code>height</code>, because of their positions.</p>', tryit: 'Swap them: <code>perimeter(3, 5)</code>. Same answer? Would that be true for <code>width - height</code>?'}
  ]});
  const Z = ['# Prints the cost of an order: $12 per pizza plus $1.50 per topping', 'def pizza_cost(pizzas, toppings):', '    price_each = 12 + 1.5 * toppings'];
  U5.codeAlong(box, {title: 'Example 2: Pizza order, in steps', goal: 'Break a longer calculation into steps, each in its own variable.', steps: [
    {code: Z, note: '<p>Step 1: the price of one pizza. Order of operations works like math class: <code>1.5 * toppings</code> happens before the <code>+</code>.</p>'},
    {code: [...Z, '    total = pizzas * price_each'], note: '<p>Step 2 uses the result of step 1. If the final answer is wrong, you can print each step to find which one went wrong.</p>'},
    {code: [...Z, '    total = pizzas * price_each', '    print(pizzas, "pizzas with", toppings, "toppings: $" + str(total))', '', 'pizza_cost(2, 3)', 'pizza_cost(1, 0)'], out: '2 pizzas with 3 toppings: $33.0\n1 pizzas with 0 toppings: $12.0', note: '<p>Commas give the spaces between words. But there’s no space after the <code>$</code>, so that part uses <code>+</code>, which needs <code>str(total)</code>.</p><p>The answers are floats (<code>33.0</code>) because <code>1.5</code> is a float.</p>', tryit: 'Call it so the output reads “3 pizzas with 2 toppings”. Which argument goes first?'}
  ]});
  const B = ['# Prints a name badge like: Lee, Ana (Grade 11)', 'def name_badge(first, last, grade):'];
  U5.codeAlong(box, {title: 'Example 3: A name badge, and a bug on purpose', goal: 'Three parameters and an exact format. We’ll make the most common mistake, read the error, and fix it.', steps: [
    {code: [...B, '    print(last + ", " + first)', '', 'name_badge("Ana", "Lee", 11)'], out: 'Lee, Ana', note: '<p>Build the output a piece at a time and run it often. Last name first, so <code>last</code> comes first in the <code>print</code>, even though it’s the second parameter.</p>'},
    {code: [...B, '    print(last + ", " + first + " (Grade " + grade + ")")', '', 'name_badge("Ana", "Lee", 11)'], out: 'TypeError: can only concatenate str (not "int") to str', note: '<p>Add the grade… and it crashes. Read the error: <code>+</code> can’t join a string and an <code>int</code>, and <code>grade</code> is the number 11.</p>'},
    {code: [...B, '    print(last + ", " + first + " (Grade " + str(grade) + ")")', '', 'name_badge("Ana", "Lee", 11)', 'name_badge("Sam", "Ortiz", 9)'], out: 'Lee, Ana (Grade 11)\nOrtiz, Sam (Grade 9)', note: '<p><code>str(grade)</code> turns 11 into <code>"11"</code>, and now every piece is a string. Check the output against the goal character by character: comma, spaces, parentheses.</p>', tryit: 'Call <code>name_badge("Lee", "Ana", 11)</code>. What went wrong, and why didn’t Python complain?'}
  ]});
})();
