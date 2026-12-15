const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const escC = s => String(s).replace(/[&<>]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const FN_NAMES = ['double_number', 'add_ten', 'half', 'spider_legs', 'greet', 'square', 'triple'];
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
const ENV = {y: {t: 'int', v: 3}, name: {t: 'str', v: 'sam'}};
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
  throw new PyErr('SyntaxError: invalid syntax', 'This lab understands numbers, strings in quotes, <code>True</code>/<code>False</code>, the variables <code>y</code> and <code>name</code>, and one <code>+ - * /</code> between two of those.');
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
/* call a one-parameter function: checks the argument count like Python does */
function callArgs(fname, src) {
  const raw = src.trim() === '' ? [] : splitTop(src, ',');
  if (raw.length === 0) throw new PyErr(`TypeError: ${fname}() missing 1 required positional argument: 'x'`, 'The function has one parameter, so the call needs one argument inside the parentheses.');
  if (raw.length > 1) throw new PyErr(`TypeError: ${fname}() takes 1 positional argument but ${raw.length} were given`, 'One parameter means exactly one argument. Commas separate arguments.');
  return evalExpr(raw[0]);
}

const MACHINES = [
  {name: 'double_number', body: '2 * x', run: x => op({t: 'int', v: 2}, '*', x)},
  {name: 'add_ten', body: 'x + 10', run: x => op(x, '+', {t: 'int', v: 10})},
  {name: 'half', body: 'x / 2', run: x => op(x, '/', {t: 'int', v: 2})}
];

/* hero */
(() => {
  let cur = MACHINES[0];
  const inp = $('hfIn'), box = $('hfBox'), out = $('hfOut'), call = $('hfCall');
  function run() {
    box.textContent = cur.body;
    let r;
    try { r = cur.run(callArgs(cur.name, inp.value)); out.textContent = show(r); out.classList.remove('err'); }
    catch (e) { out.textContent = e.msg.split(':')[0]; out.classList.add('err'); }
    out.classList.remove('pop'); void out.offsetWidth; if (!reduce) out.classList.add('pop');
    call.innerHTML = `${cur.name}(<b>${esc(inp.value.trim() || ' ')}</b>) ` + (r ? `prints <b>${esc(show(r))}</b>` : 'crashes');
  }
  chipRow($('hfChips'), MACHINES, m => m.name, m => { cur = m; run(); });
  inp.addEventListener('input', run); run();
})();

/* 02 stepper: 5.1.3 Double Number */
(() => {
  const L = ['def double_number(x):', '    double_x = 2 * x', '    print(double_x)', '', 'double_number(5)', 'double_number(12)', '', 'y = 3', 'double_number(y)'];
  const S = [{line: -1, main: {}, fn: null, out: [], msg: 'Press <strong>Run next step</strong>. Before each click, predict which line runs next.'}];
  S.push({line: 0, main: {}, fn: null, out: [], skip: true, msg: 'Python reads the <code>def</code> and remembers the name <code>double_number</code>. The body is <strong>skipped</strong> for now: defining a function doesn’t run it.'});
  const out = [], main = {};
  function call(callLine, argText, val, extra = '') {
    S.push({line: callLine, main: {...main}, fn: null, out: out.slice(), msg: `A call! The argument is <code>${argText}</code>${extra}. Python pauses here and jumps up into the function.`});
    S.push({line: 0, wait: callLine, main: {...main}, fn: {x: val}, out: out.slice(), msg: `The parameter <code>x</code> gets the argument’s value: <code>x = ${val}</code>.`});
    S.push({line: 1, wait: callLine, main: {...main}, fn: {x: val, double_x: 2 * val}, out: out.slice(), msg: `<code>2 * ${val}</code> is ${2 * val}, stored in <code>double_x</code>.`});
    out.push(String(2 * val));
    S.push({line: 2, wait: callLine, main: {...main}, fn: {x: val, double_x: 2 * val}, out: out.slice(), msg: `Prints ${2 * val}. That was the last line of the body, so the function is done.`});
    S.push({line: callLine, main: {...main}, fn: 'gone', out: out.slice(), msg: `Back to line ${callLine + 1}, where the call came from. The program carries on with the next line.`});
  }
  call(4, '5', 5); call(5, '12', 12);
  main.y = 3; S.push({line: 7, main: {...main}, fn: null, out: out.slice(), msg: 'An ordinary line in the main program: <code>y</code> is 3.'});
  call(8, 'y', 3, ', the variable, so Python looks up its value: 3');
  S.push({line: -1, main: {...main}, fn: 'gone', out: out.slice(), msg: 'The program is done. Three calls, three jumps, three lines of output. The function’s variables <code>x</code> and <code>double_x</code> only existed while it was running; the main program never had them.'});
  let k = 0;
  const src = $('dnSrc'), mv = $('dnMain'), fv = $('dnFn'), fw = $('dnFnWrap'), o = $('dnOut'), why = $('dnWhy'), step = $('dnStep');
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
  $('dnReset').onclick = () => { k = 0; render(); };
  render();
})();

/* 03 call it with anything */
(() => {
  const F = [
    {name: 'double_number', code: ['def double_number(x):', '    double_x = 2 * x', '    print(double_x)'], run: MACHINES[0].run},
    {name: 'add_ten', code: ['def add_ten(x):', '    print(x + 10)'], run: MACHINES[1].run},
    {name: 'half', code: ['def half(x):', '    print(x / 2)'], run: MACHINES[2].run}
  ];
  let cur = F[0];
  const code = $('arCode'), label = $('arLabel'), inp = $('arIn'), pm = $('arPm'), out = $('arOut'), why = $('arWhy');
  function run() {
    code.innerHTML = cur.code.map(hl).join('\n');
    label.textContent = cur.name + '(';
    const call = `${cur.name}(${inp.value})`;
    try {
      const a = callArgs(cur.name, inp.value), r = cur.run(a);
      pm.innerHTML = `<span class="p">x</span><span class="arr">←</span><span class="a">${esc(repr(a))}</span>`;
      out.innerHTML = `<span class="dim">&gt;&gt;&gt; ${escC(call)}</span>\n${escC(show(r))}`;
      let w = `The argument <code>${esc(inp.value.trim())}</code> becomes <code>x = ${esc(repr(a))}</code>, and the body prints <strong>${esc(show(r))}</strong>.`;
      if (/^[A-Za-z_]\w*$/.test(inp.value.trim())) w += ` The variable’s <em>value</em> is passed in; the parameter doesn’t care what the variable was called.`;
      if (a.t === 'str') w += cur.name === 'double_number' ? ' A string times 2 repeats it: no error, but probably not what you meant. A function only “works” for the kinds of arguments it was designed for.' : '';
      else if (r.t === 'float' && cur.name === 'half') w += ' Dividing with <code>/</code> always gives a float, even when it comes out even.';
      else if (a.t === 'float') w += ' Decimals work too: the result is a float.';
      why.innerHTML = w;
    } catch (e) {
      if (!(e instanceof PyErr)) throw e;
      pm.innerHTML = '';
      out.innerHTML = `<span class="dim">&gt;&gt;&gt; ${escC(call)}</span>\n<span class="err">${escC(e.msg)}</span>`;
      why.innerHTML = e.why;
    }
  }
  chipRow($('arFn'), F, f => f.name, f => { cur = f; run(); });
  chipRow($('arChips'), ['12', '-4', '0', '2.5', 'y', 'y + 1', '"ha"', 'name', 'sam', '', '5, 12'], x => x === '' ? '(nothing)' : x, x => { inp.value = x; run(); });
  inp.addEventListener('input', run); run();
})();

/* 04 decoder */
(() => {
  const E = [
    {label: 'never called', code: 'def double_number(x):\n    print(2 * x)', msg: '(no error, and no output)', why: 'The program defines the function and then ends. Nothing ever <em>calls</em> it, so the body never runs.'},
    {label: 'called before def', code: 'double_number(5)\n\ndef double_number(x):\n    print(2 * x)', msg: "NameError: name 'double_number' is not defined", why: 'Python runs top to bottom. When it reaches the call on line 1, it hasn’t read the <code>def</code> yet. Put functions first, calls after.'},
    {label: 'no parentheses', code: 'def double_number(x):\n    print(2 * x)\n\ndouble_number', msg: '(no error, and no output)', why: 'Without <code>( )</code>, Python just mentions the function’s name without running it. A call always needs parentheses, with the argument inside.'},
    {label: 'no argument', code: 'def double_number(x):\n    print(2 * x)\n\ndouble_number()', msg: "TypeError: double_number() missing 1 required positional argument: 'x'", why: 'The function has a parameter <code>x</code>, so every call has to give it a value.'},
    {label: 'two arguments', code: 'def double_number(x):\n    print(2 * x)\n\ndouble_number(5, 12)', msg: 'TypeError: double_number() takes 1 positional argument but 2 were given', why: 'One parameter, one argument. To double two numbers, make two calls.'},
    {label: 'forgot the colon', code: 'def double_number(x)\n    print(2 * x)', msg: "SyntaxError: expected ':'", why: 'Like <code>if</code> and <code>for</code>, a <code>def</code> line ends with a colon.'},
    {label: 'body not indented', code: 'def double_number(x):\nprint(2 * x)', msg: 'IndentationError: expected an indented block after function definition on line 1', why: 'The body has to be indented under the <code>def</code>. Python needs at least one indented line to know what the function does.'},
    {label: 'capital letter', code: 'def double_number(x):\n    print(2 * x)\n\nDouble_number(5)', msg: "NameError: name 'Double_number' is not defined. Did you mean: 'double_number'?", why: 'Names are case-sensitive. The call has to match the <code>def</code> exactly, which is also why the exercises insist on an exact name: the autograder calls it by that name.'},
    {label: 'parameter outside', code: 'def double_number(x):\n    print(2 * x)\n\ndouble_number(5)\nprint(x)', msg: "NameError: name 'x' is not defined", why: 'A parameter only exists while its function is running. Out in the main program there’s no <code>x</code>. (5.6 Local Variables and Scope covers this in depth.)'},
    {label: 'comma adds a space', code: 'def make_fan(name):\n    print(name, "_fan")\n\nmake_fan("sam")', msg: 'sam _fan', why: 'No error, but look closely: there’s a space before <code>_fan</code>. Commas in <code>print</code> always add a space. To join strings with nothing in between, use <code>+</code>: <code>name + "_fan"</code>.'}
  ];
  const code = $('erCode'), msg = $('erMsg'), why = $('erWhy');
  function show(e) { code.innerHTML = e.code.split('\n').map(hl).join('\n'); msg.textContent = e.msg; msg.style.color = /^(\(|sam)/.test(e.msg) ? 'var(--muted)' : ''; why.innerHTML = e.why; }
  chipRow($('erChips'), E, e => e.label, show);
  show(E[0]);
})();

/* 08 quiz */
(() => {
  const Q = [
    {q: 'What does this print?', code: 'def add_ten(n):\n    print(n + 10)\n\nadd_ten(5)\nadd_ten(-10)', opts: ['15\n0', '15', '5\n-10', 'Nothing'], a: 0, why: 'Two calls, so the body runs twice: 5 + 10, then -10 + 10.'},
    {q: 'What does this program print?', code: 'def greet():\n    print("hi")', opts: ['hi', 'Nothing', 'An error'], a: 1, why: 'The function is defined but never called, so its body never runs.'},
    {q: 'In this program, which is the argument?', code: 'def spider_legs(num_spiders):\n    print(num_spiders * 8)\n\nspider_legs(3)', opts: ['num_spiders', '3', '8', 'spider_legs'], a: 1, why: 'The argument is the value in the call. <code>num_spiders</code> is the parameter that receives it.'},
    {q: 'What does this print?', code: 'print("A")\n\ndef show_b():\n    print("B")\n\nprint("C")\nshow_b()', opts: ['A\nB\nC', 'A\nC\nB', 'A\nC', 'B\nA\nC'], a: 1, why: 'The <code>def</code> doesn’t print anything. B prints only when <code>show_b()</code> is called, which is the last line.'},
    {q: 'What does this print?', code: 'def half(x):\n    print(x / 2)\n\nhalf(8)', opts: ['4', '4.0', '4.5', 'An error'], a: 1, why: 'Division with <code>/</code> always gives a float, even when it divides evenly.'},
    {q: 'What does this print?', code: 'def double_number(x):\n    print(2 * x)\n\nx = 10\ny = 4\ndouble_number(y)', opts: ['20', '8', '14', 'An error'], a: 1, why: 'The argument is <code>y</code>, whose value is 4. That 4 is stored in the parameter <code>x</code> inside the function; the outside <code>x = 10</code> doesn’t matter here.'},
    {q: 'What does this print?', code: 'def double_number(x):\n    print(2 * x)\n\ndouble_number("ha")', opts: ['haha', 'ha ha', '2ha', 'TypeError'], a: 0, why: 'A string times a whole number repeats the string. No error, but it shows the function wasn’t really meant for text.'},
    {q: 'What happens?', code: 'def double_number(x):\n    print(2 * x)\n\ndouble_number(3, 4)', opts: ['It prints 6 and 8', 'It prints 14', 'TypeError'], a: 2, why: 'The function has one parameter, so it accepts exactly one argument.'},
    {q: 'What does this AP pseudocode display?', code: 'PROCEDURE addOne(n)\n{\n   DISPLAY(n + 1)\n}\n\naddOne(4)\naddOne(9)', opts: ['5 10', '4 9', 'n + 1 n + 1', '14'], a: 0, why: 'Each call stores its argument in <code>n</code> and displays one more than it.'}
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
  const G = ['# Prints a greeting for the person named name', 'def greet(name):'];
  U5.codeAlong(box, {title: 'Example 1: A greeting', goal: 'Write a function that greets anyone by name.', steps: [
    {code: G, note: '<p>Start with a comment that says what the function will do, then the <code>def</code> line. The parameter <code>name</code> is a placeholder: we don’t know whose name yet.</p><p>This won’t run yet. Python needs a body after the colon.</p>'},
    {code: [...G, '    print("Hello, " + name + "!")'], out: '', note: '<p>The body is indented. It uses the parameter like any other variable. <code>+</code> joins the pieces with no extra spaces, so the space after the comma is inside the quotes.</p><p>Run it now and <strong>nothing prints</strong>. Why? We’ve only <em>defined</em> the function.</p>'},
    {code: [...G, '    print("Hello, " + name + "!")', '', 'greet("Ana")', 'greet("Mr. Smith")'], out: 'Hello, Ana!\nHello, Mr. Smith!', note: '<p>Two calls, not indented, below the <code>def</code>. Each call puts a different argument into <code>name</code>, and the body runs once per call.</p>', tryit: 'Call it with your own name. Then try <code>greet()</code> with nothing inside: what does the error say?'}
  ]});
  const D = ['# Prints about how old age human years is in dog years', 'def dog_years(age):', '    dog_age = age * 7'];
  U5.codeAlong(box, {title: 'Example 2: Dog years', goal: 'Turn a human age into dog years (the old “times 7” rule) and print a sentence about it.', steps: [
    {code: D, note: '<p>The calculation goes in its own line and its own variable, <code>dog_age</code>. That keeps the print line short and readable.</p>'},
    {code: [...D, '    print(age, "human years is about", dog_age, "dog years")'], out: '', note: '<p>Commas in <code>print</code> put one space between each piece, and numbers don’t need <code>str()</code>. Still no output: no call yet.</p>'},
    {code: [...D, '    print(age, "human years is about", dog_age, "dog years")', '', 'dog_years(3)', 'dog_years(10)'], out: '3 human years is about 21 dog years\n10 human years is about 70 dog years', note: '<p>Same function, two arguments, two answers. That’s the point of a parameter.</p>', tryit: 'Try <code>dog_years(2.5)</code>. What kind of number comes out?'}
  ]});
  const C = ['# Prints a two-line cheer for team', 'def cheer(team):', '    print("Let\'s go, " + team + "!")', '    print(team + "! " + team + "!")'];
  U5.codeAlong(box, {title: 'Example 3: A cheer, with a variable as the argument', goal: 'A function body can be several lines long, and the argument can be a variable.', steps: [
    {code: C, note: '<p>Both <code>print</code> lines are indented, so both belong to the function. Every call runs the whole body, top to bottom.</p><p>The string <code>"Let\'s go, "</code> has an apostrophe inside double quotes. That’s fine.</p>'},
    {code: [...C, '', 'cheer("Lions")'], out: "Let's go, Lions!\nLions! Lions!", note: '<p>One call, two lines of output.</p>'},
    {code: [...C, '', 'cheer("Lions")', 'mascot = "Wolves"', 'cheer(mascot)'], out: "Let's go, Lions!\nLions! Lions!\nLet's go, Wolves!\nWolves! Wolves!", note: '<p>The argument is the variable <code>mascot</code>. Python passes in its <em>value</em>, <code>"Wolves"</code>, and stores it in <code>team</code>. The names don’t have to match.</p>', tryit: 'Add a third line to the body. Does it run for both calls?'}
  ]});
})();
