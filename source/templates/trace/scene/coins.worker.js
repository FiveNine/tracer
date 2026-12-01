/*
 * Coins worker: the retired-coin pile of the Carrot machine (station 05), simulated off the main thread with Rapier so
 * neither loading the engine nor stepping it can stall the page.
 *
 *   → { ready: true }                                           once Rapier is up; then the page sends:
 *   ← { init: { cx, cz, R2, BASE, TH, CR, KEEP } }               the tube (wall's inner radius R2, floor at BASE)
 *   ← { step: { dt, spawns: [j…], y, vy } }                      advance by dt; drop coin j into the mouth at height y
 *   → per step, { n, buf }                                      buf: n × [x, y, z, qx, qy, qz, qw], transferred
 * The pile starts empty; once it holds more than KEEP coins the lowest one is taken away (out of sight in the foot).
 */
import RAPIER from '../../runtime/vendor/rapier/rapier.es.js';

let R, world, o, bodies = [], acc = 0;
const rnd = (j, k) => { const x = Math.sin(j * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const quatXYZ = (x, y, z) => {   // Euler XYZ → quaternion
  const c1 = Math.cos(x / 2), c2 = Math.cos(y / 2), c3 = Math.cos(z / 2), s1 = Math.sin(x / 2), s2 = Math.sin(y / 2), s3 = Math.sin(z / 2);
  return { x: s1 * c2 * c3 + c1 * s2 * s3, y: c1 * s2 * c3 - s1 * c2 * s3, z: c1 * c2 * s3 + s1 * s2 * c3, w: c1 * c2 * c3 - s1 * s2 * s3 };
};

function init(p) {
  o = p;
  world = new R.World({ x: 0, y: -9.81, z: 0 }); world.timestep = 1 / 60;
  const fixed = world.createRigidBody(R.RigidBodyDesc.fixed());
  world.createCollider(R.ColliderDesc.cylinder(.1, o.R2 + .2).setTranslation(o.cx, o.BASE - .1, o.cz).setFriction(.6), fixed);   // the floor inside the foot
  const S = 24, rr = o.R2 + .06;
  for (let i = 0; i < S; i++) {   // the tube's wall, in staves
    const a = i / S * Math.PI * 2, hw = Math.PI * rr / S * 1.15;
    world.createCollider(R.ColliderDesc.cuboid(.06, 2.5, hw).setTranslation(o.cx + Math.cos(a) * rr, o.BASE + 2.3, o.cz + Math.sin(a) * rr)
      .setRotation({ x: 0, y: Math.sin(-a / 2), z: 0, w: Math.cos(-a / 2) }).setFriction(.2), fixed);
  }
}

function drop(j, y, vy) {   // a new coin in the tube's mouth, a little off centre, tumbling
  const a = rnd(j, 1) * 6.283, r = rnd(j, 2) * .12;
  const b = world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(o.cx + Math.cos(a) * r, y, o.cz + Math.sin(a) * r)
    .setRotation(quatXYZ(rnd(j, 3) * .6 - .3, rnd(j, 4) * 6.28, rnd(j, 5) * .6 - .3))
    .setLinvel((rnd(j, 6) - .5) * .4, vy, (rnd(j, 7) - .5) * .4)
    .setAngvel({ x: (rnd(j, 8) - .5) * 8, y: (rnd(j, 9) - .5) * 4, z: (rnd(j, 10) - .5) * 8 }).setCcdEnabled(true));
  world.createCollider(R.ColliderDesc.cylinder(o.TH / 2, o.CR).setFriction(.45).setRestitution(.25).setDensity(8), b);
  bodies.push(b);
  while (bodies.length > o.KEEP) {   // drain: the lowest coin goes, the rest settle
    let lo = 0; for (let i = 1; i < bodies.length; i++) if (bodies[i].translation().y < bodies[lo].translation().y) lo = i;
    world.removeRigidBody(bodies[lo]); bodies.splice(lo, 1); bodies.forEach(k => k.wakeUp());
  }
}

self.onmessage = e => handle(e.data);
function handle(m) {
  if (m.init) return init(m.init);
  if (!m.step || !world) return;
  const s = m.step;
  for (const j of s.spawns) drop(j, s.y, s.vy);
  acc += s.dt; let n = 0;
  while (acc >= 1 / 60 && n < 4) { world.step(); acc -= 1 / 60; n++; }
  if (n === 4) acc = 0;
  const buf = new Float32Array(bodies.length * 7);
  bodies.forEach((b, i) => { const p = b.translation(), q = b.rotation(); buf.set([p.x, p.y, p.z, q.x, q.y, q.z, q.w], i * 7); });
  self.postMessage({ n: bodies.length, buf }, [buf.buffer]);
}

RAPIER.init().then(() => { R = RAPIER; self.postMessage({ ready: true }); });   // then the page sends init, then steps
