// game/cam.js — where things are on the glass. One camera for the picture and for the pointer, so what is drawn under a
// finger is what the finger picks up. World units are CSS pixels at the table's plane: x right, y down, z to the player.
export function camera(W, H) { return { W, H, D: Math.max(900, H * 1.5), rx: 0.12, ry: 0, sx: 0, sy: 0 }; }

/** a world vector turned into the camera's frame */
export function turn(c, x, y, z) {
  const cx = Math.cos(c.rx), sx = Math.sin(c.rx), cy = Math.cos(c.ry), sy = Math.sin(c.ry), Y = y * cx - z * sx, Z = z * cx + y * sx;
  return [x * cy + Z * sy, Y, -x * sy + Z * cy];
}
/** a world point on the screen: [x, y, how much bigger than at the table's plane] */
export function project(c, x, y, z = 0) {
  const [X, Y, Z] = turn(c, x, y, z), s = c.D / Math.max(60, c.D - Z);
  return [c.W / 2 + X * s + c.sx, c.H / 2 + Y * s + c.sy, s];
}
/** the point of the plane at height z under a place on the screen */
export function pick(c, px, py, z = 0) {
  let x = px - c.W / 2, y = py - c.H / 2;
  for (let k = 0; k < 4; k++) { const [qx, qy, s] = project(c, x, y, z); x += (px - qx) / s; y += (py - qy) / s; }
  return [x, y];
}
/** a card's two edges and its middle in the camera's frame: edges along its width and its height */
export function frame(c, o) {
  const cz = Math.cos(o.rz), sz = Math.sin(o.rz), cx = Math.cos(o.rx), sx = Math.sin(o.rx), cy = Math.cos(o.ry), sy = Math.sin(o.ry), w = o.w * o.s, h = o.h * o.s;
  const ex = [cz * cy + sz * sx * sy, sz * cx, -cz * sy + sz * sx * cy], ey = [-sz * cy + cz * sx * sy, cz * cx, sz * sy + cz * sx * cy];
  return { ex: turn(c, ex[0] * w, ex[1] * w, ex[2] * w), ey: turn(c, ey[0] * h, ey[1] * h, ey[2] * h), at: turn(c, o.x, o.y, o.z) };
}
/** the four corners of a card on the screen, in order round it */
export function corners(c, o) {
  const f = frame(c, o);
  return [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]].map(([a, b]) => {
    const X = f.at[0] + a * f.ex[0] + b * f.ey[0], Y = f.at[1] + a * f.ex[1] + b * f.ey[1], Z = f.at[2] + a * f.ex[2] + b * f.ey[2], s = c.D / Math.max(60, c.D - Z);
    return [c.W / 2 + X * s + c.sx, c.H / 2 + Y * s + c.sy];
  });
}
const cross = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
/** is a card turned to show its face? */
export const faces = (q) => cross(q[0], q[1], q[2]) > 0;
/** is a place on the screen on the card? */
export function inside(q, x, y) { const s = q.map((a, k) => cross(a, q[(k + 1) % 4], [x, y])); return s.every((v) => v >= 0) || s.every((v) => v <= 0); }
