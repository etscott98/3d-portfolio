/**
 * GALLERY LAYOUT
 *
 * The home page is a walk down a long vaulted sculpture gallery, after the
 * Uffizi corridor in Florence. The hall runs down -Z from the entrance, with
 * the floor at y = 0 and walls at x = ±hall.halfWidth.
 *
 * Each "station" is a stop on the walk, paired with a <section data-station>
 * in the DOM. Scrolling through a section has three phases:
 *   walk in  → dwell → walk on.
 * Most sculptures stand free in the middle of the hall, and during the dwell
 * the camera walks most of the way around them (`orbit`).
 *
 * To swap a piece: drop a .glb into public/models/sculptures/ (or run
 * scripts/build-models.mjs on a raw scan, which also makes the -hd version)
 * and set `model`. Models are Y-up with their base at y=0; `height` scales them.
 */

export type Vec3 = [number, number, number];

export type PlaceholderKind = 'column' | 'sphere' | 'icosahedron' | 'torus' | 'cone';

export interface Piece {
  /** GLB path under /public. A `-hd` sibling is loaded as you approach. */
  model?: string;
  /** A framed picture on an easel instead of a sculpture. `height` is the picture's height. */
  painting?: { src: string; aspect: number };
  placeholder?: PlaceholderKind;
  /** Floor position of the plinth's centre. */
  position: Vec3;
  /** Rotation about Y, radians. */
  rotationY?: number;
  /** Height of the sculpture itself (metres). */
  height: number;
  /** Plinth height. 0 for no plinth. */
  plinth?: number;
  /** Credit for the work, shown in the footer. */
  credit?: string;
}

export interface Station {
  id: string;
  room: { numeral: string; name: string };
  piece?: Piece;
  /** Which side of the screen the piece sits on (the plaque takes the other). */
  side: 'left' | 'right' | 'center';
  /** Camera distance from the piece when the pose is computed. */
  distance?: number;
  /**
   * How far the camera orbits the piece during the dwell, in degrees: a number
   * for a symmetric sway (±n/2), or [from, to] where 0 is straight in front.
   * Free-standing pieces default to a near walk-around.
   */
  orbit?: number | [number, number];
  /** Explicit camera pose; otherwise computed from the piece. */
  camera?: { position: Vec3; target: Vec3 };
}

export const hall = {
  halfWidth: 4.8,
  wallHeight: 5,
  /** Rise of the barrel vault above the walls. */
  vaultRise: 2.6,
  /** Distance between pilasters. */
  bay: 6,
  startZ: 3,
  endZ: -118,
};

/** Where pieces stand against the walls. */
const WALL_X = 3.6;

/** Default sweep around a free-standing piece: front-left, round past the side, to the back-right. */
export const WALK_AROUND: [number, number] = [-45, 145];

/**
 * A free-standing piece in the middle of the hall, facing the entrance.
 * `turn` corrects scans whose front isn't +Z (rotation about Y, radians).
 */
function inHall(z: number, p: Omit<Piece, 'position' | 'rotationY'>, turn = 0): Piece {
  return { ...p, position: [0, 0, z], rotationY: turn };
}

/** A piece standing against a wall (side -1 left, +1 right), turned to face across the hall. */
function onWall(side: -1 | 1, z: number, p: Omit<Piece, 'position' | 'rotationY'>, turn = 0): Piece {
  return { ...p, position: [side * WALL_X, 0, z], rotationY: -side * (Math.PI / 2) + turn };
}

const SF = (title: string, author: string, licence: string) => `${title}. Scan by ${author} (${licence}), via Sketchfab.`;

export const stations: Station[] = [
  {
    id: 'entrance',
    room: { numeral: 'I', name: 'The Gallery' },
    side: 'right',
    orbit: 30,
    // David stands in the middle of the hall; the corridor recedes behind him.
    piece: {
      model: '/models/sculptures/david.glb',
      position: [0, 0, -8],
      height: 2.3,
      plinth: 0.6,
      credit: SF('David, Michelangelo', 'qmliu2009 (Scan the World)', 'CC BY 4.0'),
    },
    camera: { position: [-1.0, 1.75, -2.2], target: [-1.35, 1.65, -8.4] },
  },
  // Client work. Station ids are `work-<workGroup id>` (see projectData.ts).
  {
    id: 'work-lightsource',
    room: { numeral: 'II', name: 'The Commissions' },
    side: 'right',
    piece: inHall(-22, {
      model: '/models/sculptures/apollo.glb',
      height: 2.05,
      plinth: 0.6,
      credit: SF('Apollo Belvedere', 'SMK – National Gallery of Denmark', 'CC0'),
    }),
  },
  {
    id: 'work-flologic',
    room: { numeral: 'II', name: 'The Commissions' },
    side: 'left',
    piece: inHall(-36, {
      model: '/models/sculptures/laocoon.glb',
      height: 1.9,
      plinth: 0.55,
      credit: SF('Laocoön and His Sons', 'Bonn Center for Digital Humanities', 'CC BY 4.0'),
    }),
  },
  // Side projects.
  {
    id: 'work-circadia',
    room: { numeral: 'III', name: 'The Workshop' },
    side: 'right',
    distance: 3.9,
    piece: inHall(-50, {
      model: '/models/sculptures/pieta.glb',
      height: 1.35,
      plinth: 0.75,
      credit: SF('Pietà, Michelangelo', 'JM.CASPER', 'CC BY 4.0'),
    }, -Math.PI / 2),
  },
  {
    id: 'work-ygolab',
    room: { numeral: 'III', name: 'The Workshop' },
    side: 'left',
    piece: inHall(-64, {
      model: '/models/sculptures/daphne.glb',
      height: 2.15,
      plinth: 0.55,
      credit: SF('Apollo and Daphne, Gian Lorenzo Bernini', 'Andrew (apmcrory)', 'CC BY 4.0'),
    }),
  },
  {
    id: 'tools',
    room: { numeral: 'IV', name: 'The Instruments' },
    side: 'center',
    orbit: 24,
    camera: { position: [0, 2.3, -75.5], target: [0, 0.9, -80] },
  },
  {
    id: 'testimonials',
    room: { numeral: 'V', name: 'Voices' },
    side: 'left',
    orbit: [-35, 85],
    piece: inHall(-92, {
      model: '/models/sculptures/terpsichore.glb',
      height: 1.75,
      plinth: 0.65,
      credit: SF('Terpsichore Lyran, Antonio Canova', 'Cleveland Museum of Art', 'CC0'),
    }),
  },
  {
    // After the works, the artist: a portrait on an easel.
    id: 'about',
    room: { numeral: 'VI', name: 'The Artist' },
    side: 'left',
    distance: 4.0,
    orbit: 36,
    piece: onWall(
      -1,
      -104,
      { painting: { src: '/assets/images/profile/portrait.jpg', aspect: 1 }, height: 1.15, plinth: 0.8 },
      0.12,
    ),
  },
  {
    // The end of the hall: light through the far arch.
    id: 'contact',
    room: { numeral: 'VII', name: 'The Curator' },
    side: 'center',
    orbit: 0,
    camera: { position: [0, 1.7, -108], target: [0, 2.6, -118] },
  },
];

/** Small geometric studies shown with the tools, in a row across the hall. */
export const studioPieces: Piece[] = [
  { placeholder: 'icosahedron', position: [-1.8, 0, -80], height: 0.5, plinth: 0.95 },
  { placeholder: 'torus', position: [0, 0, -80.4], height: 0.55, plinth: 1.1 },
  { placeholder: 'cone', position: [1.8, 0, -80], height: 0.6, plinth: 0.95 },
];

/** Every piece in the hall, for rendering. */
export const allPieces: Piece[] = [
  ...stations.flatMap((s) => (s.piece ? [s.piece] : [])),
  ...studioPieces,
];

/** World-space centre of a piece (middle of the sculpture, on top of the plinth). */
export function pieceCenter(p: Piece): Vec3 {
  return [p.position[0], p.position[1] + (p.plinth ?? 0) + p.height / 2, p.position[2]];
}

export interface Pose {
  position: Vec3;
  target: Vec3;
  /** Point the dwell orbit turns around. */
  pivot: Vec3;
}

/**
 * Base camera pose for a station (before the dwell orbit). The camera looks
 * across the hall at a wall piece; the aim point slides sideways so the piece
 * sits on its side of the frame and the plaque has the other. On portrait
 * screens the camera backs off and aims low, putting the piece in the top third.
 */
export function stationPose(s: Station, aspect: number): Pose {
  const portrait = aspect < 0.9;
  if (s.camera) {
    const pivot = s.piece ? pieceCenter(s.piece) : s.camera.target;
    if (!portrait) return { ...s.camera, pivot };
    const [x, y, z] = s.camera.position;
    const [tx, ty, tz] = s.piece ? pieceCenter(s.piece) : s.camera.target;
    return { position: [x * 0.4, y + 0.5, z + 1.5], target: [tx, ty - 0.9, tz], pivot };
  }
  const p = s.piece!;
  const c = pieceCenter(p);
  const freestanding = p.position[0] === 0;
  // Unit vector from the piece toward the camera: the hall's +z for free-
  // standing pieces (they face the entrance), across the hall for wall pieces.
  const [fx, fz] = freestanding ? [0, 1] : [-Math.sign(c[0]), 0];
  const d = (s.distance ?? (freestanding ? 4.1 : 4.5)) * (portrait ? 1.2 : 1);
  const position: Vec3 = [c[0] + fx * d, c[1] + (portrait ? 0.9 : 0.3), c[2] + fz * d + (freestanding ? 0 : 1.1)];
  if (portrait) return { position, target: [c[0], c[1] - 0.25 * d, c[2]], pivot: c };
  // Camera's right-hand direction when looking along (-fx, -fz): (fz, -fx).
  const [rx, rz] = [fz, -fx];
  const shift = s.side === 'center' ? 0 : (s.side === 'right' ? -1 : 1) * d * 0.27;
  return { position, target: [c[0] + rx * shift, c[1] - 0.1, c[2] + rz * shift], pivot: c };
}
