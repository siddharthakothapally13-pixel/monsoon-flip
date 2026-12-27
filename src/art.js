'use strict';
const $ = (s) => document.getElementById(s);

// Pixel masks for interface icons. Each character maps to a color in icon().
const icons = {
  cup: [
    '..YYYYYYYYY..',
    '..YWWWWWWAY..',
    'YYYYYYYYYAYYY',
    'Y.YYWYYYYAY.Y',
    'Y.YYWYYYYAY.Y',
    '.YYYWYYYYAYY.',
    '...YYYYYAA...',
    '....YYYYA....',
    '.....AAA.....',
    '.....YAY.....',
    '....YYAAY....',
    '...YYYYAAA...'
  ],
  full: [
    '#####....#####',
    '#####....#####',
    '##..........##',
    '##..........##',
    '##..........##',
    '..............',
    '..............',
    '..............',
    '..............',
    '##..........##',
    '##..........##',
    '##..........##',
    '#####....#####',
    '#####....#####'
  ],
  small: [
    '...##....##...',
    '...##....##...',
    '...##....##...',
    '#####....#####',
    '#####....#####',
    '..............',
    '..............',
    '..............',
    '..............',
    '#####....#####',
    '#####....#####',
    '...##....##...',
    '...##....##...',
    '...##....##...'
  ],
  sound: [
    '......#....#...',
    '.....##.....#..',
    '....###..#..##.',
    '...####...#..#.',
    '#######...##.##',
    '#######....#.##',
    '#######....#.##',
    '#######....#.##',
    '#######...##.##',
    '...####...#..#.',
    '....###..#..##.',
    '.....##.....#..',
    '......#....#...'
  ],
  muted: [
    '......#........',
    '.....##........',
    '....###.#....#.',
    '...####.##..##.',
    '#######..####..',
    '#######...##...',
    '#######..####..',
    '#######.##..##.',
    '...####.#....#.',
    '....###........',
    '.....##........',
    '......#........'
  ],
  book: [
    '.####...####.',
    '######.######',
    '#############',
    '######.######',
    '######.######',
    '######.######',
    '######.######',
    '######.######',
    '######.######',
    '######.######',
    '.....###.....'
  ],
  calendar: [
    '...##...##...',
    '...##...##...',
    '.###########.',
    '#############',
    '#############',
    '##.........##',
    '##.##.##...##',
    '##.##.##...##',
    '##.........##',
    '##.##.##...##',
    '##.##.##...##',
    '##.........##',
    '.###########.'
  ],
  play: [
    '##........',
    '####......',
    '######....',
    '########..',
    '##########',
    '##########',
    '########..',
    '######....',
    '####......',
    '##........'
  ],
  pause: [
    '####...####',
    '####...####',
    '####...####',
    '####...####',
    '####...####',
    '####...####',
    '####...####',
    '####...####',
    '####...####',
    '####...####',
    '####...####',
    '####...####'
  ],
  heart: [
    '..DDD...DDD..',
    '.DRRRD.DRRRD.',
    'DRWWRRDRRRRRD',
    'DRWRRRRRRRRRD',
    'DRRRRRRRRRRPD',
    'DRRRRRRRRRRPD',
    '.DRRRRRRRRPD.',
    '..DRRRRRRPD..',
    '...DRRRRPD...',
    '....DRRPD....',
    '.....DPD.....',
    '......D......'
  ],
  flag: [
    'DDDDDDDDDDDD',
    'DWDDWWDDWWDD',
    'DWDDWWDDWWDD',
    'DDWWDDWWDDWD',
    'DDWWDDWWDDWD',
    'DWDDWWDDWWDD',
    'DWDDWWDDWWDD',
    'DDDDDDDDDDDD',
    'DW..........',
    'DW..........',
    'DW..........',
    'DW..........'
  ],
  pair: [
    '..DDDDD........',
    '.DYYYYAD.DDDDD.',
    'DYWWYYYADCCCCBD',
    'DYWYYYCWCCCCCBB',
    'DYYYYYCWCCCCCCB',
    'DYYYYYCCCCCCCCB',
    'DYYYYYBCCCCCCBB',
    '.DAYYABCCCCCCB.',
    '..DDDDDDBBBBD..'
  ],
  home: [
    '.....##.....',
    '....####....',
    '...######...',
    '..########..',
    '.##########.',
    '############',
    '..########..',
    '..###..###..',
    '..###..###..',
    '..###..###..'
  ],
  share: [
    '.........##.',
    '........####',
    '......######',
    '....###..##.',
    '.####.......',
    '####........',
    '####........',
    '.####.......',
    '....###..##.',
    '......######',
    '........####',
    '.........##.'
  ]
};

function icon(n) {
  const a = icons[n], p = {
    '#': 'currentColor',
    W: '#fff9f4',
    Y: '#ffda33',
    A: '#ef8134',
    R: '#ff4068',
    P: '#be194a',
    D: '#1d1134',
    C: '#41f9ff',
    B: '#1675e9'
  };
  let s = '<svg aria-hidden="true" shape-rendering="crispEdges" viewBox="0 0 ' + a[0].length + ' ' + a.length + '">';
  a.forEach((line, y) => {
    for (let x = 0; x < line.length; x++)
      if (p[line[x]]) s += '<path fill="' + p[line[x]] + '" d="M' + x + ' ' + y + 'h1v1h-1z"/>';
  });
  return s + '</svg>';
}
document.querySelectorAll('[data-icon]').forEach((el) => el.innerHTML = icon(el.dataset.icon));

function surface(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

// Hand-lettered title with a stepped shadow and a two-tone face.
function logo() {
  const ctx = $('title').getContext('2d');
  const forms = {
    M: [
      '111000111',
      '111101111',
      '111111111',
      '111111111',
      '111111111',
      '110111011',
      '110010011',
      '110000011',
      '110000011',
      '110000011'
    ],
    O: [
      '01111110',
      '11111111',
      '11111111',
      '11000011',
      '11000011',
      '11000011',
      '11000011',
      '11111111',
      '11111111',
      '01111110'
    ],
    N: [
      '11100011',
      '11110011',
      '11111011',
      '11111011',
      '11111111',
      '11011111',
      '11011111',
      '11001111',
      '11000111',
      '11000111'
    ],
    S: [
      '01111111',
      '11111111',
      '11111111',
      '11000000',
      '11111110',
      '01111111',
      '00000011',
      '11111111',
      '11111111',
      '11111110'
    ],
    F: [
      '11111111',
      '11111111',
      '11111111',
      '11100000',
      '11111110',
      '11111110',
      '11111110',
      '11100000',
      '11100000',
      '11100000'
    ],
    L: [
      '1110000',
      '1110000',
      '1110000',
      '1110000',
      '1110000',
      '1110000',
      '1110000',
      '1111111',
      '1111111',
      '1111111'
    ],
    I: [
      '1111',
      '1111',
      '1111',
      '1111',
      '1111',
      '1111',
      '1111',
      '1111',
      '1111',
      '1111'
    ],
    P: [
      '11111110',
      '11111111',
      '11111111',
      '11100111',
      '11100111',
      '11111111',
      '11111111',
      '11111110',
      '11100000',
      '11100000'
    ]
  };

  function type(str, unit, h, top, offset, colors, shadow) {
    const gap = unit === 4 ? 5 : 4;
    const width = str.split('').reduce((w, k) => w + forms[k][0].length * unit + gap, -gap);
    const mask = surface(274, 102), g = mask.getContext('2d');
    let x = Math.round((274 - width) / 2) + offset;
    for (let k of str) {
      const letter = forms[k];
      for (let y = 0; y < h; y++) {
        const row = letter[Math.floor(10 * y / h)];
        for (let j = 0; j < row.length; j++)
          if (row[j] == '1') g.fillRect(x + j * unit - Math.floor(y / 5), top + y, unit, 1);
      }
      x += letter[0].length * unit + gap;
    }

    function coat(color) {
      g.globalCompositeOperation = 'source-in';
      g.fillStyle = color;
      g.fillRect(0, 0, 274, 102);
    }
    coat('#190f39');
    for (let dy = -3; dy <= 9; dy++)
      for (let dx = -4; dx <= 4; dx++)
        if (Math.abs(dx) + Math.max(0, -dy, dy - 6) < 7) ctx.drawImage(mask, dx, dy);
    coat('#452053');
    ctx.drawImage(mask, 0, 6);
    coat(shadow);
    ctx.drawImage(mask, 0, 4);
    const grad = g.createLinearGradient(0, top, 0, top + h);
    colors.forEach(([n, c]) => grad.addColorStop(n, c));
    coat(grad);
    ctx.drawImage(mask, 0, 0);
  }

  function wing(s) {
    ctx.save();
    ctx.translate(137, 57);
    ctx.scale(s, 1);
    for (let i = 0; i < 3; i++) {
      let l = 48 - i * 9;
      for (let j = -3; j < 11; j++) {
        let x = 67 - Math.floor((i * 11 + j) / 5) * s, y = i * 11 + j;
        ctx.fillStyle = '#190f39';
        ctx.fillRect(x - 4, y, l + 7 - Math.floor(j / 2), 1);
        if (j >= 0 && j <= 6) {
          ctx.fillStyle = j < 2 ? '#fff39b' : j < 5 ? '#ffd138' : '#f77531';
          ctx.fillRect(x, y, l - Math.floor(j / 2), 1);
        }
      }
    }
    ctx.restore();
  }
  wing(-1);
  wing(1);
  type('MONSOON', 4, 35, 6, 2, [
    [
      0,
      '#fff'
    ],
    [
      .43,
      '#fffef3'
    ],
    [
      .44,
      '#ffeeb7'
    ],
    [
      .9,
      '#ffdc95'
    ],
    [
      1,
      '#ffbe69'
    ]
  ], '#d75d57');
  type('FLIP', 5, 42, 48, 2, [
    [
      0,
      '#fff68a'
    ],
    [
      .08,
      '#fff68a'
    ],
    [
      .09,
      '#ffe636'
    ],
    [
      .44,
      '#ffda22'
    ],
    [
      .45,
      '#ffb518'
    ],
    [
      .92,
      '#ff8120'
    ],
    [
      1,
      '#ff642b'
    ]
  ], '#d03b38');
}
logo();

function coinSprite(blue) {
  const c = surface(26, 26), g = c.getContext('2d');
  const p = blue ? [
    '#101332',
    '#187ad9',
    '#20dedf',
    '#acfeff',
    '#fff',
    '#147ab5'
  ] : [
    '#301237',
    '#df6918',
    '#ffc110',
    '#fff276',
    '#fff',
    '#a94912'
  ];

  function disk(x, y, r, col) {
    g.fillStyle = p[col];
    for (let i = -r; i <= r; i++) {
      const w = Math.floor(Math.sqrt((r + .24) ** 2 - i * i));
      g.fillRect(x - w, y + i, w * 2 + 1, 1);
    }
  }
  disk(12, 13, 12, 0);
  disk(12, 13, 10, 1);
  disk(12, 11, 10, 0);
  disk(12, 11, 9, 3);
  disk(12, 11, 7, 1);
  disk(12, 12, 7, 2);
  g.fillStyle = p[4];
  g.fillRect(6, 4, 4, 2);
  g.fillRect(5, 5, 2, 4);
  // Rupee stamp on each coin.
  const rows = [
    '11111111',
    '00110000',
    '11111111',
    '00001100',
    '00011000',
    '11110000',
    '01100000',
    '00110000',
    '00011000',
    '00001100'
  ];
  g.fillStyle = p[5];
  rows.forEach((r, y) => [
      ...r
    ].forEach((v, x) => {
      if (v === '1') g.fillRect(9 + x, 7 + y, 1, 1);
    }));
  return c;
}

function gateSprite(on) {
  const c = surface(38, 38), g = c.getContext('2d');

  function b(x, y, w, h, col) {
    g.fillStyle = col;
    g.fillRect(x, y, w, h);
  }
  const k = '#1e0c30', r = '#f33742', w = '#fff5d4';
  for (let x of [
    5,
    27
  ]) {
    b(x, 12, 6, 25, k);
    b(x + 2, 13, 2, 22, '#a98cb0');
    b(x - 3, 34, 12, 4, k);
    b(x - 1, 7, 8, 7, k);
    b(x + 1, 5, 4, 4, k);
    b(x + 1, 7, 4, 4, on ? '#ff1741' : '#ae1e4b');
    b(x + 1, 7, 2, 2, on ? '#fff5b4' : r);
  }
  for (let y of [
    13,
    24
  ]) {
    b(0, y, 38, 10, k);
    b(2, y + 2, 34, 6, r);
    for (let j = 0; j < 6; j++)
      for (let i = 0; i < 34; i++)
        if ((i + j) % 11 < 5) b(i + 2, j + y + 2, 1, 1, w);
  }
  b(12, 1, 14, 22, k);
  b(8, 5, 22, 14, k);
  b(10, 3, 18, 18, k);
  b(13, 3, 12, 18, '#ff2249');
  b(10, 7, 18, 10, '#ff2249');
  b(12, 5, 14, 14, '#ff2249');
  for (let t = 0; t < 9; t++) {
    b(14 + t, 7 + t, 3, 3, w);
    b(22 - t, 7 + t, 3, 3, w);
  }
  return c;
}
const coins = [
  coinSprite(false),
  coinSprite(true)
], gates = [
  gateSprite(false),
  gateSprite(true)
];
