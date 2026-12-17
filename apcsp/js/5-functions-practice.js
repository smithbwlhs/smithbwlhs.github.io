const $ = id => document.getElementById(id);
const {hl, canvas, W, H} = U5;
const escC = s => String(s).replace(/[&<>]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
const circle = (r, color, x, y) => ({type: 'circle', r, color, x, y});
const rect = (w, h, x, y, color) => ({type: 'rect', w, h, x, y, color});

/* one practice problem */
function problem(box, p) {
  const d = document.createElement('div'); d.className = 'lab';
  d.innerHTML = `<div class="lab-title">${p.id} · ${p.title}${p.challenge ? ' <span style="color:var(--warn)">· Challenge</span>' : ''}</div>
    <div>${p.task}</div>
    <h4 style="margin:12px 0 6px;font-size:14px;color:var(--muted)">${p.debug ? 'The buggy program' : 'Sample calls'}</h4>
    <pre class="code" style="margin-bottom:10px">${p.calls.map(hl).join('\n')}</pre>
    <h4 style="margin:12px 0 6px;font-size:14px;color:var(--muted)">${p.shapes ? 'Your canvas should look like this' : 'Expected output'}</h4>
    <div class="out"></div>
    <div style="margin-top:12px">${p.hints.map((h, i) => `<details><summary>Hint ${i + 1}</summary><p>${h}</p></details>`).join('')}
    <details><summary>Show a solution</summary><pre class="code sol" style="margin-bottom:8px">${p.solution.map(hl).join('\n')}</pre><div class="row" style="margin:0"><button class="copy">Copy solution</button><span class="copied" aria-live="polite"></span></div>${p.note ? `<p class="mini" style="margin-top:8px">${p.note}</p>` : ''}</details></div>`;
  box.appendChild(d);
  const out = d.querySelector('.out');
  if (p.shapes) { out.className = 'canvas'; out.style.maxWidth = '280px'; canvas(out, p.shapes, {grid: true}); }
  else out.innerHTML = `<pre class="term" style="max-width:760px">${escC(p.out)}</pre>`;
  d.querySelector('.copy').onclick = async () => {
    const msg = d.querySelector('.copied');
    try { await navigator.clipboard.writeText(p.solution.join('\n') + '\n'); msg.textContent = 'Copied.'; }
    catch (e) { msg.textContent = 'Your browser blocked copying. Select the code and copy it yourself.'; }
  };
}

/* Part A */
[
  {id: 'A1', title: 'Shout', task: '<p>Write <code>shout(word)</code> that prints the word followed by three exclamation points, with no space.</p>',
    calls: ['shout("pizza")', 'shout("Friday")'], out: 'pizza!!!\nFriday!!!',
    hints: ['One parameter, one <code>print</code>. It’s 5.1.7 Make Username with a different ending.', 'Join with <code>+</code>, not a comma, or you’ll get a space before the <code>!!!</code>.'],
    solution: ['# Prints word followed by three exclamation points', 'def shout(word):', '    print(word + "!!!")', '', 'shout("pizza")', 'shout("Friday")']},
  {id: 'A2', title: 'Celsius to Fahrenheit', task: '<p>Write <code>celsius_to_fahrenheit(c)</code>. Use the formula <code>F = C × 9 / 5 + 32</code>, then print both temperatures in the format below.</p>',
    calls: ['celsius_to_fahrenheit(20)', 'celsius_to_fahrenheit(100)', 'celsius_to_fahrenheit(-40)'], out: '20 C is 68.0 F\n100 C is 212.0 F\n-40 C is -40.0 F',
    hints: ['Calculate first, into its own variable, then print.', 'The output has spaces between every piece, and two of the pieces are numbers. Commas in <code>print</code> handle both.', 'Why <code>68.0</code> and not <code>68</code>? The <code>/</code>.'],
    solution: ['# Converts a Celsius temperature to Fahrenheit and prints both', 'def celsius_to_fahrenheit(c):', '    f = c * 9 / 5 + 32', '    print(c, "C is", f, "F")', '', 'celsius_to_fahrenheit(20)', 'celsius_to_fahrenheit(100)', 'celsius_to_fahrenheit(-40)']},
  {id: 'A3', title: 'Tip calculator', task: '<p>Write <code>tip_calculator(bill, percent)</code> that prints the tip and the total, on two lines. A 20 percent tip on $40 is 40 × 20 / 100.</p>',
    calls: ['tip_calculator(40, 20)', 'tip_calculator(25, 18)'], out: 'Tip: 8.0\nTotal: 48.0\nTip: 4.5\nTotal: 29.5',
    hints: ['Two parameters, in the order bill, then percent.', 'Two steps: the tip, then the total, which uses the tip. Then two <code>print</code>s.'],
    solution: ['# Prints the tip and the total for a bill, given the tip percent', 'def tip_calculator(bill, percent):', '    tip = bill * percent / 100', '    total = bill + tip', '    print("Tip:", tip)', '    print("Total:", total)', '', 'tip_calculator(40, 20)', 'tip_calculator(25, 18)']},
  {id: 'A4', title: 'Seat ticket', task: '<p>Write <code>seat_ticket(name, row, seat)</code>. The row is a letter (a string) and the seat is a number. Match the format exactly: no space before the comma.</p>',
    calls: ['seat_ticket("Ana", "B", 12)', 'seat_ticket("Kai", "F", 3)'], out: 'Ana - Row B, Seat 12\nKai - Row F, Seat 3',
    hints: ['Commas in <code>print</code> would put a space before the comma after the row letter, so build the line with <code>+</code>.', 'One of the three parameters is a number. What does <code>+</code> need you to do to it first?'],
    solution: ['# Prints a ticket line like: Ana - Row B, Seat 12', 'def seat_ticket(name, row, seat):', '    print(name + " - Row " + row + ", Seat " + str(seat))', '', 'seat_ticket("Ana", "B", 12)', 'seat_ticket("Kai", "F", 3)']},
  {id: 'A5', title: 'Receipt', task: '<p>Write two functions. <code>print_divider()</code> takes <strong>no parameters</strong> and prints 20 dashes. <code>receipt(item, price)</code> calls <code>print_divider()</code>, prints the item and price, then calls <code>print_divider()</code> again.</p>',
    calls: ['receipt("Nachos", 6)', 'receipt("Lemonade", 2.5)'], out: '--------------------\nNachos: $6\n--------------------\n--------------------\nLemonade: $2.5\n--------------------',
    hints: ['A function with no parameters still needs the parentheses: <code>def print_divider():</code> and <code>print_divider()</code>.', 'Typing 20 dashes works. So does <code>"-" * 20</code>: a string times a whole number repeats it (remember <code>double_number("ha")</code>?).', 'There’s no space after the <code>$</code>, so that part needs <code>+</code> and <code>str(price)</code>.'],
    solution: ['# Prints a line of 20 dashes', 'def print_divider():', '    print("-" * 20)', '', '# Prints one item on a receipt between two dividers', 'def receipt(item, price):', '    print_divider()', '    print(item + ": $" + str(price))', '    print_divider()', '', 'receipt("Nachos", 6)', 'receipt("Lemonade", 2.5)']},
  {id: 'A6', title: 'Debug it', debug: true, task: '<p>This program should print <code>Area: 20</code>, but it has <strong>three bugs</strong>. It is in your Part A starter code, commented out. Uncomment it, run it, read each error, and fix one at a time.</p>',
    calls: ['# Prints the area of a width x height rectangle', 'def rectangle_info(width height):', '    area = width * heigth', '    print("Area: " + area)', '', 'rectangle_info(4, 5)'], out: 'Area: 20',
    hints: ['The first error is on the <code>def</code> line: how are parameters separated?', 'The next error is a <code>NameError</code>. Read the name it complains about letter by letter.', 'The last one is a <code>TypeError</code> about joining a string and an int.'],
    solution: ['# Prints the area of a width x height rectangle', 'def rectangle_info(width, height):', '    area = width * height', '    print("Area: " + str(area))', '', 'rectangle_info(4, 5)'], note: 'The three fixes: a comma between the parameters, <code>heigth</code> spelled <code>height</code>, and <code>str(area)</code>.'},
  {id: 'A7', title: 'Split the bill', challenge: true, task: '<p>Write <code>split_bill(total, people)</code> that divides a bill evenly and prints what each person pays. Then add an <code>if</code> (Unit 4!) so that if <code>people</code> is 0, it prints <code>Nobody to split with!</code> instead of crashing.</p>',
    calls: ['split_bill(60, 4)', 'split_bill(90, 3)', 'split_bill(20, 0)'], out: 'Each person pays $15.0\nEach person pays $30.0\nNobody to split with!',
    hints: ['Get the first two calls working first. What error do you get for <code>split_bill(20, 0)</code> without the <code>if</code>?', 'An <code>if</code>/<code>else</code> can go inside a function body. Check for 0 <em>before</em> dividing.'],
    solution: ['# Prints what each person pays when total is split evenly', 'def split_bill(total, people):', '    if people == 0:', '        print("Nobody to split with!")', '    else:', '        each = total / people', '        print("Each person pays $" + str(each))', '', 'split_bill(60, 4)', 'split_bill(90, 3)', 'split_bill(20, 0)'], note: 'Try <code>split_bill(100, 3)</code> too. The long decimal is normal; rounding money is coming later.'}
].forEach(p => problem($('probA'), p));

/* Part B */
const DC = ['# Draws a circle with this radius and color, centered at (x, y)', 'def draw_circle(radius, color, x, y):', '    circ = Circle(radius)', '    circ.set_color(color)', '    circ.set_position(x, y)', '    add(circ)'];
const face = (x, y) => [circle(50, 'yellow', x, y), circle(6, 'black', x - 18, y - 15), circle(6, 'black', x + 18, y - 15), rect(40, 8, x - 20, y + 18, 'black')];
const house = (x, y, c) => [rect(120, 100, x, y, c), rect(30, 50, x + 45, y + 50, 'brown'), rect(25, 25, x + 15, y + 20, 'white'), rect(25, 25, x + 80, y + 20, 'white')];
[
  {id: 'B1', title: 'Stripes', task: '<p>Write <code>draw_stripe(y, color)</code> that draws a rectangle as wide as the canvas and <code>STRIPE_HEIGHT</code> tall, with its top edge at <code>y</code>. Use it three times to make a flag.</p>',
    calls: ['STRIPE_HEIGHT = 160', '', 'draw_stripe(0, Color.blue)', 'draw_stripe(160, Color.yellow)', 'draw_stripe(320, Color.red)'], shapes: [rect(W, 160, 0, 0, 'blue'), rect(W, 160, 0, 160, 'yellow'), rect(W, 160, 0, 320, 'red')],
    hints: ['A stripe always starts at the left edge, x = 0.', 'Use <code>get_width()</code> for the width so it fills the canvas whatever its size.'],
    solution: ['STRIPE_HEIGHT = 160', '', '# Draws a full-width stripe in color with its top edge at y', 'def draw_stripe(y, color):', '    stripe = Rectangle(get_width(), STRIPE_HEIGHT)', '    stripe.set_position(0, y)', '    stripe.set_color(color)', '    add(stripe)', '', 'draw_stripe(0, Color.blue)', 'draw_stripe(160, Color.yellow)', 'draw_stripe(320, Color.red)']},
  {id: 'B2', title: 'Vertical lines', task: '<p>Write <code>vertical_line(x, length)</code> that draws a line starting at the top of the canvas, at <code>x</code>, going straight down for <code>length</code> pixels.</p>',
    calls: ['vertical_line(100, 300)', 'vertical_line(200, 150)', 'vertical_line(300, 450)'], shapes: [{type: 'line', x1: 100, y1: 0, x2: 100, y2: 300, color: 'black'}, {type: 'line', x1: 200, y1: 0, x2: 200, y2: 150, color: 'black'}, {type: 'line', x1: 300, y1: 0, x2: 300, y2: 450, color: 'black'}],
    hints: ['On a vertical line, which coordinate is the same at both ends?', 'The top of the canvas is y = 0.'],
    solution: ['# Draws a line straight down from (x, 0), length pixels long', 'def vertical_line(x, length):', '    line = Line(x, 0, x, length)', '    add(line)', '', 'vertical_line(100, 300)', 'vertical_line(200, 150)', 'vertical_line(300, 450)']},
  {id: 'B3', title: 'Faces', task: '<p>Write <code>draw_face(x, y)</code> that draws a face centered at <code>(x, y)</code>: a yellow circle with radius 50, two black eyes with radius 6 at 18 pixels left and right of center and 15 pixels up, and a black 40 × 8 rectangle for a mouth whose upper-left corner is 20 left of center and 18 down.</p>',
    calls: ['draw_face(120, 150)', 'draw_face(280, 330)'], shapes: [...face(120, 150), ...face(280, 330)],
    hints: ['Every position in the function is the face’s center plus or minus something: <code>x - 18</code>, <code>y - 15</code>, and so on.', 'Copy <code>draw_circle</code> from 5.3.3 to the top of your program and call it for the head and the eyes.', 'Head first, so the eyes and mouth go on top.'],
    solution: [...DC, '', '# Draws a smiley face centered at (x, y)', 'def draw_face(x, y):', '    draw_circle(50, Color.yellow, x, y)', '    draw_circle(6, Color.black, x - 18, y - 15)', '    draw_circle(6, Color.black, x + 18, y - 15)', '    mouth = Rectangle(40, 8)', '    mouth.set_position(x - 20, y + 18)', '    mouth.set_color(Color.black)', '    add(mouth)', '', 'draw_face(120, 150)', 'draw_face(280, 330)']},
  {id: 'B4', title: 'Houses', task: '<p>Write <code>draw_house(x, y, color)</code>. The house is a 120 × 100 rectangle in <code>color</code> with its upper-left corner at <code>(x, y)</code>. Add a brown 30 × 50 door at the bottom middle, and two white 25 × 25 windows.</p>',
    calls: ['draw_house(30, 80, Color.red)', 'draw_house(220, 80, Color.blue)', 'draw_house(125, 300, Color.green)'], shapes: [...house(30, 80, 'red'), ...house(220, 80, 'blue'), ...house(125, 300, 'green')],
    hints: ['Work out the door for one house first. The house is 120 wide and the door 30, so to sit in the middle the door starts (120 − 30) / 2 = 45 pixels in from <code>x</code>.', 'The door is 50 tall and the house 100, so its top is 50 below <code>y</code>.', 'In the picture the windows are 20 down from the top, and 15 in from each side.'],
    solution: ['# Draws a house with its upper-left corner at (x, y)', 'def draw_house(x, y, color):', '    body = Rectangle(120, 100)', '    body.set_position(x, y)', '    body.set_color(color)', '    add(body)', '', '    door = Rectangle(30, 50)', '    door.set_position(x + 45, y + 50)', '    door.set_color(Color.brown)', '    add(door)', '', '    left_window = Rectangle(25, 25)', '    left_window.set_position(x + 15, y + 20)', '    left_window.set_color(Color.white)', '    add(left_window)', '', '    right_window = Rectangle(25, 25)', '    right_window.set_position(x + 80, y + 20)', '    right_window.set_color(Color.white)', '    add(right_window)', '', 'draw_house(30, 80, Color.red)', 'draw_house(220, 80, Color.blue)', 'draw_house(125, 300, Color.green)'],
    note: 'Lots of repeated rectangle code! A <code>draw_rect(width, height, color, x, y)</code> helper would make this much shorter. Try writing one.'},
  {id: 'B5', title: 'A row of circles', challenge: true, task: '<p>Write <code>draw_row(count, y)</code> that draws <code>count</code> purple circles with radius 20 in a row at height <code>y</code>, touching each other, starting at the left edge. Use a <code>for</code> loop from Unit 4.</p>',
    calls: ['draw_row(10, 100)', 'draw_row(5, 220)', 'draw_row(3, 340)'], shapes: [[10, 100], [5, 220], [3, 340]].flatMap(([n, y]) => Array.from({length: n}, (_, i) => circle(20, 'purple', 20 + i * 40, y))),
    hints: ['The loop runs <code>count</code> times: <code>for i in range(count):</code>.', 'This is The Worm from 4.7.5 inside a function. The first center is one radius in, and each next circle is one diameter (40) further right.'],
    solution: [...DC, '', '# Draws count touching circles in a row at height y', 'def draw_row(count, y):', '    for i in range(count):', '        draw_circle(20, Color.purple, 20 + i * 40, y)', '', 'draw_row(10, 100)', 'draw_row(5, 220)', 'draw_row(3, 340)']}
].forEach(p => problem($('probB'), p));

/* warm-up trace */
U5.quiz($('quizBox'), $('score'), $('quizReset'), [
  {q: 'What does this print?', code: 'def mystery(a, b):\n    print(b)\n    print(a)\n\nmystery(1, 2)', opts: ['1\n2', '2\n1', 'b\na', '3'], a: 1, why: '<code>a</code> is 1 and <code>b</code> is 2, and the body prints <code>b</code> first.'},
  {q: 'What does this print?', code: 'def show(x):\n    print(x * 2)\n\nshow(3)\nshow("3")', opts: ['6\n6', '6\n33', '6\nTypeError', '33\n33'], a: 1, why: '<code>3 * 2</code> is 6, but <code>"3" * 2</code> repeats the string: <code>33</code>.'},
  {q: 'How many lines does this print?', code: 'def line():\n    print("---")\n\ndef box():\n    line()\n    print("| |")\n    line()\n\nbox()\nbox()', opts: ['3', '4', '6', '2'], a: 2, why: 'Each <code>box()</code> prints 3 lines (two come from <code>line()</code>), and it’s called twice.'},
  {q: 'What does this print?', code: 'def greet(name):\n    print("Hi " + name)\n\nname = "Sam"\ngreet("Kai")', opts: ['Hi Sam', 'Hi Kai', 'Hi name', 'An error'], a: 1, why: 'The parameter <code>name</code> gets the argument <code>"Kai"</code>. The outside variable doesn’t matter.'},
  {q: 'What happens?', code: 'def area(w, h):\n    print(w * h)\n\narea(5)', opts: ['It prints 5', 'It prints 0', 'TypeError'], a: 2, why: 'Two parameters need two arguments: <code>area() missing 1 required positional argument: \'h\'</code>.'},
  {q: 'Which line draws a square whose upper-left corner is at (10, 20)?', code: 'def draw_square(size, color, x, y):\n    ...', opts: ['draw_square(10, 20, 50, Color.red)', 'draw_square(50, Color.red, 10, 20)', 'draw_square(Color.red, 50, 10, 20)', 'draw_square(50, Color.red, 20, 10)'], a: 1, why: 'Same order as the parameters: size, color, x, y.'},
  {q: 'What does this AP pseudocode display?', code: 'PROCEDURE twice(n)\n{\n   DISPLAY(n)\n   DISPLAY(n)\n}\n\ntwice(4)\ntwice(7)', opts: ['4 7', '4 4 7 7', '4 7 4 7', '8 14'], a: 1, why: 'Each call displays its argument twice before the next call starts.'}
]);

U5.navSpy();
