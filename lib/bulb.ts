/**
 * The ASCII light bulb from the SIC website (sic-website-v2/index.html), a tiny 3D renderer after ComputerBread/ASCII-3D:
 * mesh, rotate, skip back faces, project, fill cells with characters. World units, y points down, the camera looks along +z.
 */
type V = [number, number, number];
type P2 = [number, number];
type Tri = { v: [V, V, V]; n: V };

export const COLS = 48, ROWS = 32;
const ASPECT = 1 / 0.6;  // a cell is 0.6em wide and 1em tall
const CAM = 6.2;         // camera distance
const FOCAL = 46;        // focal length, in rows
const CY = 19;           // screen row of the model's origin
const PIVOT = -4.6;      // where the cord is tied, above the top edge
const RAMP = " .,-~:;=!*#$@";

// Profiles are [radius, y] from top to bottom, spun around the y axis.
const baseProfile: P2[] = [[0, -1.98], [0.14, -1.96], [0.2, -1.9]];
for (let y = -1.86; y < -1.0; y += 0.05) {
  baseProfile.push([0.43 + 0.035 * Math.cos(((y + 1.86) / 0.24) * 2 * Math.PI), y]); // screw threads
}
baseProfile.push([0.46, -1.0]);

const glassProfile: P2[] = [[0.42, -1.0], [0.38, -0.85], [0.4, -0.7], [0.47, -0.56]];
for (let i = 0; i <= 20; i++) {
  const phi = 0.55 + (Math.PI - 0.55) * (i / 20); // the globe: a sphere around y = 0.35
  glassProfile.push([Math.sin(phi), 0.35 - Math.cos(phi)]);
}

function lathe(profile: P2[], segs: number) {
  const tris: Tri[] = [];
  const ring = (k: number) => profile.map(([r, y]): V => {
    const a = (k / segs) * 2 * Math.PI;
    return [r * Math.cos(a), y, r * Math.sin(a)];
  });
  for (let k = 0; k < segs; k++) {
    const A = ring(k), B = ring(k + 1);
    for (let i = 0; i < profile.length - 1; i++) {
      for (const t of [[A[i], B[i], A[i + 1]], [B[i], B[i + 1], A[i + 1]]] as [V, V, V][]) {
        const n = normal(t[0], t[1], t[2]);
        if (!n) continue; // degenerate (at the axis)
        // Point every normal outward from the axis.
        const cx = t[0][0] + t[1][0] + t[2][0], cz = t[0][2] + t[1][2] + t[2][2];
        if (n[0] * cx + n[2] * cz < 0) { n[0] = -n[0]; n[1] = -n[1]; n[2] = -n[2]; }
        tris.push({ v: t, n });
      }
    }
  }
  return tris;
}
function normal(a: V, b: V, c: V): V | null {
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
  const len = Math.hypot(n[0], n[1], n[2]);
  return len < 1e-9 ? null : [n[0] / len, n[1] / len, n[2] / len];
}

const METAL = lathe(baseProfile, 30);
const GLASS = lathe(glassProfile, 30);

// The filament: two support wires and a coil between them, inside the globe.
const WIRE: { p: V; coil: boolean }[] = [];
const seg = (a: V, b: V, n: number) => { for (let i = 0; i <= n; i++) { const t = i / n; WIRE.push({ p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], coil: false }); } };
seg([-0.1, -0.95, 0], [-0.28, 0.28, 0], 40);
seg([0.1, -0.95, 0], [0.28, 0.28, 0], 40);
for (let i = 0; i <= 120; i++) {
  const t = i / 120, a = t * 7 * 2 * Math.PI;
  WIRE.push({ p: [-0.28 + 0.56 * t, 0.3 + 0.07 * Math.sin(a), 0.07 * Math.cos(a)], coil: true });
}

const KEY = norm([-0.6, -0.7, -0.8]); // a faint light from the upper left, toward us
function norm(v: V): V { const l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; }
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

// Spin around the bulb's own axis, then swing the whole thing from the cord's knot.
function makeTransform(spin: number, swingZ: number, swingX: number) {
  const cs = Math.cos(spin), ss = Math.sin(spin);
  const cz = Math.cos(swingZ), sz = Math.sin(swingZ);
  const cx = Math.cos(swingX), sx = Math.sin(swingX);
  const rot = (v: V): V => {
    const x = cs * v[0] + ss * v[2], y = v[1], z = -ss * v[0] + cs * v[2];       // spin (y axis)
    const x2 = cz * x - sz * y, y2 = sz * x + cz * y;                                // swing (z axis)
    return [x2, cx * y2 - sx * z, sx * y2 + cx * z];                               // swing (x axis)
  };
  const swing = (v: V): V => {
    const x = v[0], y = v[1] - PIVOT, z = v[2];
    const x2 = cz * x - sz * y, y2 = sz * x + cz * y;
    return [x2, cx * y2 - sx * z + PIVOT, sx * y2 + cx * z];
  };
  return {
    point: (v: V): V => { const r = rot([v[0], v[1] - PIVOT, v[2]]); return [r[0], r[1] + PIVOT, r[2]]; },
    dir: (n: V) => rot(n),
    swing,
  };
}
const project = (p: V): V => {
  const z = p[2] + CAM;
  return [COLS / 2 + (p[0] / z) * FOCAL * ASPECT, CY + (p[1] / z) * FOCAL, z];
};

const N = COLS * ROWS;
const zbuf = new Float32Array(N), kind = new Uint8Array(N), chars = new Array<string>(N);
const EMPTY = 0, BASE = 1, GLASSK = 2, WIREK = 3;
const charFor = (i: number) => RAMP[Math.max(0, Math.min(RAMP.length - 1, Math.round(i * (RAMP.length - 1))))];

function raster(tris: Tri[], T: ReturnType<typeof makeTransform>, k: number, shade: (n: V) => number) {
  for (const tri of tris) {
    const n = T.dir(tri.n);
    const p0 = T.point(tri.v[0]);
    // Skip faces turned away from the camera.
    if (dot(n, [-p0[0], -p0[1], -(p0[2] + CAM)]) <= 0) continue;
    const a = project(p0), b = project(T.point(tri.v[1])), c = project(T.point(tri.v[2]));
    const minX = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0])));
    const maxX = Math.min(COLS - 1, Math.ceil(Math.max(a[0], b[0], c[0])));
    const minY = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1])));
    const maxY = Math.min(ROWS - 1, Math.ceil(Math.max(a[1], b[1], c[1])));
    const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    if (Math.abs(area) < 1e-6) continue;
    const ch = charFor(shade(n));
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const px = x + 0.5, py = y + 0.5;
        const w0 = ((b[0] - px) * (c[1] - py) - (b[1] - py) * (c[0] - px)) / area;
        const w1 = ((c[0] - px) * (a[1] - py) - (c[1] - py) * (a[0] - px)) / area;
        const w2 = 1 - w0 - w1;
        if (w0 < 0 || w1 < 0 || w2 < 0) continue;
        const z = w0 * a[2] + w1 * b[2] + w2 * c[2];
        const i = y * COLS + x;
        if (z >= zbuf[i]) continue;
        zbuf[i] = z; kind[i] = k; chars[i] = ch;
      }
    }
  }
}

/** One frame at `t` seconds with the light at `b` (0 to 1): a layer of text per material. */
export function renderBulb(t: number, b: number) {
  zbuf.fill(Infinity); kind.fill(EMPTY);
  const T = makeTransform(0.35 * t + 0.6, 0.07 * Math.sin(t * 1.15), 0.05 * Math.sin(t * 0.8 + 1));
  const view: V = [0, 0, -1];
  const half = norm([KEY[0] + view[0], KEY[1] + view[1], KEY[2] + view[2]]);

  // Metal: lit by the faint key light, and from below by the bulb once it's on.
  raster(METAL, T, BASE, (n) => 0.06 + 0.7 * Math.max(0, dot(n, KEY)) + 0.45 * b * Math.max(0, n[1]));
  // Glass: mostly see-through. Edges and a highlight show; once lit, it fills with glow.
  raster(GLASS, T, GLASSK, (n) => {
    const facing = Math.max(0, -n[2]);
    const edge = 1 - facing;
    const spec = Math.pow(Math.max(0, dot(n, half)), 48);
    return 0.02 + 0.55 * edge * edge + 0.6 * spec + b * (0.1 + 0.38 * facing);
  });

  // The cord, from the knot down to the cap.
  const top = T.swing([0, PIVOT, 0]), cap = T.point([0, -1.98, 0]);
  const pa = project(top), pb = project(cap);
  const cordCh = Math.abs(pb[0] - pa[0]) / Math.max(1, pb[1] - pa[1]) < 0.12 ? "|" : (pb[0] > pa[0] ? "\\" : "/");
  for (let s = 0; s <= 60; s++) {
    const x = Math.floor(pa[0] + (pb[0] - pa[0]) * (s / 60)), y = Math.floor(pa[1] + (pb[1] - pa[1]) * (s / 60));
    if (x < 0 || x >= COLS || y < 0 || y >= ROWS) continue;
    const i = y * COLS + x;
    if (kind[i] === EMPTY) { kind[i] = BASE; chars[i] = cordCh; zbuf[i] = 99; }
  }

  // The filament shows through the glass, but not through the metal base.
  for (let i = 0; i < WIRE.length; i++) {
    const w = WIRE[i];
    const p = project(T.point(w.p));
    const x = Math.floor(p[0]), y = Math.floor(p[1]);
    if (x < 0 || x >= COLS || y < 0 || y >= ROWS) continue;
    const k = y * COLS + x;
    if (kind[k] === BASE && zbuf[k] < p[2]) continue;
    kind[k] = WIREK;
    if (w.coil) chars[k] = b > 0.5 ? "*" : "~";
    else {
      const q = project(T.point(WIRE[Math.min(i + 1, WIRE.length - 1)].p));
      const dx = q[0] - p[0], dy = q[1] - p[1];
      chars[k] = Math.abs(dx) < Math.abs(dy) * 0.4 ? "|" : (dx * dy > 0 ? "\\" : "/");
    }
  }

  let m = "", g = "", f = "";
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const i = y * COLS + x, k = kind[i], ch = chars[i];
      m += k === BASE ? ch : " ";
      g += k === GLASSK ? ch : " ";
      f += k === WIREK ? ch : " ";
    }
    m += "\n"; g += "\n"; f += "\n";
  }
  return { metal: m, glass: g, wire: f, globe: project(T.point([0, 0.35, 0])) };
}
/** Where the globe hangs, in columns and rows. */
export const GLOBE: P2 = [COLS / 2, 21.6];
