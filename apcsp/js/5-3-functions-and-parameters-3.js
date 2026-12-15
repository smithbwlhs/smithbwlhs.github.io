const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const {hl, canvas, W, H} = U5;
const code = lines => lines.map(hl).join('\n');
function chipRow(box, items, label, onPick) {
  items.forEach(it => { const b = document.createElement('button'); b.textContent = label(it); b.onclick = () => onPick(it); box.appendChild(b); });
}
const circle = (r, color, x, y) => ({type: 'circle', r, color, x, y});
const rect = (w, h, x, y, color) => ({type: 'rect', w, h, x, y, color});

/* hero: build a draw_circle call */
(() => {
  const R = $('hcR'), C = $('hcC'), X = $('hcX'), Y = $('hcY');
  function run() {
    $('hcCall').innerHTML = hl(`draw_circle(${R.value}, ${C.value}, ${X.value}, ${Y.value})`);
    canvas($('hcCanvas'), [circle(+R.value, C.value, +X.value, +Y.value)], {grid: true, anchors: [{x: +X.value, y: +Y.value}]});
  }
  [R, C, X, Y].forEach(e => e.addEventListener('input', run)); run();
})();

/* 01 Draw Circles */
const DRAW_CIRCLE = ['# This function draws a circle, given', '# the radius, color, and x, y position', '# for the center', 'def draw_circle(radius, color, x, y):', '    circ = Circle(radius)', '    circ.set_color(color)', '    circ.set_position(x, y)', '    add(circ)'];
$('dcCode').innerHTML = code([...DRAW_CIRCLE, '', 'draw_circle(40, Color.red, 100, 200)', 'draw_circle(50, Color.green, 50, 100)', 'draw_circle(70, Color.blue, get_width()/2, get_height()/2)']);
canvas($('dcCanvas'), [circle(40, 'red', 100, 200), circle(50, 'green', 50, 100), circle(70, 'blue', W / 2, H / 2)], {grid: true});

/* 02 anchor lab */
(() => {
  const S = [
    {name: 'Circle', code: (x, y) => ['ball = Circle(50)', `ball.set_position(${x}, ${y})`, 'add(ball)'], shapes: (x, y) => [circle(50, 'blue', x, y)], why: 'A circle’s position is its <strong>center</strong>. Drag it to 0, 0 and only a quarter of it shows.'},
    {name: 'Rectangle', code: (x, y) => ['box = Rectangle(120, 80)', `box.set_position(${x}, ${y})`, 'add(box)'], shapes: (x, y) => [rect(120, 80, x, y, 'orange')], why: 'A rectangle’s position is its <strong>upper-left corner</strong>. The rest of it hangs down and to the right.'},
    {name: 'Line', code: (x, y) => [`line = Line(${x}, ${y}, ${x + 150}, ${y + 60})`, 'add(line)'], shapes: (x, y) => [{type: 'line', x1: x, y1: y, x2: x + 150, y2: y + 60, color: 'black'}], why: 'A line is made from both endpoints at once: <code>(x1, y1)</code> is where it starts, <code>(x2, y2)</code> where it ends. Here the end is always 150 right and 60 down from the start.', end: true},
    {name: 'Text', code: (x, y) => ['label = Text("Hello")', 'label.set_font("30pt Arial")', `label.set_position(${x}, ${y})`, 'add(label)'], shapes: (x, y) => [{type: 'text', s: 'Hello', x, y, font: '30pt Arial', color: 'black'}], why: 'Text’s position is its <strong>lower-left corner</strong>. Put it at y = 0 and it disappears off the top.'}
  ];
  let cur = S[0];
  const X = $('anX'), Y = $('anY');
  function run() {
    const x = +X.value, y = +Y.value;
    $('anXv').textContent = x; $('anYv').textContent = y;
    $('anCode').innerHTML = code(cur.code(x, y));
    const anchors = [{x, y, label: `(${x}, ${y})`}];
    if (cur.end) anchors.push({x: x + 150, y: y + 60, label: `(${x + 150}, ${y + 60})`});
    canvas($('anCanvas'), cur.shapes(x, y), {grid: true, anchors});
    $('anWhy').innerHTML = cur.why;
  }
  chipRow($('anChips'), S, s => s.name, s => { cur = s; run(); });
  [X, Y].forEach(e => e.addEventListener('input', run)); run();
})();

/* 03 centering */
(() => {
  const SW = 160, SH = 100;
  const XS = [['get_width() / 2', W / 2], ['get_width() / 2 - SIGN_WIDTH / 2', W / 2 - SW / 2], ['get_width() - SIGN_WIDTH', W - SW], ['SIGN_WIDTH / 2', SW / 2]];
  const YS = [['get_height() / 2', H / 2], ['get_height() / 2 - SIGN_HEIGHT / 2', H / 2 - SH / 2], ['get_height() / 2 - SIGN_HEIGHT', H / 2 - SH], ['SIGN_HEIGHT / 2', SH / 2]];
  const xs = $('ceX'), ys = $('ceY');
  XS.forEach(([t], i) => xs.add(new Option(t, i))); YS.forEach(([t], i) => ys.add(new Option(t, i)));
  function run() {
    const x = XS[+xs.value][1], y = YS[+ys.value][1];
    canvas($('ceCanvas'), [{type: 'line', x1: W / 2, y1: 0, x2: W / 2, y2: H, color: '#e0218a'}, {type: 'line', x1: 0, y1: H / 2, x2: W, y2: H / 2, color: '#e0218a'}, rect(SW, SH, x, y, 'blue')], {grid: true, anchors: [{x, y, label: `(${x}, ${y})`}]});
    const okX = x === W / 2 - SW / 2, okY = y === H / 2 - SH / 2, st = $('ceStatus');
    st.className = 'status ' + (okX && okY ? 'ok' : 'bad');
    st.textContent = okX && okY ? '✓ Centered both ways.' : `✗ ${!okX ? 'Not centered left to right' : ''}${!okX && !okY ? '; ' : ''}${!okY ? (okX ? 'Not centered top to bottom' : 'not centered top to bottom') : ''}.`;
    $('ceWhy').innerHTML = `The corner is at <code>(${x}, ${y})</code>, so the sign spans x from ${x} to ${x + SW} and y from ${y} to ${y + SH}. ` + (okX && okY ? 'Its middle is exactly (200, 240), where the pink lines cross.' : 'Its middle should be at (200, 240), where the pink lines cross.');
  }
  xs.addEventListener('input', run); ys.addEventListener('input', run); run();
})();

/* 04 argument order */
(() => {
  const P = ['radius', 'color', 'x', 'y'];
  const T = [
    {call: 'draw_circle(300, 400, 40, Color.blue)', args: ['300', '400', '40', 'Color.blue'], why: 'This follows the order the <em>question</em> mentions things, not the order of the parameters. The radius would be 300 and the color 400, and <code>Color.blue</code> ends up as the y position. It can’t draw that.', shapes: []},
    {call: 'draw_circle(300, 400, Color.blue, 40)', args: ['300', '400', 'Color.blue', '40'], why: 'Again a 300-pixel radius, and now <code>Color.blue</code> is the x position. Nothing sensible gets drawn.', shapes: []},
    {call: 'draw_circle(40, Color.blue, 400, 300)', args: ['40', 'Color.blue', '400', '300'], why: 'Close: right radius and color, but x and y are swapped. The center lands on the right edge at (400, 300), so half the circle is off the canvas.', shapes: [circle(40, 'blue', 400, 300)], anchor: {x: 400, y: 300}},
    {call: 'draw_circle(40, Color.blue, 300, 400)', args: ['40', 'Color.blue', '300', '400'], why: '✓ Radius, color, x, y, in the same order as the <code>def</code> line.', shapes: [circle(40, 'blue', 300, 400)], anchor: {x: 300, y: 400}, ok: true}
  ];
  function show(t) {
    $('orPm').innerHTML = `<div style="grid-column:1/-1;margin-bottom:4px">${hl(t.call)}</div>` + P.map((p, i) => `<span class="p">${p}</span><span class="arr">←</span><span class="a">${esc(t.args[i])}</span>`).join('');
    $('orWhy').innerHTML = (t.ok ? '' : '<strong style="color:var(--false)">✗</strong> ') + t.why;
    canvas($('orCanvas'), t.shapes, {grid: true, anchors: [{x: 300, y: 400, label: 'want (300, 400)'}]});
  }
  chipRow($('orChips'), T, t => t.call, show);
  show(T[0]);
})();

/* 05 snowman */
(() => {
  $('snCode').innerHTML = code(['# Draws green ground along the bottom.', '# No parameters: it always does the same thing.', 'def draw_ground():', '    ground = Rectangle(get_width(), 80)', '    ground.set_position(0, get_height() - 80)', '    ground.set_color(Color.green)', '    add(ground)', '', '# Draws a snowman whose center is at x.', 'def draw_snowman(x):', '    draw_circle(50, Color.gray, x, 350)', '    draw_circle(35, Color.gray, x, 270)', '    draw_circle(25, Color.gray, x, 212)', '', 'draw_ground()', 'draw_snowman(100)', 'draw_snowman(300)']);
  const sm = x => [circle(50, 'gray', x, 350), circle(35, 'gray', x, 270), circle(25, 'gray', x, 212)];
  canvas($('snCanvas'), [rect(W, 80, 0, H - 80, 'green'), ...sm(100), ...sm(300)], {grid: true});
})();

/* 06 text on a circle */
(() => {
  const DX = $('txDx'), DY = $('txDy'), CX = 200, CY = 240;
  function run() {
    const dx = +DX.value, dy = +DY.value;
    $('txDxv').textContent = dx; $('txDyv').textContent = dy;
    const sx = dx < 0 ? ` - ${-dx}` : dx > 0 ? ` + ${dx}` : '', sy = dy < 0 ? ` - ${-dy}` : dy > 0 ? ` + ${dy}` : '';
    $('txCode').innerHTML = code(['draw_circle(40, Color.purple, 200, 240)', 'num = Text("8")', 'num.set_font("30pt Arial")', 'num.set_color(Color.white)', `num.set_position(200${sx}, 240${sy})`, 'add(num)']);
    const box = $('txCanvas');
    canvas(box, [circle(40, 'purple', CX, CY), {type: 'text', s: '8', x: CX + dx, y: CY + dy, font: '30pt Arial', color: 'white'}], {anchors: [{x: CX + dx, y: CY + dy}]});
    const t = box.querySelector('svg text:not(.alabel):not(.gt)');
    let ok = false;
    try { const b = t.getBBox(); ok = Math.abs(b.x + b.width / 2 - CX) <= 4 && Math.abs(b.y + b.height / 2 - CY) <= 5; } catch (e) {}
    const st = $('txStatus');
    st.className = 'status ' + (ok ? 'ok' : dx === 0 && dy === 0 ? '' : 'bad');
    st.textContent = ok ? '✓ Looks centered.' : dx === 0 && dy === 0 ? 'The pink dot is the text’s lower-left corner, at the circle’s center.' : 'Keep nudging.';
    $('txWhy').innerHTML = ok ? `So the text goes about ${-dx} left and ${dy} down from the center. The exact numbers depend on the font size and the digits, so expect to adjust by eye in CodeHS too.` : 'Move it <em>left</em> by about half the text’s width and <em>down</em> by about half its height.';
  }
  [DX, DY].forEach(e => e.addEventListener('input', run)); run();
})();

/* 07 code-along */
(() => {
  const box = $('caBox');
  const SQ = ['# Draws a size x size square in color', '# with its upper-left corner at (x, y)', 'def draw_square(size, color, x, y):', '    square = Rectangle(size, size)'];
  const SQ2 = [...SQ, '    square.set_position(x, y)', '    square.set_color(color)', '    add(square)'];
  U5.codeAlong(box, {title: 'Example 1: Squares', goal: 'One function, four parameters, any number of squares.', steps: [
    {code: SQ, shapes: [], note: '<p>A square is a rectangle whose width and height are the same, so one parameter, <code>size</code>, fills both.</p>'},
    {code: SQ2, shapes: [], note: '<p>Position, color, add. The canvas is still empty: we’ve defined the function but haven’t called it.</p>'},
    {code: [...SQ2, '', 'draw_square(100, Color.red, 50, 50)', 'draw_square(60, Color.blue, 250, 80)', 'draw_square(150, Color.green, 125, 280)'], shapes: [rect(100, 100, 50, 50, 'red'), rect(60, 60, 250, 80, 'blue'), rect(150, 150, 125, 280, 'green')], note: '<p>Three calls, three squares. Each <code>(x, y)</code> is the square’s upper-left corner.</p>', tryit: 'Center the green square left to right. What should its x be? (Section 03.)'}
  ]});
  const TG = ['# Draws a bullseye target centered at (x, y)', 'def draw_target(x, y):', '    draw_circle(60, Color.red, x, y)'];
  U5.codeAlong(box, {title: 'Example 2: A target, using draw_circle', goal: 'A function that calls another function. Assume <code>draw_circle</code> from 5.3.3 is defined above it.', steps: [
    {code: [...TG, '', 'draw_target(200, 240)'], shapes: [circle(60, 'red', 200, 240)], note: '<p>Start with the biggest ring. Instead of four lines of circle code, one call to <code>draw_circle</code>, passing our <code>x</code> and <code>y</code> straight through.</p>'},
    {code: [TG[0], TG[1], TG[2], '    draw_circle(40, Color.white, x, y)', '', 'draw_target(200, 240)'], shapes: [circle(60, 'red', 200, 240), circle(40, 'white', 200, 240)], note: '<p>Same center, smaller radius, added second, so it sits on top.</p>'},
    {code: [TG[0], TG[1], TG[2], '    draw_circle(40, Color.white, x, y)', '    draw_circle(20, Color.red, x, y)', '', 'draw_target(200, 240)', 'draw_target(80, 80)', 'draw_target(320, 400)'], shapes: [200, 80, 320].flatMap((x, i) => { const y = [240, 80, 400][i]; return [circle(60, 'red', x, y), circle(40, 'white', x, y), circle(20, 'red', x, y)]; }), note: '<p>Three rings per target, three targets: nine circles from three short calls.</p>', tryit: 'Move the 60-pixel ring to the bottom of the function. What happens, and why?'}
  ]});
  const NT = ['# Draws a name tag with its upper-left corner at (x, y)', 'def draw_name_tag(name, x, y):', '    tag = Rectangle(180, 60)', '    tag.set_position(x, y)', '    tag.set_color(Color.blue)', '    add(tag)'];
  const tagShapes = (name, x, y, withText) => [rect(180, 60, x, y, 'blue'), ...(withText ? [{type: 'text', s: name, x: x + 15, y: y + 40, font: '18pt Arial', color: 'white'}] : [])];
  const NT2 = [...NT, '    label = Text(name)', '    label.set_font("18pt Arial")', '    label.set_color(Color.white)', '    label.set_position(x + 15, y + 40)', '    add(label)'];
  U5.codeAlong(box, {title: 'Example 3: Name tags, with text', goal: 'Place text relative to a shape, using the same parameters.', steps: [
    {code: [...NT, '', 'draw_name_tag("Ana", 40, 60)'], shapes: tagShapes('Ana', 40, 60, false), note: '<p>The rectangle uses <code>x</code> and <code>y</code> directly as its upper-left corner.</p>'},
    {code: [...NT2, '', 'draw_name_tag("Ana", 40, 60)'], shapes: tagShapes('Ana', 40, 60, true), note: '<p>The text’s position is its <em>lower-left</em> corner, so <code>x + 15</code> moves it in from the left edge and <code>y + 40</code> moves its bottom 40 pixels down from the top of the tag. Because both are based on the parameters, the text moves with the tag.</p>'},
    {code: [...NT2, '', 'draw_name_tag("Ana", 40, 60)', 'draw_name_tag("Mr. Smith", 160, 220)', 'draw_name_tag("Kai", 100, 380)'], shapes: [...tagShapes('Ana', 40, 60, true), ...tagShapes('Mr. Smith', 160, 220, true), ...tagShapes('Kai', 100, 380, true)], note: '<p>Every tag’s text lands in the same spot on its tag.</p>', tryit: 'Change <code>y + 40</code> to <code>y</code>. Where does the text go now?'}
  ]});
})();

/* 10 quiz */
U5.quiz($('quizBox'), $('score'), $('quizReset'), [
  {q: 'Using def draw_circle(radius, color, x, y), which call draws a red circle with radius 30 centered at (100, 50)?', code: '', opts: ['draw_circle(100, 50, 30, Color.red)', 'draw_circle(30, Color.red, 100, 50)', 'draw_circle(Color.red, 30, 100, 50)', 'draw_circle(30, Color.red, 50, 100)'], a: 1, why: 'Arguments go in the same order as the parameters: radius, color, x, y.'},
  {q: 'Where is the center of this rectangle?', code: 'box = Rectangle(100, 50)\nbox.set_position(0, 0)\nadd(box)', opts: ['(0, 0)', '(50, 25)', '(100, 50)', '(-50, -25)'], a: 1, why: '(0, 0) is its upper-left corner, so its center is half its width right and half its height down.'},
  {q: 'How much of this circle shows on the canvas?', code: 'ball = Circle(20)\nball.set_position(0, 0)\nadd(ball)', opts: ['All of it', 'Half', 'A quarter', 'None'], a: 2, why: 'Its center is the top-left corner of the canvas, so only the lower-right quarter is on screen.'},
  {q: 'What does this draw?', code: 'line = Line(0, 100, 200, 100)\nadd(line)', opts: ['A vertical line', 'A horizontal line', 'A diagonal line', 'Nothing'], a: 1, why: 'Both endpoints have y = 100, so the line runs straight across.'},
  {q: 'The canvas is 400 wide. What x centers a rectangle that is 100 wide?', code: '', opts: ['200', '150', '100', '300'], a: 1, why: '400 / 2 − 100 / 2 = 150. The rectangle then spans 150 to 250, with its middle at 200.'},
  {q: 'After txt.set_position(50, 80), which part of the text is at (50, 80)?', code: '', opts: ['The center', 'The upper-left corner', 'The lower-left corner', 'The lower-right corner'], a: 2, why: 'Text is positioned by its lower-left corner.'},
  {q: 'Do functions need to have parameters?', code: '', opts: ['Yes', 'No'], a: 1, why: 'A function like <code>draw_ground()</code> takes none and does the same thing every time. Parameters are for when each call should be different.'},
  {q: 'The red, yellow, and green circles are drawn, then the gray rectangle. What do you see?', code: 'draw_circle(25, Color.red, 200, 165)\ndraw_circle(25, Color.yellow, 200, 240)\ndraw_circle(25, Color.green, 200, 315)\nadd(gray_rectangle)', opts: ['A stop light', 'Only a gray rectangle', 'Only the circles', 'An error'], a: 1, why: 'Later shapes go on top. The rectangle covers the lights; add it first.'},
  {q: 'What does this AP pseudocode display?', code: 'PROCEDURE show(n)\n{\n   DISPLAY(n)\n}\n\nPROCEDURE showBoth(a, b)\n{\n   show(b)\n   show(a)\n}\n\nshowBoth(1, 2)', opts: ['1 2', '2 1', '1 1', '2 2'], a: 1, why: '<code>a</code> is 1 and <code>b</code> is 2, but <code>showBoth</code> shows <code>b</code> first.'}
]);

U5.navSpy();
