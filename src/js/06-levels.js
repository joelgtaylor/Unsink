/* ───────── levels ─────────
   Boxes are [x0,x1,y0,y1,z0,z1,type]; y counts up from the sand. Types: 0 stone, 2 plate, 3 stone you can't squeeze past. */
const vault = (d = 34, inner = 0) => {
    const z0 = 47,
      z1 = z0 + d,
      b = [
        [31, 65, 0, 24, z1 - 4, z1, 0],
        [31, 35, 0, 24, z0, z1 - 4, 0],
        [61, 65, 0, 24, z0, z1 - 4, 0],
        [31, 65, 24, 28, z0, z1, 0],
      ];
    for (const z of inner ? [z0, inner] : [z0])
      b.push([35, 39, 0, 24, z, z + 4, 0], [57, 61, 0, 24, z, z + 4, 0], [39, 57, 14, 24, z, z + 4, 0]);
    return b;
  },
  flipZ = (b) => b.map(([a, c, d, e, z0, z1, t]) => [a, c, d, e, 128 - z1, 128 - z0, t]);
const shaft = (x, z, r, h, ty = 0, w = 3) => [
  [x - r - w, x - r, 0, h, z - r - w, z + r + w, ty],
  [x + r, x + r + w, 0, h, z - r - w, z + r + w, ty],
  [x - r, x + r, 0, h, z - r - w, z - r, ty],
  [x - r, x + r, 0, h, z + r, z + r + w, ty],
];
const plate = (x, z) => [x - 5.5, x + 5.5, 0, 1.1, z - 5.5, z + 5.5, 2];
/* a closed corner room: the way in is out of line with the bell */
const belfry = [
    [13, 34, 0, 24, 30, 33, 0],
    [31, 34, 0, 24, 1, 30, 0],
    [1, 34, 24, 27, 1, 33, 0],
  ],
  BELL = { k: 3, p: [24, 11], y: 13 };
const ROOM = (d) => [
  [35, 0, 48],
  [61, 24, 47 + d - 3],
];
const LEVELS = [
  {
    n: 'The slab',
    t: 'The pearl is in the vault. The door was open a moment ago.',
    h: 'Get close to the slab, then reverse time and swim in while it is up.',
    b: vault(),
    room: ROOM(34),
    pearl: [48, 10, 70],
    me: [48, 26, 7],
    yaw: 0,
    g: [{ k: 'slab', z: 49, at: 0.1 }],
  },
  {
    n: 'The well',
    t: 'The pearl just fell down a well too narrow for you.',
    h: 'Wait above the well and reverse time. Grab the pearl as it rises.',
    b: shaft(48, 62, 5.2, 36, 3),
    me: [8, 8, 7],
    yaw: 0.62,
    pitch: 0.25,
    o: [{ k: 2, p: [48, 62], y: 50, vy: -0.5, at: 0.1 }],
  },
  {
    n: 'Dead weight',
    t: 'The plate opens the gate, for as long as something heavy sits on it.',
    h: 'Carry the ball to the plate and let go above it.',
    b: [...vault(), plate(16, 34)],
    room: ROOM(34),
    pearl: [48, 10, 70],
    me: [48, 20, 9],
    yaw: 0.5,
    g: [{ k: 'plate', z: 49 }],
    o: [{ k: 0, p: [80, 26], y: 3.3 }],
  },
  {
    n: 'Out of time',
    t: 'Something heavy will fall in soon. The slab won’t wait for it.',
    h: 'Hold the cube while you reverse. Time can’t take it from your hands.',
    b: [...vault(46, 69), plate(48, 60)],
    room: ROOM(46),
    pearl: [48, 10, 81],
    me: [48, 26, 7],
    yaw: -0.4,
    g: [
      { k: 'slab', z: 49, at: 0.1 },
      { k: 'plate', z: 71 },
    ],
    o: [{ k: 1, p: [18, 26], at: 4 }],
  },
  {
    n: 'The bell',
    t: 'A ring of water strikes the bell. The gate opens for barely a second.',
    h: 'Blow a ring at the bell in the corner room. Then swim round to the shut gate and reverse until it opens again.',
    b: [...flipZ(vault()), ...belfry],
    room: [
      [35, 0, 47],
      [61, 24, 80],
    ],
    pearl: [48, 10, 58],
    me: [66, 20, 90],
    yaw: -2.3,
    g: [{ k: 'bell', z: 79 }],
    o: [BELL],
  },
  {
    n: 'Two plates',
    t: 'Two plates, one gate. One of the weights has gone down a shaft.',
    h: 'Hover over the shaft, reverse, and catch the ball on its way up.',
    b: [...vault(), plate(17, 30), plate(79, 30), ...shaft(15, 66, 4.7, 34, 3)],
    room: ROOM(34),
    pearl: [48, 10, 70],
    me: [80, 30, 9],
    yaw: -0.7,
    g: [{ k: 'plate', z: 49 }],
    o: [
      { k: 0, p: [15, 66], at: 0.2 },
      { k: 1, p: [48, 22], y: 2.8 },
    ],
  },
  {
    n: 'Hold the door',
    t: 'The slab shuts at once. The bell opens the inner gate, but not for long.',
    h: 'Reverse with the cube in your hands and leave it under the slab. Then ring the bell.',
    b: [...vault(46, 69), ...belfry],
    room: ROOM(46),
    pearl: [48, 10, 81],
    me: [60, 28, 9],
    yaw: 0.4,
    g: [
      { k: 'slab', z: 49, at: 0.1 },
      { k: 'bell', z: 71 },
    ],
    o: [{ k: 1, p: [80, 26], y: 2.8 }, BELL],
  },
];
