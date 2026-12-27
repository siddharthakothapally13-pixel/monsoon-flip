'use strict';
const scene = $('game'), canvas = $('view'), ctx = canvas.getContext('2d', {
  alpha: false,
  willReadFrequently: true,
  desynchronized: true
});
const sky = new Image(), auto = new Image(), music = new Audio('assets/ride.mp3');
music.loop = true;
music.volume = .40;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fmt = (n) => String(n).padStart(6, '0');

// Use the calendar date in India everywhere (UTC + 5 hours 30 minutes).
const day = () => new Date(Date.now() + 19800000).toISOString().slice(0, 10);
const read = (key, fallback = 0) => {
  try {
    return localStorage.getItem('mf1.' + key) || fallback;
  } catch {
    return fallback;
  }
};
const save = (k, v) => {
  try {
    localStorage.setItem('mf1.' + k, v);
  } catch {}
};
let taught = read('learn') === 'yes';
let sound = read('sound', 'on') === 'on', ac;
let run = null, state = 'home', mode = 'normal', routeDay = '', bg, water, vehicle;
let W, H, X, Y, road, dpr, unit, ph, pw, zoom, timer = 0, last = 0, scroll = 0, shake = 0, flash = 0, ending = 0, fade = 0;
let particles = [], floating = [], hint = '', hintColor = '', hintUntil = 0, returnFocus, noticeTimer;
const envRand = rng(474), rain = Array.from({
  length: 240
}, () => [
    envRand(),
    envRand(),
    envRand(),
    envRand()
  ]);
const playSong = () => {
  if (sound) music.play().catch(() => {});
};

function unlock() {
  try {
    if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume().catch(() => {});
  } catch {}
}

// Short impact, pickup and flip effects. The soundtrack is a separate local MP3.
function fx(kind) {
  if (!sound || !ac) return;
  const shape = {
    flip: [
      420,
      110,
      .16,
      'triangle',
      .22
    ],
    gold: [
      840,
      1580,
      .12,
      'sine',
      .16
    ],
    bank: [
      1030,
      2010,
      .26,
      'triangle',
      .22
    ],
    crash: [
      145,
      25,
      .38,
      'sawtooth',
      .17
    ],
    smash: [
      160,
      590,
      .24,
      'sawtooth',
      .1
    ],
    miss: [
      240,
      90,
      .21,
      'triangle',
      .1
    ],
    start: [
      85,
      295,
      .33,
      'triangle',
      .21
    ],
    win: [
      480,
      1720,
      .78,
      'triangle',
      .16
    ],
    tap: [
      620,
      480,
      .065,
      'square',
      .045
    ],
    close: [
      450,
      690,
      .085,
      'sine',
      .08
    ]
  }[kind];
  if (!shape) return;
  const [a, b, d, type, v] = shape, o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
  o.type = type;
  o.frequency.setValueAtTime(a, t);
  o.frequency.exponentialRampToValueAtTime(b, t + d);
  g.gain.setValueAtTime(.001, t);
  g.gain.linearRampToValueAtTime(v, t + .009);
  g.gain.exponentialRampToValueAtTime(.001, t + d);
  o.connect(g);
  g.connect(ac.destination);
  o.start(t);
  o.stop(t + d + .01);
}

function syncSound() {
  $('sound').innerHTML = '<i>' + icon(sound ? 'sound' : 'muted') + '</i>';
  $('sound').title = (sound ? 'Mute sound' : 'Enable sound') + ' (M)';
  $('sound').setAttribute('aria-label', sound ? 'Mute sound' : 'Enable sound');
  if (!sound) music.pause();
  else if (state === 'play') playSong();
}
syncSound();

function message(text) {
  $('message').textContent = text;
  $('message').hidden = false;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => $('message').hidden = true, 2100);
}

// Each screen owns its controls. Modal screens suspend the ride.
function setState(s) {
  state = s;
  scene.dataset.scene = s;
  const modal = ![
    'home',
    'play',
    'outro'
  ].includes(s);
  $('home').hidden = s !== 'home';
  $('controls').hidden = modal || s === 'outro';
  $('pause').hidden = s !== 'play';
  $('fullscreen').hidden = s !== 'home' || !document.fullscreenEnabled;
  $('hud').hidden = s !== 'play' && s !== 'outro';
  $('curtain').hidden = !modal;
  if (!modal && document.activeElement instanceof HTMLElement) document.activeElement.blur();
}

function panel(kicker, title, html, actions) {
  $('kicker').textContent = kicker;
  $('heading').textContent = title;
  $('content').innerHTML = html;
  $('actions').replaceChildren();
  const row = document.createElement('div');
  row.className = 'row';
  actions.forEach(([label, handler, ic], index) => {
    let b = document.createElement('button');
    b.className = 'box ' + (index ? 'option' : 'go');
    b.innerHTML = (ic ? '<i>' + icon(ic) + '</i>' : '') + label;
    b.onclick = () => {
      unlock();
      fx('tap');
      handler();
    };
    (index ? row : $('actions')).append(b);
  });
  if (row.childNodes.length) $('actions').append(row);
  $('curtain').scrollTop = 0;
  $('actions').firstChild.focus({
    preventScroll: true
  });
}

function home() {
  music.pause();
  run = null;
  particles = [];
  floating = [];
  hint = '';
  ending = 0;
  shake = flash = fade = 0;
  $('record').textContent = fmt(+read('best'));
  setState('home');
  size();
}

function guide(resume = false) {
  setState('help');
  returnFocus = resume ? 'pause' : 'home';
  panel('MONSOON FLIP', 'How to play', '<p>Reach the finish with <strong>6 of 10 fares</strong> and at least one heart. Daily runs need <strong>9 of 12</strong>.</p>' + '<div class="lesson"><canvas id="goldHelp"></canvas><span>Wait for <strong>gold</strong> to reach your auto. It drives itself. Stay put until the cue says FLIP.</span></div>' + '<div class="lesson"><canvas id="blueHelp"></canvas><span><b>Tap, click or press Space</b> to flip across the road. Catch the matching blue coin to bank one fare.</span></div>' + '<div class="lesson"><canvas id="gateHelp"></canvas><span>Stay clear of red barriers. Three fares in a row earn a one-hit shield.</span></div>' + '<small>Play on a phone or computer. Flip just before a blue coin for a bonus. Press P or use the pause button to take a break.</small>', resume ? [
    [
      'Resume',
      unpause,
      'play'
    ],
    [
      'Back',
      pause
    ]
  ] : [
    [
      'Start ride',
      () => begin(false),
      'play'
    ],
    [
      'Back',
      home,
      'home'
    ]
  ]);
  for (let [id, s] of [
    [
      'goldHelp',
      coins[0]
    ],
    [
      'blueHelp',
      coins[1]
    ],
    [
      'gateHelp',
      gates[1]
    ]
  ]) {
    const c = $(id);
    c.width = s.width;
    c.height = s.height;
    c.getContext('2d', {
      willReadFrequently: true
    }).drawImage(s, 0, 0);
  }
}

function dailyPanel() {
  setState('daily');
  const d = day();
  panel('MUMBAI  ·  ' + d, 'Daily run', '<p>Everyone rides the same route today. It’s faster, with more barriers and a higher target.</p><p>Bank <strong>9 of 12 fares</strong> and reach the finish. Gold first, then flip for blue.</p><p class="stamp">YOUR BEST  ' + fmt(+read('day' + d)) + '</p><small>Unlimited attempts. A new route arrives at midnight in India.</small>', [
    [
      'Start daily',
      () => begin(true),
      'play'
    ],
    [
      'Back',
      home,
      'home'
    ],
    [
      'How to play',
      () => {
        guide();
        returnFocus = 'daily';
        $('actions').firstChild.onclick = () => begin(true);
        $('actions').lastChild.firstChild.onclick = dailyPanel;
      },
      'book'
    ]
  ]);
}

// The first regular ride waits for a flip until the player has completed a pair.
function begin(daily, seed) {
  unlock();
  mode = daily ? 'daily' : 'normal';
  routeDay = day();
  seed = seed ?? (daily ? Number(routeDay.replaceAll('-', '')) : Math.random() * 4294967296 >>> 0);
  run = new Run(seed, daily, onEvent, !taught);
  setState('play');
  hint = '';
  hintColor = '';
  hintUntil = 0;
  flash = shake = ending = 0;
  fade = reduced ? 0 : 1;
  particles = [];
  floating = [];
  last = performance.now();
  size();
  hud();
  music.currentTime = 0;
  playSong();
  fx('start');
}

function pause() {
  if (!run || run.ended) return;
  setState('pause');
  music.pause();
  panel(mode === 'daily' ? 'DAILY RUN' : 'MONSOON FLIP', 'Ride paused', '<p>You’ve banked <strong>' + run.fares + ' of ' + run.n + ' fares</strong>.<br>Pick up gold, then flip for blue.</p>', [
    [
      'Resume',
      unpause,
      'play'
    ],
    [
      'How to play',
      () => guide(true),
      'book'
    ],
    [
      'Menu',
      home,
      'home'
    ]
  ]);
}

function unpause() {
  if (!run || run.ended) return;
  setState('play');
  last = performance.now();
  playSong();
}

function finish() {
  setState('result');
  music.pause();
  const key = run.daily ? 'day' + routeDay : 'best', prev = Number(read(key)), record = run.score > prev;
  if (record) save(key, run.score);
  const title = run.hp === 0 ? 'Out of hearts' : run.won ? run.fares === run.n ? 'Perfect ride!' : 'Ride complete!' : 'Short on fares';
  const comment = run.hp === 0 ? 'Look for FLIP TO DODGE. Switch sides before the red barrier reaches the front wheel.' : run.won ? run.fares === run.n ? 'Every fare reunited. You beat the monsoon!' : 'You made it through Mumbai with ' + run.hp + (run.hp === 1 ? ' heart' : ' hearts') + ' left.' : 'You needed ' + run.goal + ' fares. Catch gold and its blue reflection to bank a fare.';
  const number = fmt(run.score);
  panel((run.daily ? 'DAILY  ·  ' : '') + (record ? 'NEW BEST!' : 'BEST  ' + fmt(prev)), title, '<div class="stats"><span>SCORE<b>' + number + '</b></span><span>FARES<b>' + run.fares + '/' + run.n + '</b></span><span>COMBO<b>' + run.bestChain + 'X</b></span></div><p>' + comment + '</p><small>' + run.perfects + ' late flips · ' + run.dodges + ' dodges' + (run.bonus ? ' · ' + run.bonus + ' finish bonus' : '') + '</small>', [
    [
      run.daily ? 'Retry daily' : 'Ride again',
      () => begin(run.daily),
      'play'
    ],
    [
      'Menu',
      home,
      'home'
    ],
    [
      'Share',
      share,
      'share'
    ]
  ]);
}

async function share() {
  let txt = 'Monsoon Flip' + (run.daily ? ' · Daily ' + routeDay : '') + ' — ' + run.score + ' points, ' + run.fares + '/' + run.n + ' fares. Can you beat my ride?';
  const url = location.origin + location.pathname;
  try {
    if (navigator.share) {
      await navigator.share({
        title: 'Monsoon Flip',
        text: txt,
        url
      });
      return;
    }
    await navigator.clipboard.writeText(txt + ' ' + url);
    message('SCORE COPIED!');
  } catch (e) {
    if (e.name === 'AbortError') return;
    const field = document.createElement('textarea');
    field.value = txt + ' ' + url;
    field.readOnly = true;
    field.style.cssText = 'width:95%;font:16px system-ui';
    $('content').append(field);
    field.select();
  }
}

function toggleSound() {
  unlock();
  sound = !sound;
  save('sound', sound ? 'on' : 'off');
  syncSound();
  fx('tap');
}

async function fullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    message('FULLSCREEN UNAVAILABLE');
  }
}
$('sound').onclick = toggleSound;
$('fullscreen').onclick = fullscreen;
$('pause').onclick = pause;
$('play').onclick = () => begin(false);
$('daily').onclick = dailyPanel;
$('guide').onclick = () => {
  unlock();
  fx('tap');
  guide();
};
document.addEventListener('fullscreenchange', () => {
  const full = !!document.fullscreenElement;
  $('fullscreen').innerHTML = '<i>' + icon(full ? 'small' : 'full') + '</i>';
  $('fullscreen').title = full ? 'Exit fullscreen (F)' : 'Fullscreen (F)';
  $('fullscreen').setAttribute('aria-label', $('fullscreen').title);
  size();
});

function inputFlip() {
  if (!run.flip()) return;
  if (run.teach && run.pending) hintUntil = 0;
  hud();
}

// Keyboard, pointer and touch input share the same flip action.
canvas.addEventListener('pointerdown', (e) => {
  if (state === 'play' && e.isPrimary && e.button === 0) {
    e.preventDefault();
    inputFlip();
  }
});
window.addEventListener('keydown', (e) => {
  if (e.altKey || e.metaKey || e.ctrlKey) return;
  if (e.code === 'Tab' && !$('curtain').hidden) {
    const controls = [
      ...$('actions').querySelectorAll('button')
    ];
    if (e.shiftKey && document.activeElement === controls[0]) {
      e.preventDefault();
      controls.at(-1).focus();
    } else if (!e.shiftKey && document.activeElement === controls.at(-1)) {
      e.preventDefault();
      controls[0].focus();
    }
    return;
  }
  if (e.repeat) {
    if (e.code === 'Space') e.preventDefault();
    return;
  }
  if (e.code === 'KeyM') toggleSound();
  else if (e.code === 'KeyF' && document.fullscreenEnabled) fullscreen();
  else if (e.code === 'Escape' || e.code === 'KeyP') {
    if (state === 'play') pause();
    else if (state === 'pause') unpause();
    else if (state === 'help' && returnFocus === 'pause') pause();
    else if (state === 'help' && returnFocus === 'daily') dailyPanel();
    else if (state === 'help' || state === 'daily' || state === 'result') home();
  } else if (e.code === 'Space' || e.code === 'Enter') {
    if (document.activeElement.tagName === 'BUTTON' && (state !== 'play' || e.code === 'Enter')) return;
    e.preventDefault();
    if (state === 'play') inputFlip();
    else if (state === 'home') begin(false);
  }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && state === 'play') pause();
});
window.addEventListener('blur', () => {
  if (state === 'play') pause();
});

function say(s, color, d = 1) {
  hint = s;
  hintColor = color;
  hintUntil = run.t + d;
}

function pop(text, col, y = 0) {
  floating.push({
    text,
    col,
    t: 0,
    x: X,
    y: Y - run.side * (ph + road + unit * 9) + y,
    dir: run.side
  });
}

function burst(x, y, palette, n, speed = 1) {
  for (let i = 0; i < (reduced ? n * .25 : n); i++) {
    let a = Math.random() * Math.PI * 2, f = (40 + Math.random() * 90) * unit * speed;
    particles.push({
      x,
      y,
      dx: Math.cos(a) * f,
      dy: Math.sin(a) * f,
      c: palette[i % palette.length],
      life: .3 + Math.random() * .42,
      size: unit * (1 + Math.random() * 2.1)
    });
  }
}
const golds = [
  '#fff7bd',
  '#ff982b',
  '#ffe13b'
], blues = [
  '#60edff',
  '#fff',
  '#7bbdff'
], reds = [
  '#ff254c',
  '#ff6433',
  '#ffe6bd'
];

// Route engine events to sound, particles and short-lived messages.
function onEvent(k, e) {
  const roadY = Y - run.side * (road * .5 + ph * .4);
  switch(k) {
    case 'flip':
      fx('flip');
      burst(X, Y, blues, 20, .82);
      break;
    case 'gold':
      fx('gold');
      burst(X, roadY, golds, 24);
      say('GOLD CAUGHT', '#ffe451', .73);
      pop('+50', '#ffe33e');
      break;
    case 'bank':
      fx('bank');
      burst(X, roadY, blues, 33);
      pop('+' + e.points, '#9fffff');
      if (!taught) {
        save('learn', 'yes');
        taught = true;
      }
      if (run.fares === run.goal) say('TARGET MET!', '#ffed72', 1.36);
      else if (e.shield) say('SHIELD READY!', '#62ffff', 1.05);
      else if (e.perfect) say('LATE FLIP! +100', '#ffe35b', .9);
      else say('+1 FARE BANKED', '#7dffff', .88);
      break;
    case 'missGold':
      fx('miss');
      say('GOLD MISSED', '#ffd885', 1.12);
      break;
    case 'missBlue':
      fx('miss');
      say('BLUE MISSED', '#aaeaff', .84);
      break;
    case 'smash':
      burst(X, roadY, blues, 52);
      say('SHIELD SAVE! +150', '#8dffff');
      fx('smash');
      break;
    case 'crash':
      burst(X, roadY, reds, 36);
      fx('crash');
      flash = .29;
      shake = reduced ? 0 : .26;
      say('OUCH!  -1 HEART', '#ff94a9', .81);
      break;
    case 'close':
      fx('close');
      pop('+80', '#fff');
      break;
    case 'end':
      ending = 1.18;
      setState('outro');
      music.pause();
      fx(run.won ? 'win' : 'miss');
      if (run.won) {
        for (let i = 1; i < 6; i++)
          burst(i * W / 6, H * .3, golds.concat(blues), 50, 1.8);
      }
      break;
  }
}

function write(el, v) {
  if (el.textContent !== v) el.textContent = v;
}

function hud() {
  const remain = Math.ceil(run.finish - run.t);
  write($('time'), Math.floor(remain / 60) + ':' + String(remain % 60).padStart(2, '0'));
  $('distance').style.transform = 'scaleX(' + (run.t / run.finish).toFixed(4) + ')';
  write($('mode'), run.daily ? 'DAILY' : 'SCORE');
  write($('score'), fmt(run.score));
  write($('fares'), run.fares + '/' + run.n);
  write($('label'), 'FARES');
  write($('goal'), run.fares >= run.goal ? 'GOAL MET · FINISH THE RIDE' : run.goal + ' TO WIN');
  const life = run.hp + (run.hp === 1 ? ' heart' : ' hearts');
  if ($('health').getAttribute('aria-label') !== life) $('health').setAttribute('aria-label', life);
  for (let i = 0; i < 3; i++)
    $('health').children[i].classList.toggle('empty', i >= run.hp);
  write($('status'), [
    run.shield ? 'SHIELD' : '',
    run.chain > 1 ? run.chain + 'X COMBO' : ''
  ].filter(Boolean).join(' · '));
  const cue = run.nextAction();
  let line = cue.label, color = cue.color;
  if (run.ended) {
    line = run.hp ? run.won ? 'FINISH!' : 'RIDE OVER' : 'CRASH!';
    color = '#fff2bc';
  }
  const action = cue.flip ? 'flip' : 'stay';
  if ($('hint').dataset.action !== action) $('hint').dataset.action = action;
  if ($('hint').dataset.teach !== String(run.waiting)) $('hint').dataset.teach = String(run.waiting);
  if ($('hint').textContent !== line) {
    write($('hint'), line);
    $('hint').style.color = color;
  }
  const feedback = run.waiting ? run.pending ? 'GOLD AND BLUE MAKE 1 FARE' : 'GET GOLD FIRST' : run.t < hintUntil ? hint : '';
  write($('receipt'), run.ended ? '' : feedback);
  $('receipt').style.color = run.waiting ? '#fff3ad' : hintColor;
  $('input').hidden = run.waiting;
}
const PI = Math.PI, sin = Math.sin;

function rect(x, y, w, h, c) {
  ctx.fillStyle = c;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function glow(x, y, r, c) {
  const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
  grad.addColorStop(0, c);
  grad.addColorStop(1, 'transparent');
  ctx.fillStyle = grad;
  ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
}

function glint(x, y, s, col) {
  rect(x - s, y - s * .19, 2 * s, s * .38, col);
  rect(x - s * .17, y - s * 1.18, s * .34, s * 2.36, col);
  rect(x - s * .37, y - s * .44, s * .74, s * .88, col);
}

// Cache the skyline, its reflection and the vehicle at the current render resolution.
function size() {
  dpr = Math.min(window.devicePixelRatio || 1, 2.2, (lite ? 920 : 1600) / innerWidth, (lite ? 660 : 1050) / innerHeight);
  W = canvas.width = Math.round(canvas.clientWidth * dpr);
  H = canvas.height = Math.round(canvas.clientHeight * dpr);
  ctx.imageSmoothingEnabled = false;
  unit = Math.max(1, Math.min(W / 440, H / 265));
  const homeView = !run;
  Y = Math.round(H * (homeView ? .53 : .505));
  road = Math.round(Math.max(14 * dpr, Math.min(H * .052, W * .066)));
  ph = Math.round(homeView ? Math.min(H * .18, W * .305) : Math.min(H * .106, W * .136));
  pw = Math.round(ph * 1.5);
  X = Math.round(W * (homeView ? .5 : W / H < 1 ? .18 : .212));
  zoom = Math.min(H / 760, W / 980);
  bg = surface(W, Math.round(Y - road * .5));
  water = surface(W, H - (Y + Math.round(road * .5)));
  const b = bg.getContext('2d', {
    willReadFrequently: true
  }), a = water.getContext('2d', {
    willReadFrequently: true
  });
  const fill = b.createLinearGradient(0, 0, 0, bg.height);
  fill.addColorStop(0, '#39207a');
  fill.addColorStop(.7, '#ea456b');
  fill.addColorStop(1, '#ff974b');
  b.fillStyle = fill;
  b.fillRect(0, 0, W, bg.height);
  if (sky.naturalWidth) {
    // Keep the sun in view on portrait screens.
    const tall = W / H < 1.13;
    const sw = Math.min(sky.width, sky.width * W / H / (tall ? 1.19 : 1.45));
    const sx = Math.min(sky.width - sw, Math.max(0, sky.width * .767 - sw * .79));
    const bh = bg.height;
    b.imageSmoothingQuality = 'high';
    if (tall) {
      const skyh = bh * Math.max(.19, 1 - W / H * .86);
      b.drawImage(sky, sx, 0, sw, 390, 0, 0, W, Math.ceil(skyh));
      b.drawImage(sky, sx, 390, sw, sky.height - 390, 0, Math.floor(skyh), W, bh - Math.floor(skyh));
    } else b.drawImage(sky, sx, 0, sw, sky.height, 0, 0, W, bh);
  }
  a.save();
  a.translate(0, water.height);
  a.scale(1, -1);
  a.drawImage(bg, 0, 0, W, water.height);
  a.restore();
  a.globalCompositeOperation = 'color';
  a.fillStyle = '#1860ee';
  a.fillRect(0, 0, W, water.height);
  a.globalCompositeOperation = 'source-over';
  const shade = a.createLinearGradient(0, 0, 0, water.height);
  shade.addColorStop(0, '#16134444');
  shade.addColorStop(.3, '#18207b77');
  shade.addColorStop(.68, '#1c105caa');
  shade.addColorStop(1, '#0e0e36c9');
  a.fillStyle = shade;
  a.fillRect(0, 0, W, water.height);
  if (lite) {
    waterView(0);
    cachedReflection = surface(W, water.height);
    cachedReflection.getContext('2d', {
      willReadFrequently: true
    }).drawImage(canvas, 0, H - water.height, W, water.height, 0, 0, W, water.height);
  }
  if (auto.naturalWidth) {
    vehicle = surface(Math.round(pw * 1.08), Math.round(ph * 1.08));
    const c = vehicle.getContext('2d', {
      willReadFrequently: true
    });
    c.imageSmoothingQuality = 'high';
    c.drawImage(auto, 0, 0, vehicle.width, vehicle.height);
  }
}
auto.onload = size;
sky.onload = size;
auto.src = 'assets/auto.webp';
sky.src = 'assets/sky.webp';
window.addEventListener('resize', size);

// Offset horizontal strips of the reflected city to animate the water.
function waterView(t) {
  const top = H - water.height;
  const step = Math.max(2, Math.floor(unit * 1.45));
  ctx.drawImage(water, 0, top);
  for (let y = 0; y < water.height; y += step * 2) {
    const dx = Math.round((sin(y * .12 / unit + t * 2.6) * 1.7 + sin(y * .3 / unit - t * 2) * 1.8 + sin(.76 * y / unit + t * 1.5)) * unit * (.6 + .85 * y / water.height));
    const h = Math.min(step, water.height - y);
    ctx.drawImage(water, Math.max(0, -dx), y, W - Math.abs(dx), h, Math.max(0, dx), top + y, W - Math.abs(dx), h);
  }
  for (let i = 0; i < 130; i++) {
    const [u, v, z, a] = rain[i];
    const y = top + v * water.height, x = (u * W + t * unit * (2 + z * 4)) % (W + 60 * unit) - 25 * unit;
    const active = sin(t * 1.9 + a * 100);
    if (active < -.17) continue;
    ctx.globalAlpha = (.06 + .24 * z) * (.6 + .4 * active);
    rect(x, y, (2 + a * 15) * unit, unit, z > .4 ? '#7feaff' : '#ce9cff');
    if (i % 7 === 0) rect(x + 15 * unit, y - unit * 2, 7 * unit, unit, '#c1baff');
  }
  ctx.globalAlpha = 1;
}

function wire(x, d, t) {
  ctx.save();
  ctx.translate(x, 0);
  ctx.scale(d, 1);
  const len = Math.min(W * (d < 0 ? .133 : .197), H * .36), base = H * .167;
  for (let n = 0; n < 2; n++) {
    for (let j = 0; j < len; j += unit) {
      let v = j / len, y = base + H * (v * (.15 + n * .028) + .041 * sin(v * PI)) - (n ? H * .025 : 0);
      rect(j, y, unit * 1.3, unit * 1.1, '#251336');
      if (n || Math.floor(j / unit) % 9 !== 1 || v > .92) continue;
      const col = [
        '#fc4754',
        '#faca46',
        '#30c6c5',
        '#de3273'
      ][Math.floor(j / unit / 9) % 4];
      for (let k = 0; k < 7; k++)
        rect(j + (k * .5 + sin(t * 3 + j) * k * .21) * unit, y + (1 + k) * unit, (7 - k) * unit, unit * 1.1, col);
    }
  }
  rect(len - unit, base + .144 * H, unit * 2.5, Y - base - .144 * H, '#231435');
  rect(len - 5 * unit, base + .151 * H, unit * 10, unit * 1.8, '#231435');
  ctx.restore();
}

function lamp(x, y, k) {
  const s = k * unit, post = '#16142f';
  rect(x, y - 58 * s, s * 2.7, 59 * s, post);
  rect(x + s * .3, y - 56 * s, s * .65, 56 * s, '#664370');
  rect(x - 1 * s, y - 12 * s, s * 4.5, 12 * s, post);
  for (let i = 0; i < 7; i++)
    rect(x + i * s, y - (57 + i) * s, 3 * s, 2 * s, post);
  rect(x + s * 6, y - s * 63, s * 12, s * 2, post);
  rect(x + s * 13, y - s * 64, s * 9, s * 3, post);
  rect(x + s * 14, y - s * 61, s * 7, s * 1.5, '#ffecac');
  glow(x + s * 17, y - s * 60, s * 13, '#ffb6489c');
}

function city(t) {
  ctx.drawImage(bg, 0, 0);
  if (lite) ctx.drawImage(cachedReflection, 0, H - water.height);
  else waterView(t);
  if (run) {
    const level = Math.min(clamp((run.t / run.finish - .28) * 4), clamp((.99 - run.t / run.finish) * 6));
    if (level > 0) {
      ctx.fillStyle = 'rgba(28,11,92,' + .53 * level + ')';
      ctx.fillRect(0, 0, W, bg.height);
      ctx.fillStyle = 'rgba(33,9,95,' + .23 * level + ')';
      ctx.fillRect(0, Y + road * .5, W, H - Y);
      for (let j = 0; j < 55; j++) {
        let [x, y, size, z] = rain[j];
        ctx.globalAlpha = level * (.55 + .45 * sin(t * 3 + z * 37));
        if (j % 10 === 0) glint(x * W, bg.height * (.3 + y * .35), unit * (.8 + size * 1.4), '#ffedba');
        else rect(x * W, bg.height * (.81 + y * .15), unit * 1.2, unit * 1.5, '#ffd379');
      }
      ctx.globalAlpha = 1;
      if (!reduced && level > .6) {
        const tick = run.t % 6.75;
        if (tick < .46) {
          let x = W * (.17 + .16 * (Math.floor(run.t / 6.75) % 5)), y = 0;
          ctx.globalAlpha = (1 - tick / .46) * .75;
          ctx.beginPath();
          ctx.moveTo(x, 0);
          for (let i = 0; i < 26; i++) {
            x += unit * (rain[i][2] - .53) * 13;
            y += bg.height * .028;
            ctx.lineTo(x, y);
          }
          ctx.strokeStyle = '#e9cbff';
          ctx.lineWidth = unit * .94;
          ctx.stroke();
          glow(x, y - H * .19, H * .35, '#a694ff8f');
          ctx.globalAlpha = 1;
        }
      }
    }
  }
  if (!run && W > H * 1.25) {
    wire(0, 1, lite ? 0 : t);
    wire(W, -1, lite ? 0 : t + .45);
  }
  for (let i = 0; i < 7; i++) {
    let x = (W * .71 + W * .025 * i + t * unit * 2.4) % (W + 50 * unit) - 20 * unit;
    let y = H * (.282 + .018 * sin(i * .78) + rain[i][3] * .034) + sin(i + t) * unit * 2;
    for (let a = -2; a <= 2; a++)
      rect(x + a * unit, y - Math.abs(a) * unit * (.38 + sin(t * 3 + i) * .55), unit * 1.28, unit * .85, '#522047');
  }
  const edge = bg.height;
  if (run) {
    const shift = scroll * .22;
    for (let i = 0; i < 3; i++) {
      const gap = W * .58, x = i * gap - shift % gap;
      if (x > -unit * 24 && x < W) lamp(x, edge, .87);
    }
  } else {
    lamp(W * .055, edge, 1.05);
    ctx.save();
    ctx.translate(W, 0);
    ctx.scale(-1, 1);
    lamp(W * .055, edge, 1.05);
    ctx.restore();
  }
  if (!reduced) {
    ctx.lineWidth = Math.max(1, unit * .52);
    for (let j = 0; j < 3; j++) {
      ctx.beginPath();
      ctx.strokeStyle = [
        '#fffaf138',
        '#dbf6ff55',
        '#d0c4ff29'
      ][j];
      for (let i = j; i < (lite ? 60 : rain.length); i += 3) {
        let [u, v, z, a] = rain[i];
        const l = unit * (2 + a * 6), speed = (.36 + z * .6) * H;
        let x = ((u * W - t * speed * .31) % (W + 4 * l) + W + 4 * l) % (W + 4 * l) - 2 * l;
        let y = (v * H + t * speed) % (H + l) - l;
        ctx.moveTo(x, y);
        ctx.lineTo(x - l * .31, y + l);
      }
      ctx.stroke();
    }
  }
}

function drawRoad(t) {
  const y = bg.height, r = road, s = unit, sh = scroll;
  rect(0, y - s * 10, W, s * 1.45, '#30213e');
  rect(0, y - s * 10, W, s * .52, '#e98b83');
  rect(0, y - s * 6, W, s * 1.2, '#2e2143');
  for (let x = -(sh * .7) % (31 * s); x < W; x += 31 * s) {
    rect(x, y - s * 10, 2 * s, s * 11, '#241b3b');
    rect(x, y - s * 10, s, s * 2, '#ffc687');
  }
  rect(0, y - s * 2, W, s * 3, '#191535');
  rect(0, y, W, r + 1, '#100f2d');
  rect(0, y, W, r * .56, '#403763');
  rect(0, y, W, s, '#ffb590');
  rect(0, y + r * .56, W, s, '#7f6cc6');
  rect(0, y + r - s, W, s, '#55cefe');
  rect(0, y + r, W, s * 1.4, '#255ca4');
  for (let x = -sh % (26 * s); x < W; x += 26 * s) {
    rect(x, y + r * .29, 13 * s, Math.max(1, r * .095), '#ffcd65');
    rect(x, y + r * .74, s * 8, Math.max(1, r * .075), '#4e5483');
    rect(x + 18 * s, y + r * .74, s * 2, Math.max(1, r * .075), '#1b96c4');
  }
  for (let i = 0; i < 48; i++) {
    const [u, v, z, a] = rain[i], p = (t * 1.5 + z * 7) % 1;
    const x = (u * W - sh % (W + 60 * s) + W + 60 * s) % (W + 60 * s) - 20 * s;
    rect(x, y + r * .52 * v, a * s * 7, s * .68, '#c4a4dd74');
    if (p < .36) {
      rect(x + 5 * s * p, y - s * 3 - p * s * 5, s, s, '#e1f4ffa1');
      rect(x - 5 * s * p, y - s * 2 - p * s * 6, s, s, '#d6eafcaa');
    }
  }
}

function car(t) {
  if (!vehicle) return;
  const home = !run;
  const side = home ? 1 : run.side, tFlip = home ? 1 : clamp((run.t - run.lastFlip) / .16);
  const moving = side * (tFlip < 1 ? -Math.cos(PI * tFlip) : 1);
  const height = ph, width = pw, pos = X + (run?.won ? (1.18 - ending) ** 2 * W : 0);
  const y = Y - moving * (road * .5 + height * .49 + (reduced ? 0 : sin(t * 21) * unit * .6));
  if (home || tFlip === 1) {
    ctx.save();
    ctx.translate(pos, Y + side * road * .5);
    ctx.scale(1, side);
    const len = height * (home ? .78 : .96);
    for (let i = 0; i < 32; i += lite ? 4 : 1) {
      let offset = (sin(t * 3 + i * 2) + sin(t * 4 - i * .6)) * unit * (1 + i * .065);
      ctx.globalAlpha = (home ? .48 : .185) * (1 - i / 34);
      ctx.drawImage(vehicle, 0, vehicle.height * ((lite ? 28 : 31) - i) / 32, vehicle.width, vehicle.height / (lite ? 8 : 32), -width / 2 + offset, len * i / 32, width, len / (lite ? 8 : 32) + .8);
    }
    ctx.restore();
  }
  if (run && run.t < run.immune && !reduced && Math.floor(timer * 10) % 2 === 0) ctx.globalAlpha = .52;
  ctx.save();
  ctx.translate(pos, y);
  ctx.scale(1, moving);
  let x = -width * .5, b = height * .49;
  if (run?.shield) {
    for (let i = 1; i < 24; i++) {
      let p = i / 24;
      ctx.globalAlpha = 1 - p;
      const streak = width * (-.28 - p * 1.13);
      for (let j = 0; j < 3; j++) {
        let q = sin(t * 14 + i * .61 + j * 4);
        rect(streak, height * ((j - 1) * .23 + q * .04), width * .07, unit * (j === 1 ? 2 : 1), j === 1 ? '#fff' : '#62fcff');
      }
    }
    ctx.globalAlpha = 1;
    glow(0, 0, width * .9, '#21ffff88');
    ctx.strokeStyle = '#5ef9ff';
    ctx.lineWidth = unit * 1.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, width * .59, height * .69, 0, 0, PI * 2);
    ctx.stroke();
  }
  rect(x + width * .12, b - unit, width * .77, unit * 1.6, '#15102c');
  let light = ctx.createLinearGradient(width * .44, 0, width * 1.4, 0);
  light.addColorStop(0, '#fffbc677');
  light.addColorStop(1, '#fff5b700');
  ctx.fillStyle = light;
  ctx.beginPath();
  ctx.moveTo(width * .412, height * .058);
  ctx.lineTo(width * 1.4, -height * .017);
  ctx.lineTo(width * 1.4, height * .48);
  ctx.lineTo(width * .412, height * .18);
  ctx.fill();
  for (let i = 0; i < 19; i++) {
    let [u, v, z, a] = rain[i], p = (t * (1.4 + z * 1.5) + u) % 1;
    ctx.globalAlpha = 1 - p;
    rect(x + width * (.23 - p * .7), b - height * (.015 + .09 * v + .22 * a * sin(p * PI)), (2 + v * 6) * unit, unit * (.6 + z), i % 3 ? '#ffeefa' : '#77dbff');
  }
  ctx.globalAlpha = run && run.t < run.immune && !reduced && Math.floor(timer * 10) % 2 === 0 ? .52 : 1;
  ctx.drawImage(vehicle, x, -height * .5, width, height);
  glow(width * .437, height * .119, height * .2, '#ffe691ad');
  glow(-width * .43, height * .16, height * .12, '#ff33658c');
  ctx.restore();
  ctx.globalAlpha = 1;
}

function drawTitle(t) {
  const r = $('title').getBoundingClientRect();
  for (const [i, [x, y]] of [
    [
      .006,
      .17
    ],
    [
      .96,
      .5
    ],
    [
      .171,
      .857
    ],
    [
      .8,
      .006
    ],
    [
      .91,
      .82
    ]
  ].entries()) {
    let s = .9 + sin(t * 3 + i * 1.8) * .35;
    glint((r.left + r.width * x) * dpr, (r.top + r.height * y) * dpr, unit * 3.65 * s, '#fffdda');
  }
}

// Project event times onto the road. A dotted path joins each gold coin to its reflection.
function objects(t) {
  const progress = run.t / run.finish, secs = (run.daily ? 2.58 : 3.12) - progress * .58 - (W / H < .88 ? .44 : 0);
  const speed = (W - X) / secs;
  const position = (e) => X + pw * (e.kind === 'gate' ? .285 : .145) + (e.time - run.t) * speed;
  const next = run.nextAction().event;
  const amp = ph * .55 + road * .5;
  const s = Math.min(ph * .71, W * .094);
  for (let p of run.pairs) {
    const start = position(p.gold), end = position(p.blue);
    if (p.blue.done || p.gold.hit === false || start > W) continue;
    const ax = Math.max(X, start), ay = Y - p.gold.side * amp, by = Y - p.blue.side * amp;
    if (end < ax + s * .6) continue;
    ctx.save();
    ctx.lineWidth = unit * 1.3;
    ctx.setLineDash([
      unit * 2,
      unit * 3.5
    ]);
    ctx.lineDashOffset = -t * unit * 8;
    ctx.strokeStyle = p.gold.hit ? '#c5ffffc4' : '#fff4c895';
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.bezierCurveTo(mix(ax, end, .43), ay, mix(ax, end, .57), by, end, by);
    ctx.stroke();
    ctx.restore();
  }
  for (let e of run.events) {
    const x = position(e), side = e.side, hazard = e.kind === 'gate';
    if (x > W + pw || x < -pw || e.done && (e.hit || e.kind === 'blue' && !run.pairs[e.i].gold.hit)) continue;
    if (e.kind === 'blue' && run.pairs[e.i].gold.hit === false) continue;
    if (hazard) {
      const h = s * 1.32, y = Y - side * (road * .5 + h * .5);
      glow(x, y, h, '#ff22435b');
      if (next === e && side === run.side) {
        ctx.save();
        ctx.translate(x, y - side * h * .81);
        rect(-unit * 1.6, -unit * 4, unit * 3.2, unit * 6, '#280c29');
        rect(-unit * 1.6, unit * 3, unit * 3.2, unit * 2, '#280c29');
        rect(-unit, -unit * 4.4, unit * 2, unit * 5.5, '#ffedbb');
        rect(-unit, unit * 2.5, unit * 2, unit * 1.65, '#ffedbb');
        ctx.restore();
      }
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1, side);
      ctx.drawImage(gates[Math.floor(t * 5) % 2], -h * .5, -h * .5, h, h);
      ctx.restore();
    } else {
      let blue = e.kind === 'blue', y = Y - side * (amp + unit * 1.65 * sin(t * 5 + e.time));
      ctx.globalAlpha = e.done ? .18 : blue && !run.pairs[e.i].gold.hit ? .84 : 1;
      if (next === e) {
        ctx.save();
        ctx.translate(x, y - side * (s * .71 + unit * 1.6 * sin(t * 5)));
        ctx.scale(1, side);
        for (let j = 0; j < 4; j++) {
          rect((j - 5) * unit, j * unit, (10 - 2 * j) * unit, unit * 2.3, '#27163f');
        }
        for (let j = 0; j < 4; j++) {
          rect((j - 4) * unit, j * unit, (8 - 2 * j) * unit, unit * 1.2, blue ? '#7cffff' : '#ffdf4c');
        }
        ctx.restore();
      }
      glow(x, y, s * 1.22, blue ? '#42e8ffad' : '#ffda32dc');
      ctx.drawImage(coins[+blue], x - s * .5, y - s * .5, s, s);
      glint(x + s * .3, y - s * .32, s * (.05 + .07 * (sin(t * 6) + 1)), '#fff');
      ctx.globalAlpha = 1;
    }
  }
  const end = X + (run.finish - run.t) * speed;
  if (end < W + unit * 25) {
    const a = unit * 3;
    for (let i = -10; i < 10; i++)
      for (let j = 0; j < 3; j++)
        rect(end + j * a, Y + i * a, a, a, (i + j) % 2 ? '#221832' : '#fff6d7');
  }
}

function details(dt) {
  for (let p of particles) {
    p.x += p.dx * dt;
    p.y += p.dy * dt;
    p.dy += unit * 180 * dt;
    p.life -= dt;
    ctx.globalAlpha = clamp(p.life * 3);
    rect(p.x, p.y, p.size, p.size, p.c);
  }
  particles = particles.filter((p) => p.life > 0);
  for (let p of floating) {
    p.t += dt;
    ctx.globalAlpha = clamp((.85 - p.t) * 4);
    ctx.font = Math.round(Math.max(15 * dpr, unit * 7.4)) + 'px Meter,monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = p.col;
    ctx.strokeStyle = '#140e39';
    ctx.lineWidth = unit * 1.8;
    const y = p.y - p.dir * p.t * unit * 16;
    ctx.strokeText(p.text, p.x, y);
    ctx.fillText(p.text, p.x, y);
  }
  floating = floating.filter((p) => p.t < .85);
  ctx.globalAlpha = 1;
  if (flash > 0 && !reduced) {
    rect(0, 0, W, H, 'rgba(245,25,79,' + flash + ')');
  }
  flash = Math.max(0, flash - dt);
  shake = Math.max(0, shake - dt);
}
let slowFrames = 0, lite = false, cachedReflection = null;

// Switch to a lighter drawing loop if the browser struggles to deliver frames.
function requestNextFrame() {
  if (lite && !document.hidden && (state === 'play' || state === 'outro' || state === 'home')) {
    setTimeout(() => frame(performance.now()), 33);
  } else requestAnimationFrame(frame);
}

function frame(now) {
  const dt = clamp((now - last) / 1000, 0, .125);
  last = now;
  if (state === 'home' || state === 'play' || state === 'outro') {
    if (!lite) {
      slowFrames = Math.max(0, slowFrames + (dt > .065 ? 1 : -.33));
      if (slowFrames >= 6) {
        lite = true;
        size();
      }
    }
    timer += dt;
    const t = reduced ? 0 : timer;
    if (state === 'play') {
      if (!vehicle || !sky.naturalWidth) {
        write($('hint'), auto.complete && !vehicle || sky.complete && !sky.naturalWidth ? 'RELOAD TO TRY AGAIN' : 'LOADING RIDE');
      } else if (!run.waiting) {
        for (let time = dt; time > 0 && !run.ended && !run.waiting; time -= 1 / 60)
          run.advance(Math.min(time, 1 / 60));
        hud();
      }
    }
    if (state === 'outro') {
      ending -= dt;
      if (ending <= 0) {
        finish();
        requestNextFrame();
        return;
      }
    }
    scroll += (run?.waiting ? 0 : dt) * (reduced ? 0 : run ? (W - X) / (3.12 - .6 * run.t / run.finish) : unit * 54);
    ctx.save();
    if (shake > 0) ctx.translate((Math.random() - .5) * shake * 22 * unit, (Math.random() - .5) * shake * 16 * unit);
    city(t);
    drawRoad(t);
    if (run) objects(t);
    else drawTitle(t);
    car(t);
    details(dt);
    if (fade > 0) {
      rect(0, 0, W, H, 'rgba(255,231,171,' + fade * .29 + ')');
      fade = Math.max(0, fade - dt * 4);
    }
    ctx.restore();
  }
  requestNextFrame();
}
home();
requestNextFrame();
