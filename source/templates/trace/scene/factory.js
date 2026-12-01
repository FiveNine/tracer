/*
 * The Carrot machine: the ecosystem as one production line, in the site's own style (white parts with a fine ink edge,
 * brand blue only where it matters). Six stations on their own pads: removal projects, the Endorser, the Mint on Base,
 * the Marketplace, the Rabbit and the TRCR tower. Crates ride the belts, the stamp presses, grams flow; the section is
 * pinned and scrolling walks the camera from the whole line to each station in turn and back out.
 *
 *   createFactory(app, el)   el: [data-fx] (render.mjs factory), with data-items (the six stations) and data-model
 *
 * It draws with its own renderer into the section, and only while the section is on screen.
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeVertices as mergeVerts } from 'three/addons/utils/BufferGeometryUtils.js';

const rnd = (a => () => (a = (a * 16807) % 2147483647) / 2147483647)(11);

export async function buildScene(o, anims) {
  const scene = new THREE.Scene();
  
const BLUE = '#0657ff', INK = '#0b1533', WHITE = '#ffffff', PAPER = '#eef1f8';
  // ---- building blocks: lit solids with a fine ink outline ----
  const mats = {};
  const M = (c, o = {}) => mats[c + JSON.stringify(o)] ||= new THREE.MeshStandardMaterial({ color: c, roughness: .72, metalness: 0, ...o });
  const edgeM = new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity: .55 });
  function part(geo, c, x = 0, y = 0, z = 0, parent = scene, edges = true, o = {}) {
    const m = new THREE.Mesh(geo, M(c, o)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m);
    if (edges) m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 30), edgeM));
    return m;
  }
  function rbox(w, h, d, r = .08) {   // a box with softened edges
    const g = new THREE.BoxGeometry(w, h, d, 6, 6, 6), p = g.attributes.position, v = new THREE.Vector3(), hw = w / 2 - r, hh = h / 2 - r, hd = d / 2 - r;
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const c = new THREE.Vector3(Math.max(-hw, Math.min(hw, v.x)), Math.max(-hh, Math.min(hh, v.y)), Math.max(-hd, Math.min(hd, v.z))); v.sub(c); if (v.lengthSq() > 0) v.normalize().multiplyScalar(r); v.add(c); p.setXYZ(i, v.x, v.y, v.z); }
    g.computeVertexNormals(); return g;
  }
  const group = (x, z, ry = 0) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g); return g; };
  // ---- ground: paper with a faint grid ----
  { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#e9edf5'; x.fillRect(0, 0, 256, 256); x.strokeStyle = 'rgba(11,21,51,.07)'; x.lineWidth = 2; for (let i = 0; i <= 256; i += 64) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 256); x.moveTo(0, i); x.lineTo(256, i); x.stroke(); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(200, 200); t.encoding = THREE.sRGBEncoding;
    const g = new THREE.Mesh(new THREE.PlaneGeometry(800, 800), new THREE.MeshStandardMaterial({ map: t, roughness: 1 })); g.rotation.x = -Math.PI / 2; g.receiveShadow = true; g.visible = false; scene.add(g); }   // the stations float on islands instead
  // ---- the line: stations spaced along one diagonal conveyor ----
  // x runs left → right along the line; each station has its own pad
  const ST = [-17, -8.5, -1, 6.5, 14, 21];
  const pad = (x, w = 6, d = 5.4, c = WHITE) => part(rbox(w, .3, d, .12), c, x, .15, 0);
  ST.forEach((x, i) => { pad(x, i === 0 ? 7.5 : 5.6, i === 0 ? 7 : 5.2); });
  // numbered plates at the front of each pad
  const plate = (x, n) => { const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d'); g.fillStyle = BLUE; g.fillRect(0, 0, 128, 64); g.fillStyle = '#fff'; g.font = '600 38px JetBrains Mono'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, 64, 34); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; const m = new THREE.Mesh(new THREE.PlaneGeometry(.9, .45), new THREE.MeshBasicMaterial({ map: t })); m.rotation.x = -Math.PI / 2; m.position.set(x - 2.2, .31, 2.1); scene.add(m); };
  ST.forEach((x, i) => plate(x, '0' + (i + 1)));
  // conveyor: a belt with rollers and a blue trace running down its middle
  const beltZ = 0;
  function belt(x0, x1, z = beltZ) {
    const L = x1 - x0, cx = (x0 + x1) / 2;
    part(rbox(L, .16, .9, .05), '#dfe4ef', cx, .62, z);
    for (let x = x0 + .3; x < x1; x += .6) part(new THREE.CylinderGeometry(.07, .07, .95, 10), WHITE, x, .5, z, scene, false).rotation.x = Math.PI / 2;
    for (const s of [-1, 1]) for (let x = x0 + .4; x < x1; x += 2.2) part(new THREE.BoxGeometry(.08, .5, .08), WHITE, x, .25, z + s * .4);
    const tr = new THREE.Mesh(new THREE.BoxGeometry(L, .012, .07), new THREE.MeshBasicMaterial({ color: BLUE })); tr.position.set(cx, .71, z); scene.add(tr);
  }
  belt(-13.2, -10.6); belt(-6.6, -3.2); belt(1.4, 4.4); belt(8.8, 12); belt(16.2, 19.2);
  // what travels: tonne crates, then CRRT coins
  // a tonne of removed carbon: an open white slatted crate heaped with dark granules, a "1 t CO₂" plate on its side;
  // once endorsed it carries a blue strap and a round blue seal
  const granG = new THREE.DodecahedronGeometry(.075, 0), granM = new THREE.MeshStandardMaterial({ color: '#2a2f3a', roughness: .9, flatShading: true });
  const labelTex = (txt, bg = '#ffffff', fg = '#0b1533', w = 256, h = 128, fs = 52) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = fg; x.font = `600 ${fs}px Space Grotesk`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, w / 2, h / 2 + 3); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t; };
  const tonneTex = labelTex('1 t CO₂', '#ffffff', '#0b1533', 256, 128, 50);
  const crate = (x, z = 0, sealed = false, y = .98) => {
    const g = new THREE.Group(); g.position.set(x, y - .31, z); scene.add(g);
    part(new THREE.BoxGeometry(.66, .06, .66), '#f3f5fa', 0, .03, 0, g);
    for (const [dx, dz, ry] of [[0, .3, 0], [0, -.3, 0], [.3, 0, Math.PI / 2], [-.3, 0, Math.PI / 2]])
      for (let k = 0; k < 3; k++) { const sl = part(new THREE.BoxGeometry(.66, .13, .05), '#ffffff', dx, .14 + k * .17, dz, g); sl.rotation.y = ry; }
    for (const [dx, dz] of [[.3, .3], [-.3, .3], [.3, -.3], [-.3, -.3]]) part(new THREE.BoxGeometry(.07, .58, .07), '#f3f5fa', dx, .3, dz, g, false);
    const o = new THREE.Object3D(), im = new THREE.InstancedMesh(granG, granM, 60); im.castShadow = true;
    for (let i = 0; i < 60; i++) { const r = Math.sqrt(rnd()) * .27, a = rnd() * 6.28; o.position.set(Math.cos(a) * r, .5 + (.27 - r) * .5 + rnd() * .05, Math.sin(a) * r); o.rotation.set(rnd() * 3, rnd() * 3, 0); o.scale.setScalar(.7 + rnd() * .7); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }
    g.add(im);
    const lab = new THREE.Mesh(new THREE.PlaneGeometry(.42, .21), new THREE.MeshBasicMaterial({ map: tonneTex })); lab.position.set(0, .31, .33); g.add(lab);
    if (sealed) { for (const dz of [.335, -.335]) part(new THREE.BoxGeometry(.09, .6, .012), BLUE, -.12, .31, dz, g, false); part(new THREE.BoxGeometry(.09, .012, .68), BLUE, -.12, .615, 0, g, false);
      const seal = part(new THREE.CylinderGeometry(.13, .13, .03, 28), BLUE, .2, .31, .345, g, false); seal.rotation.x = Math.PI / 2; part(new THREE.TorusGeometry(.08, .012, 8, 24), '#ffffff', .2, .31, .362, g, false); }
    return g;
  };
  // CRRT: small coins, a blue disc with a white ring and CRRT on its face; they ride the belts in rows, stack on the
  // market's trays and drop one by one into the rabbit bank
  const coinTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    x.fillStyle = BLUE; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#ffffff'; x.lineWidth = 7; x.beginPath(); x.arc(64, 64, 50, 0, 7); x.stroke();
    x.fillStyle = '#ffffff'; x.font = '700 27px Space Grotesk'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('CRRT', 64, 67);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t; })();
  const coinG = new THREE.CylinderGeometry(.15, .15, .045, 32);
  const coinMats = [M('#0446d6', { roughness: .35 }), new THREE.MeshStandardMaterial({ map: coinTex, roughness: .35 }), M(BLUE, { roughness: .35 })];
  const coins = n => { const im = new THREE.InstancedMesh(coinG, coinMats, n); im.castShadow = true; scene.add(im); return im; };
  const placed = list => { const im = coins(list.length), o = new THREE.Object3D(); list.forEach(([x, y, z, rx = 0, rz = 0], i) => { o.position.set(x, y, z); o.rotation.set(rx, 0, rz); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); return im; };
  // coins riding a belt: in lanes, evenly spaced, lying flat, wrapping round at the end
  const coinFlow = (x0, L, lanes, gap, v, y = .74) => { const per = Math.floor(L / gap), n = per * lanes.length, im = coins(n), o = new THREE.Object3D();
    anims.push(t => { let k = 0; for (const z of lanes) for (let i = 0; i < per; i++) { o.position.set(x0 + ((i * gap + t * v + (z * 1.7 + 5)) % L), y, z); o.rotation.set(0, 0, 0); o.updateMatrix(); im.setMatrixAt(k++, o.matrix); } im.instanceMatrix.needsUpdate = true; }); };
  const movers = (x0, x1, n, sealed, v = .45) => { const L = x1 - x0 - .7, cs = []; for (let i = 0; i < n; i++) cs.push(crate(x0 + .35, 0, sealed));
    anims.push(t => cs.forEach((c, i) => { c.position.x = x0 + .35 + ((t * v + i * L / n) % L); })); };
  
  // 01 · removal projects: four small plots feeding one belt
  { const x0 = ST[0];
    const plot = (dx, dz, fill) => { const g = group(x0 + dx, dz); part(rbox(2.8, .22, 2.6, .08), '#e8ecf4', 0, .41, 0, g); fill(g); return g; };
    plot(-1.7, -1.7, g => { for (let i = 0; i < 7; i++) { const t = new THREE.Group(); t.position.set(-.9 + (i % 4) * .6, .52, -.6 + Math.floor(i / 4) * 1.1 + (i % 2) * .2); part(new THREE.CylinderGeometry(.05, .06, .3, 6), '#9b7b5b', 0, .15, 0, t, false); part(new THREE.ConeGeometry(.28, .8, 8), '#5f9470', 0, .65, 0, t); g.add(t); } });
    plot(1.7, -1.7, g => { part(new THREE.BoxGeometry(2.6, .05, 2.4), '#9cc3ef', 0, .54, 0, g, false); for (let i = 0; i < 5; i++) { const t = new THREE.Group(); t.position.set(-.8 + (i % 3) * .8, .55, -.5 + Math.floor(i / 3) * 1); part(new THREE.SphereGeometry(.3, 12, 10), '#4f8f74', 0, .55, 0, t); for (const a of [0, 2.1, 4.2]) part(new THREE.CylinderGeometry(.02, .02, .45, 4), '#9b7b5b', Math.cos(a) * .12, .2, Math.sin(a) * .12, t, false); g.add(t); } });
    // biochar: a white pyrolysis kiln, bulk sacks of char, and the char worked into dark soil with sprouts
    plot(-1.7, 1.7, g => {
      part(new THREE.CylinderGeometry(.42, .42, .95, 24), '#ffffff', -.7, .98, -.55, g).rotation.z = Math.PI / 2;
      for (const dx of [-1.05, -.35]) part(new THREE.TorusGeometry(.43, .035, 8, 24), '#c9d1e2', dx, .98, -.55, g, false).rotation.y = Math.PI / 2;
      part(new THREE.CylinderGeometry(.08, .08, 1.1, 12), '#ffffff', -.3, 1.6, -.75, g);
      for (let i = 0; i < 4; i++) part(new THREE.SphereGeometry(.09 + i * .045, 10, 8), '#ffffff', -.28 + i * .07, 2.25 + i * .22, -.8, g, false, { transparent: true, opacity: .75 });
      const sackT = labelTex('BIOCHAR', '#ffffff', '#0b1533', 256, 96, 40);
      for (const [dx, dz] of [[.55, -.6], [1.0, -.25]]) { const sk = part(rbox(.42, .5, .42, .1), '#ffffff', dx, .78, dz, g); for (const sx of [-.15, .15]) part(new THREE.TorusGeometry(.07, .015, 6, 12, Math.PI), BLUE, sx, .27, 0, sk, false); const l = new THREE.Mesh(new THREE.PlaneGeometry(.36, .13), new THREE.MeshBasicMaterial({ map: sackT })); l.position.set(0, 0, .215); sk.add(l); }
      for (let r = 0; r < 3; r++) { part(rbox(2.2, .1, .26, .05), '#3b3a3a', 0, .57, .35 + r * .38, g, false); for (let k = 0; k < 7; k++) { const sp = new THREE.Group(); sp.position.set(-.95 + k * .32, .62, .35 + r * .38); part(new THREE.CylinderGeometry(.012, .012, .12, 4), '#5f9470', 0, .06, 0, sp, false); part(new THREE.SphereGeometry(.05, 6, 4), '#6fae7e', 0, .13, 0, sp, false); g.add(sp); } }
    });
    // enhanced weathering: crop rows, a heap of crushed basalt, a small tractor spreading grey rock dust
    plot(1.7, 1.7, g => {
      for (let r = 0; r < 5; r++) part(rbox(2.4, .07, .2, .03), r % 2 ? '#a9c89a' : '#b9d4a8', 0, .55, -.9 + r * .42, g, false);
      for (let r = 0; r < 2; r++) part(new THREE.BoxGeometry(1.2, .015, .2), '#9aa1ad', -.55, .6, -.48 + r * .84, g, false);   // dust already spread
      const ho = new THREE.Object3D(), heap = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(.095, 0), new THREE.MeshStandardMaterial({ color: '#6b7380', roughness: .9, flatShading: true }), 70); heap.castShadow = true;
      for (let i = 0; i < 70; i++) { const r = Math.sqrt(rnd()) * .45, a = rnd() * 6.28; ho.position.set(-.85 + Math.cos(a) * r, .58 + (.45 - r) * .7 + rnd() * .05, .75 + Math.sin(a) * r * .8); ho.rotation.set(rnd() * 3, rnd() * 3, 0); ho.updateMatrix(); heap.setMatrixAt(i, ho.matrix); }
      g.add(heap);
      const tr = new THREE.Group(); tr.position.set(.45, .58, -.06); g.add(tr);
      part(rbox(.7, .28, .42, .06), BLUE, 0, .3, 0, tr); part(rbox(.3, .32, .36, .05), '#ffffff', -.12, .62, 0, tr);
      for (const [wx, r] of [[-.2, .2], [.25, .14]]) for (const wz of [-.24, .24]) part(new THREE.CylinderGeometry(r, r, .1, 16), '#1f2430', wx, r, wz, tr, false).rotation.x = Math.PI / 2;
      part(rbox(.5, .22, .5, .04), '#ffffff', .62, .3, 0, tr);   // the spreader hopper
      for (let i = 0; i < 18; i++) part(new THREE.SphereGeometry(.03 + rnd() * .03, 6, 4), '#9aa1ad', .9 + rnd() * .5, .12 + rnd() * .25, (rnd() - .5) * .45, tr, false, { transparent: true, opacity: .8 });
    });
    // crates leaving the projects
    movers(-13.2, -10.6, 2, false);
  }
  // 02 · endorser: a gate with a stamp press coming down on a crate
  { const g = group(ST[1], 0);
    for (const z of [-1.1, 1.1]) part(rbox(.4, 3, .4, .06), WHITE, 0, 1.8, z, g);
    part(rbox(1.4, .5, 2.8, .08), WHITE, 0, 3.4, 0, g);
    part(new THREE.CylinderGeometry(.09, .09, .8, 12), '#c9d1e2', 0, 2.8, 0, g, false);
    const stamp = part(new THREE.CylinderGeometry(.34, .34, .3, 28), BLUE, 0, 2.28, 0, g);
    anims.push(t => { const c = (t % 2.6) / 2.6, d = c < .5 ? 0 : Math.sin((c - .5) * 2 * Math.PI); stamp.position.y = 2.28 - Math.max(0, d) * .5; });
    // a little screen on the gate: a check
    part(rbox(.06, .5, .7, .03), INK, -.72, 3.4, 0, g, false);
    crate(ST[1], 0, false, .98); movers(-6.6, -3.2, 2, true);
  }
  // 03 · mint on Base: a crate goes in, a stream of grams comes out
  { const g = group(ST[2], 0);
    part(rbox(2.6, 2, 2.4, .14), WHITE, 0, 1.3, 0, g);
    part(new THREE.CylinderGeometry(.9, .35, .8, 32, 1, true), WHITE, -.4, 2.7, 0, g, true, { side: THREE.FrontSide });   // the hopper: outside
    part(new THREE.CylinderGeometry(.88, .34, .79, 32, 1, true), '#9aa3b3', -.4, 2.7, 0, g, false, { side: THREE.BackSide });   // its inside, darker: a funnel, not a hole
    part(new THREE.TorusGeometry(.9, .045, 10, 40), WHITE, -.4, 3.1, 0, g, false).rotation.x = Math.PI / 2;   // a rolled rim
    for (let i = 0; i < 3; i++) part(new THREE.CylinderGeometry(.18, .18, .1, 20), i ? '#c9d1e2' : BLUE, -1.0 + i * .5, 2.35, -.9, g, false);
    const mc = crate(ST[2] - .4, 0, true, 3.3); anims.push(t => { mc.position.y = 2.99 + Math.sin(t * 1.8) * .05; mc.rotation.y = Math.sin(t * .9) * .08; });
    part(rbox(.05, .9, 1.5, .04), INK, 1.31, 1.1, -.15, g, false);                        // a window on the side facing the line
    { const st = []; for (let s = 0; s < 3; s++) for (let k = 0; k < 5 + s; k++) st.push([ST[2] + 1.38, .42 + s * .0 + k * .05, -.55 + s * .4, 0, Math.PI / 2 * 0]); placed(st.map(([x, y, z]) => [x - .05, .62 + (y - .42), z])); }   // stacks seen through the window
    for (let i = 0; i < 4; i++) part(rbox(1.6, .06, .05, .02), '#c9d1e2', -.2, .7 + i * .22, 1.22, g, false);   // vents on the front
    { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#0657ff'; x.fillRect(0, 0, 256, 128); x.fillStyle = '#fff'; x.font = '600 54px Space Grotesk'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('CRRT', 128, 70);
      const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; const m = new THREE.Mesh(new THREE.PlaneGeometry(1.3, .65), new THREE.MeshBasicMaterial({ map: t })); m.position.set(ST[2] - .2, 1.85, 1.215); scene.add(m); }
    // the tonne leaves as CRRT: three lanes of coins on the next belt
    coinFlow(1.5, 3, [-.25, 0, .25], .38, .45);

  }
  // 04 · marketplace: grams in trays on a counter, priced, paid in stablecoins
  { const g = group(ST[3], 0);
    part(rbox(3, 1, 1.6, .1), WHITE, 0, .8, -.2, g);
    for (const x of [-1.35, 1.35]) part(rbox(.14, 2.4, .14, .04), WHITE, x, 1.5, -.85, g);
    for (let i = 0; i < 6; i++) part(rbox(.5, .08, 1.9, .03), i % 2 ? WHITE : BLUE, -1.25 + i * .5, 2.8, -.2, g).rotation.x = .28;
    // trays of CRRT, in stacks, each with its price tag
    { const st = []; for (let k = 0; k < 3; k++) { part(rbox(.8, .1, .6, .04), '#dfe4ef', -.9 + k * .9, 1.36, -.3, g);
        for (const [dx, dz, h] of [[-.17, -.08, 4 + k], [.17, -.1, 2 + k], [0, .14, 3]]) for (let c = 0; c < h; c++) st.push([ST[3] - .9 + k * .9 + dx, 1.44 + c * .048, -.3 + dz]);
        const tag = part(rbox(.3, .2, .02, .01), '#ffffff', -.9 + k * .9, 1.62, .02, g); tag.rotation.x = -.35; part(new THREE.BoxGeometry(.16, .005, .004), BLUE, 0, .03, .012, tag, false); }
      placed(st); }
    // coins
    for (let i = 0; i < 4; i++) part(new THREE.CylinderGeometry(.22, .22, .06, 28), '#ffffff', 1.0 + (i % 2) * .1, 1.34 + i * .065, .45, g).material = M('#2775ca');
    coinFlow(8.9, 3, [-.2, .2], .42, .45);
  }
  // 05 · Rabbit: a glass column. Coins leave the belt, arc over and drop into it, landing on a loose pile that drains
  // away through the opaque foot into the island, so it never fills: retired coins are gone for good
  { const cx = ST[4] + .35, cz = 0, R = .5, TOP = 3.1, FLOOR = .08, BAND = .8, BASE = .2;
    const glass = part(new THREE.CylinderGeometry(R, R, TOP - BAND, 48, 1, true), '#dfe9ff', cx, (TOP + BAND) / 2, cz, scene, false,
      { transparent: true, opacity: .26, roughness: .1, depthWrite: false, side: THREE.DoubleSide });
    glass.renderOrder = 2; glass.castShadow = false;
    // an opaque foot: a hollow sleeve, open at the top, pale outside and shaded within; the pile drains away down inside it
    part(new THREE.CylinderGeometry(R + .03, R + .03, BAND - FLOOR, 48, 1, true), '#e3e8f1', cx, (BAND + FLOOR) / 2, cz);
    part(new THREE.CylinderGeometry(R + .02, R + .02, BAND - FLOOR, 48, 1, true), '#9aa4b8', cx, (BAND + FLOOR) / 2, cz, scene, false, { side: THREE.BackSide });
    part(new THREE.CircleGeometry(R + .02, 48), '#5d667a', cx, BASE - .02, cz, scene, false).rotation.x = -Math.PI / 2;   // its dark floor
    part(new THREE.CylinderGeometry(R + .16, R + .22, .22, 48), WHITE, cx, FLOOR + .11, cz);        // the collar where it enters the floor
    part(new THREE.TorusGeometry(R + .01, .035, 8, 48), BLUE, cx, TOP, cz, scene, false).rotation.x = Math.PI / 2;   // its rim
    part(new THREE.TorusGeometry(R + .03, .025, 8, 48), WHITE, cx, BAND, cz, scene, false).rotation.x = Math.PI / 2;
    // the coins in the tube are real bodies (Rapier, loaded once the page is idle): each drops in off the arc, bounces
    // and settles on the others; whenever the pile holds more than KEEP, the lowest coin (hidden in the foot) is taken
    // away, so the pile drains as fast as it fills and its top stays put
    const RATE = 3, ARC = 2.4, KEEP = 190, CR = .15, TH = .045;
    const pile = coins(KEEP + 12), arc = coins(Math.ceil(ARC * RATE) + 2), ob = new THREE.Object3D(), Z = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < KEEP + 12; i++) pile.setMatrixAt(i, Z);
    const from = new THREE.Vector3(ST[4] - 2.3, .8, .1), over = new THREE.Vector3(cx, TOP + .45, cz);
    let phys = null;   // { R, world, bodies: [] }
    const rnd = (j, k) => { const x = Math.sin(j * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
    const drop = (P, j, y, vy) => {   // a new coin body in the tube's mouth
      const a = rnd(j, 1) * 6.283, r = rnd(j, 2) * .12;
      const b = P.world.createRigidBody(P.R.RigidBodyDesc.dynamic().setTranslation(cx + Math.cos(a) * r, y, cz + Math.sin(a) * r)
        .setRotation(new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd(j, 3) * .6 - .3, rnd(j, 4) * 6.28, rnd(j, 5) * .6 - .3)))
        .setLinvel((rnd(j, 6) - .5) * .4, vy, (rnd(j, 7) - .5) * .4).setAngvel({ x: (rnd(j, 8) - .5) * 8, y: (rnd(j, 9) - .5) * 4, z: (rnd(j, 10) - .5) * 8 }).setCcdEnabled(true));
      P.world.createCollider(P.R.ColliderDesc.cylinder(TH / 2, CR).setFriction(.45).setRestitution(.25).setDensity(8), b);
      P.bodies.push(b); };
    const drain = P => { while (P.bodies.length > KEEP) { let lo = 0; for (let i = 1; i < P.bodies.length; i++) if (P.bodies[i].translation().y < P.bodies[lo].translation().y) lo = i;
        P.world.removeRigidBody(P.bodies[lo]); P.bodies.splice(lo, 1); P.bodies.forEach(b => b.wakeUp()); } };
    const start = () => import('@runtime/vendor/rapier/rapier.es.js').then(async R => {
      await R.init();
      const world = new R.World({ x: 0, y: -9.81, z: 0 }); world.timestep = 1 / 60;
      const fixed = world.createRigidBody(R.RigidBodyDesc.fixed());
      world.createCollider(R.ColliderDesc.cylinder(.1, R2 + .2).setTranslation(cx, BASE - .1, cz).setFriction(.6), fixed);   // the floor inside the foot
      const S = 24; for (let i = 0; i < S; i++) { const a = i / S * Math.PI * 2, hw = Math.PI * (R2 + .06) / S * 1.15;   // the tube's wall, in staves
        world.createCollider(R.ColliderDesc.cuboid(.06, 2.5, hw).setTranslation(cx + Math.cos(a) * (R2 + .06), BASE + 2.3, cz + Math.sin(a) * (R2 + .06))
          .setRotation(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -a)).setFriction(.2), fixed); }
      const P = { R, world, bodies: [] };
      // fill it before it is seen, a little each tick so the page never stalls
      let k = 0; await new Promise(done => { const tick = () => { for (let n = 0; n < 40; n++) { if (k % 5 === 0 && P.bodies.length < KEEP) drop(P, -1e4 - k, 2.4, -1); world.step(); k++; }
        k < KEEP * 5 + 240 ? setTimeout(tick, 0) : done(); }; tick(); });
      phys = P; window.__coins = P; });   // (for QA)
    (window.requestIdleCallback || (f => setTimeout(f, 1200)))(() => start().catch(e => console.warn('coin physics off:', e)));
    let base = null, last = 0, acc = 0, spawned = -1;
    const R2 = R - .03;   // the wall's inner face
    anims.push(t => {
      if (base === null) base = t;
      const T = t - base, dt = Math.min(.1, Math.max(0, T - last)); last = T;
      if (phys) {
        // a coin leaves the arc for the tube each 1/RATE s (no backlog after a hidden tab)
        const due = Math.floor(T * RATE); if (due - spawned > 2) spawned = due - 2;
        while (spawned < due) { spawned++; drop(phys, spawned, over.y - .25, -2.2); drain(phys); }
        acc += dt; let n = 0; while (acc >= 1 / 60 && n < 4) { phys.world.step(); acc -= 1 / 60; n++; } if (n === 4) acc = 0;
        phys.bodies.forEach((b, i) => { const p = b.translation(), r = b.rotation(); ob.position.set(p.x, p.y, p.z); ob.quaternion.set(r.x, r.y, r.z, r.w); ob.scale.setScalar(1); ob.updateMatrix(); pile.setMatrixAt(i, ob.matrix); });
        for (let i = phys.bodies.length; i < KEEP + 12; i++) pile.setMatrixAt(i, Z);
        pile.instanceMatrix.needsUpdate = true;
      }
      // on the way: up off the belt and over in an arc, flipping once, into the mouth of the tube
      for (let k = 0; k < arc.count; k++) {
        const j = Math.floor(T * RATE) + 1 + k, a = 1 - (j / RATE - T) / ARC;
        if (a < 0 || a > 1) { arc.setMatrixAt(k, Z); continue; }
        ob.position.lerpVectors(from, over, a); ob.position.y += Math.sin(a * Math.PI) * 1.1; ob.rotation.set(0, 0, a * Math.PI * 2); ob.scale.setScalar(1);
        ob.updateMatrix(); arc.setMatrixAt(k, ob.matrix);
      }
      arc.instanceMatrix.needsUpdate = true; });
    // the certificate, out in front, with its blue seal
    const cert = new THREE.Group(); cert.position.set(ST[4] + 1.4, .42, 2.1); cert.rotation.set(0, -.5, 0); scene.add(cert);
    part(rbox(1.1, .03, .8, .02), '#ffffff', 0, 0, 0, cert);
    for (let i = 0; i < 3; i++) part(new THREE.BoxGeometry(.6 - i * .12, .005, .05), i ? '#c9d1e2' : INK, -.15, .02, -.22 + i * .16, cert, false);
    part(new THREE.CylinderGeometry(.13, .13, .02, 24), BLUE, .32, .025, .18, cert, false);
  }
  // 06 · TRCR · DAO: a control tower overseeing the line, wired to the endorser and the market
  { const g = group(ST[5], -.5);
    part(new THREE.CylinderGeometry(.75, 1.05, 4.6, 6), WHITE, 0, 2.6, 0, g);
    part(new THREE.CylinderGeometry(1.35, 1.35, .9, 6), WHITE, 0, 5.35, 0, g);
    part(new THREE.CylinderGeometry(1.42, 1.42, .14, 6), BLUE, 0, 5.85, 0, g);
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + Math.PI / 6, R = 1.35 * Math.cos(Math.PI / 6) + .01; part(rbox(.05, .5, .8, .02), '#bcd2ff', Math.sin(a) * R, 5.35, Math.cos(a) * R, g, false).rotation.y = a - Math.PI / 2; }   // one centred on each face (faces sit between the hexagon's corners)
    part(new THREE.CylinderGeometry(.04, .04, 1.6, 8), WHITE, 0, 6.7, 0, g); part(new THREE.SphereGeometry(.12, 12, 10), BLUE, 0, 7.55, 0, g, false);
    // TRCR coins stacked at its foot
    for (let i = 0; i < 5; i++) part(new THREE.CylinderGeometry(.3, .3, .08, 32), BLUE, 1.5, .34 + i * .085, 1.2, g);
    // wires: dashed arcs from the tower to every station it governs
    const top = new THREE.Vector3(ST[5], 6.8, -.5);
    for (const x of [ST[1], ST[2], ST[3]]) { const end = new THREE.Vector3(x, 3.9, -.3); const c = new THREE.QuadraticBezierCurve3(top, top.clone().lerp(end, .5).add(new THREE.Vector3(0, 4 + (ST[5] - x) * .12, -1.5)), end);
      const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(c.getPoints(80)), new THREE.LineDashedMaterial({ color: BLUE, dashSize: .3, gapSize: .2 })); l.computeLineDistances(); scene.add(l); }
  }
  

  // ---- the world: every station on its own floating island, with trees, and a busy sky ----
  { const SM = {}, sm = c => SM[c] ||= new THREE.MeshStandardMaterial({ color: c, roughness: .85, flatShading: true });
    const mesh = (geo, c, x, y, z, par = scene) => { const m = new THREE.Mesh(geo, typeof c === 'string' ? sm(c) : c); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; par.add(m); return m; };
    const keep = o => { o.traverse(k => { k.userData.keep = true; }); return o; };   // not part of the drawing (clouds, sky)
    const rockM = new THREE.MeshStandardMaterial({ color: '#d8ccb9', roughness: .95, flatShading: true }), earthM = new THREE.MeshStandardMaterial({ color: '#a7cf98', roughness: .9, flatShading: true });
    // islands: an irregular rounded outline (the station's floor sits on top, grass all round it), a band of soil, then a
    // craggy rock mass that narrows to a point, sand-coloured near the top and darker stone below
    const outline = (rx, rz, seed) => { const pts = []; for (let k = 0; k < 56; k++) { const a = k / 56 * Math.PI * 2;
        const n = 1 + .07 * Math.sin(a * 3 + seed) + .05 * Math.sin(a * 5 + seed * 2.3) + .03 * Math.sin(a * 9 + seed * 4.1);
        // a superellipse (squarish but soft) so the island still holds a rectangular floor
        const c = Math.cos(a), s2 = Math.sin(a), e = .55; pts.push([Math.sign(c) * Math.pow(Math.abs(c), e) * rx * n, Math.sign(s2) * Math.pow(Math.abs(s2), e) * rz * n]); } return pts; };
    const slab = (pts, y0, y1, mat) => { const sh = new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b)));
      const g = new THREE.ExtrudeGeometry(sh, { depth: y1 - y0, bevelEnabled: true, bevelThickness: .06, bevelSize: .08, bevelSegments: 2, curveSegments: 4 });
      g.rotateX(-Math.PI / 2); g.translate(0, y0, 0); return new THREE.Mesh(g, mat); };
    const underside = (pts, y0, depth, seed) => {   // rings shrinking towards a point, jittered: a loft
      const R = 7, N = pts.length, pos = [], col = [], idx = [], top = new THREE.Color('#e2d5bf'), bot = new THREE.Color('#8f8a86');
      for (let r = 0; r <= R; r++) { const t = r / R, sc = Math.pow(1 - t, .85) * (1 - t * .1) + .02, y = y0 - depth * Math.pow(t, .9);
        const ox = Math.sin(seed + r) * .35 * t, oz = Math.cos(seed * 1.7 + r) * .25 * t;
        for (let k = 0; k < N; k++) { const j = 1 + (r && r < R ? (rnd() - .5) * .22 : 0); pos.push(pts[k][0] * sc * j + ox, y + (r && r < R ? (rnd() - .5) * .25 : 0), -pts[k][1] * sc * j + oz); const c = top.clone().lerp(bot, Math.pow(t, .7)); col.push(c.r, c.g, c.b); } }
      for (let r = 0; r < R; r++) for (let k = 0; k < N; k++) { const a = r * N + k, b = r * N + (k + 1) % N, c = a + N, d = b + N; idx.push(a, c, b, b, c, d); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
      g.computeVertexNormals(); const ng = g.toNonIndexed(); ng.computeVertexNormals();
      return new THREE.Mesh(ng, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, flatShading: true })); };
    const soilM = new THREE.MeshStandardMaterial({ color: '#b48f6a', roughness: .95, flatShading: true });
    ST.forEach((x, i) => { const w = i ? 5.8 : 7.6, d = i ? 5.4 : 7.2, seed = i * 1.9 + .7;
      const pts = outline(w / 2 + .55, d / 2 + 1.05, seed);
      const turf = slab(pts, -.12, .1, earthM); turf.position.x = x; turf.castShadow = turf.receiveShadow = true; scene.add(turf);
      const soil = slab(pts.map(([a, b]) => [a * .985, b * .985]), -.55, -.12, soilM); soil.position.x = x; soil.castShadow = true; scene.add(soil);
      const rk = underside(pts.map(([a, b]) => [a * .96, b * .96]), -.55, 3.8 + (i % 3) * .9, seed); rk.position.x = x; rk.castShadow = true; scene.add(rk);
      // hanging roots under the lip, pebbles on the turf, a few stones drifting below
      for (let k = 0; k < 6; k++) { const q = pts[Math.floor(rnd() * pts.length)], len = .4 + rnd() * .8; const rt = mesh(new THREE.CylinderGeometry(.015, .03, len, 4), '#8a6b4f', x + q[0] * .9, -.6 - len / 2, -q[1] * .9); rt.rotation.z = (rnd() - .5) * .3; rt.castShadow = false; }
      for (let k = 0; k < 5; k++) { const q = pts[Math.floor(rnd() * pts.length)]; mesh(new THREE.IcosahedronGeometry(.08 + rnd() * .1, 0), rockM, x + q[0] * .86, .12, -q[1] * .86); }
      for (let k = 0; k < 3; k++) mesh(new THREE.IcosahedronGeometry(.25 + rnd() * .35, 0), rockM, x + (rnd() - .5) * w, -4 - rnd() * 2.5, (rnd() - .5) * d); });
    const tree = (x, z, y, s) => { mesh(new THREE.CylinderGeometry(.05 * s, .07 * s, .4 * s, 6), '#9b7b5b', x, y + .2 * s, z); if (rnd() < .5) mesh(new THREE.ConeGeometry(.32 * s, .95 * s, 7), '#5f9470', x, y + .8 * s, z); else mesh(new THREE.IcosahedronGeometry(.38 * s, 0), '#6aa37a', x, y + .72 * s, z); };
        ST.forEach((x, i) => { const w = i ? 2.9 : 3.8, d = i ? 2.7 : 3.6;
      for (let k = 0; k < (i ? 7 : 4); k++) tree(x - w + .3 + rnd() * (w * 2 - .6), -d + .25 + rnd() * .5, .12, .8 + rnd() * .5);
      for (let k = 0; k < 3; k++) tree(x + w - .3 - rnd() * .3, -d + 1 + rnd() * 2.2, .12, .6 + rnd() * .4);
    });
    // drones ferry crates and coins between islands, bobbing gently
    // dark ink body, blue rotors: they read against the white sky
    const drone = (x0, x1, y, z, cargo, ph) => { const g = new THREE.Group(); scene.add(g); mesh(new THREE.BoxGeometry(.5, .14, .5), '#1b2740', 0, 0, 0, g); mesh(new THREE.SphereGeometry(.06, 10, 8), BLUE, 0, .1, 0, g);
      for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { mesh(new THREE.BoxGeometry(.34, .04, .04), '#1b2740', a * .25, .02, b * .25, g).rotation.y = Math.PI / 4; mesh(new THREE.CylinderGeometry(.04, .04, .08, 8), '#1b2740', a * .4, .06, b * .4, g); mesh(new THREE.CylinderGeometry(.2, .2, .012, 20), BLUE, a * .4, .11, b * .4, g); }
      mesh(new THREE.CylinderGeometry(.006, .006, .5, 4), '#0b1533', 0, -.3, 0, g);
      if (cargo === 'coin') mesh(new THREE.CylinderGeometry(.2, .2, .06, 24), BLUE, 0, -.6, 0, g).rotation.x = Math.PI / 2; else mesh(new THREE.BoxGeometry(.4, .4, .4), '#ffffff', 0, -.72, 0, g);
      anims.push(t => { const u = (Math.sin(t * .18 + ph) + 1) / 2; g.position.set(x0 + (x1 - x0) * u, y + Math.sin(t * 1.3 + ph) * .08, z); g.rotation.y = Math.sin(t * .18 + ph) * .15; }); };
    drone(-14, -10, 3.4, 2.6, 'crate', 0); drone(-6, -2.5, 4.6, -2.2, 'crate', 2); drone(1.5, 5, 4.1, 2.8, 'coin', 4); drone(8.5, 12.5, 4.8, -2.4, 'coin', 1); drone(16, 19.5, 3.8, 2.5, 'coin', 3);
    // balloons drift up and down slowly; clouds drift along under the islands
    const balloon = (x, y, z, ph) => { const g = keep(new THREE.Group()); scene.add(g); mesh(new THREE.SphereGeometry(1, 20, 16), '#ffffff', 0, 0, 0, g).scale.set(1, 1.15, 1);
      for (let k = 0; k < 6; k++) mesh(new THREE.SphereGeometry(1.01, 20, 16, k / 6 * 6.28, .32), BLUE, 0, 0, 0, g).scale.set(1, 1.15, 1); mesh(new THREE.BoxGeometry(.4, .3, .4), '#c9a77a', 0, -1.7, 0, g);
      anims.push(t => g.position.set(x + Math.sin(t * .05 + ph) * .8, y + Math.sin(t * .23 + ph) * .35, z)); };
    balloon(6, 10.5, -7, 0); balloon(23, 8, -3, 2);
    const cm = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1 });
    for (let k = 0; k < 14; k++) { const c = keep(new THREE.Group()), s = k < 12 ? 1 : .75; for (let j = 0; j < 5; j++) { const m = new THREE.Mesh(new THREE.SphereGeometry((.7 + rnd() * .7) * s, 14, 10), cm); m.position.set((j * .9 - 2) * s, rnd() * .4 * s, (rnd() - .5) * .8 * s); m.scale.y = .6; c.add(m); }
      const x = -22 + rnd() * 48, y = k < 12 ? -3.5 - rnd() * 4 : 8.5 + rnd(), z = k < 12 ? -6 + rnd() * 14 : -7; scene.add(c); c.userData.keep = true; anims.push(t => c.position.set(-24 + (((x + 24) + t * .15) % 52), y, z)); }
    scene.traverse(o => { if (o.userData.keep) o.traverse(k => { k.userData.keep = true; }); });   // clouds and balloons stay solid, whole
  }

  // ---- light ----
  // warm late-afternoon light, but high and from the front left, so shadows stay short and sit under things
  scene.add(new THREE.HemisphereLight('#e4ecff', '#c9b9a3', .72));
  const sun = new THREE.DirectionalLight('#ffe8c8', 1.55); sun.position.set(-9, 30, 16); sun.castShadow = true;
  sun.shadow.mapSize.set(o.shadow, o.shadow); sun.shadow.radius = 5; sun.shadow.bias = -.0004;
  Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 30, bottom: -30, near: 1, far: 90 }); sun.target.position.set(2, 0, 0); scene.add(sun, sun.target);
  return { scene, ST };
}

export async function createFactory(app, el) {
  if (!el) return null;
  const stage = el.querySelector('[data-fx-stage]'), signsBox = el.querySelector('[data-fx-signs]'), sec = el.closest('section') || el;
  const items = JSON.parse(el.dataset.items || '[]');
  const T = { n: el.querySelector('[data-fx-n]'), t: el.querySelector('[data-fx-t]'), b: el.querySelector('[data-fx-b]') };
  const bars = [...el.querySelectorAll('.fx-steps li')];
  let R;
  try { R = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch (e) { el.classList.add('fx-nogl'); return null; }
  R.outputEncoding = THREE.sRGBEncoding; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  R.setClearColor('#000000', 0);   // the sky is the section's own gradient (style.css .fx)
  stage.appendChild(R.domElement);
  await document.fonts.ready;   // the signs painted on the parts use the site's fonts
  const anims = [];
  const { scene, ST } = await buildScene({ model: el.dataset.model, shadow: app.quality === 'low' ? 1024 : 2048 }, anims);
  // the finished world is a soft cool grey, never page-white, so it stands off the white page (the drawing stays paper)
  scene.traverse(o => { if (!o.isMesh || o.userData.keep) return; (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => {
    if (m && m.color && !m.map && m.isMeshStandardMaterial && m.color.r > .88 && m.color.g > .88 && m.color.b > .88) m.color.set('#d6dce6'); }); });

  // ---- the camera: one fixed isometric direction; each stop is a framing (which part of the world fills which part
  // of the stage); scrolling glides from one framing to the next ----
  const DIR = new THREE.Vector3(-14, 17, 24).normalize(), LOOK = new THREE.Vector3(2, 0, 0);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, -200, 400);
  cam.position.copy(LOOK).addScaledVector(DIR, 60); cam.lookAt(LOOK); cam.updateMatrixWorld();
  const inv = cam.matrixWorldInverse.clone();
  const box = (x0, x1, z0, z1, y1) => { const p = []; for (const x of [x0, x1]) for (const z of [z0, z1]) for (const y of [0, y1]) p.push(new THREE.Vector3(x, y, z)); return p; };
  const HT = [3, 4.6, 4.2, 3.6, 4.3, 8.4];   // how tall each station is (for its framing and its sign)
  const SETS = [box(ST[0] - 3.9, ST[5] + 3.2, -3.6, 3.6, 2).concat([new THREE.Vector3(ST[5], 8.8, -.5), new THREE.Vector3(ST[0], -5, 0), new THREE.Vector3(ST[3], -6, 0)]),
    ...ST.map((x, i) => box(x - (i ? 3 : 3.9), x + 3, -3, 3, HT[i] + .5))];
  const STOPS = [1, 2, 3, 4, 5, 6, 0];   // opens close on station 01 (already built), each station in turn, then out to the whole line
  const frame = (pts, rect, aspect) => {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; const v = new THREE.Vector3();
    for (const p of pts) { v.copy(p).applyMatrix4(inv); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); }
    const [l, r, b, t] = rect, hh = Math.max((y1 - y0) / ((t - b) * 2), (x1 - x0) / ((r - l) * 2 * aspect));
    return [(x0 + x1) / 2 - (l + r) * hh * aspect, (y0 + y1) / 2 - (b + t) * hh, hh];   // left, bottom, half-height
  };
  let W = 0, H = 0, frames = [];
  // the model is framed into the space the copy leaves free, measured, so at any window size nothing sits under the words
  const copyEl = el.querySelector('.fx-copy'); let CRo = { l: 0, r: 0, t: 0, b: 0 }, CRs = CRo;
  const fit = () => {
    const r = stage.getBoundingClientRect(); W = r.width; H = r.height; if (!W || !H) return;
    R.setPixelRatio(Math.min(devicePixelRatio || 1, app.quality === 'low' ? 1 : 1.5)); R.setSize(W, H, false);
    // the copy as it stands at the overview (headline and lede) and at a station (headline and card)
    const box = sel => { let a = null; for (const e of copyEl.querySelectorAll(sel)) { const q = e.getBoundingClientRect(); if (!q.width) continue; a = a ? { l: Math.min(a.l, q.left), r: Math.max(a.r, q.right), t: Math.min(a.t, q.top), b: Math.max(a.b, q.bottom) } : { l: q.left, r: q.right, t: q.top, b: q.bottom }; }
      return { l: a.l - r.left - 14, r: a.r - r.left + 14, t: a.t - r.top - 14, b: a.b - r.top + 14 }; };
    CRo = box('.eyebrow, h2, .lede'); CRs = box('.eyebrow, h2, .fx-card');
    const place = (C, over) => { const l = C.r / W + .015, top = Math.max(.15, 1 - C.b / H - .02);
      return { beside: over ? [l, .98, .06, .86] : [l, .97, .08, .84], below: over ? [.03, .97, .04, top] : [.05, .95, .05, top], side: (W - C.r) / W }; };
    // each framing takes whichever placement, beside the copy or below it, shows the model larger
    frames = SETS.map((pts, i) => { const P = place(i ? CRs : CRo, !i), a = frame(pts, P.beside, W / H), b = frame(pts, P.below, W / H);
      return P.side < .3 ? b : a[2] <= b[2] ? a : b; });
  };
  if (window.ResizeObserver) new ResizeObserver(() => fit()).observe(copyEl);
  fit(); addEventListener('resize', fit);

  // ---- signs: one per station, pinned above it ----
  const ANCH = ST.map((x, i) => new THREE.Vector3(x, HT[i] + .1, i === 5 ? -.5 : 0));
  const ANCH_LOW = ST.map(x => new THREE.Vector3(x, -1.2, 2.2));   // under the island's front edge: the overview hangs every other sign here
  const signs = items.map((it, i) => { const d = document.createElement('div'); d.className = 'fx-sign'; d.innerHTML = `<i>0${i + 1}</i><b></b>`; d.querySelector('b').textContent = it.sign || it.title; signsBox.appendChild(d); return d; });

  // ---- the line is drawn into being: a clean straight wipe moves side to side with the scroll. Every surface right of it is
  // still paper with ink lines (a line drawing); left of it, the finished world; a thin blue seam marks the cut ----
  R.localClippingEnabled = true;
  const uCut = { value: 1e4 }, cutPlane = new THREE.Plane(new THREE.Vector3(1, 0, 0), 0);
  const inkM = new THREE.LineBasicMaterial({ color: '#0b1533', transparent: true, opacity: .5, clippingPlanes: [cutPlane] });
  const patched = new Set(), hulls = [];
  const patch = m => { if (!m || patched.has(m)) return; patched.add(m);
    m.onBeforeCompile = sh => { sh.uniforms.uCut = uCut;
      sh.vertexShader = 'varying float vWX;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
        vec4 cutP = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          cutP = instanceMatrix * cutP;
        #endif
        vWX = (modelMatrix * cutP).x;`);
      const only = m.userData.cut === 'built' ? 'if (vWX > uCut) discard;' : m.userData.cut === 'drawn' ? 'if (vWX < uCut) discard;' : '';
      sh.fragmentShader = 'uniform float uCut; varying float vWX;\n' + sh.fragmentShader.replace(/}\s*$/, `
        ${only}
        float seam = 1.0 - smoothstep(0.0, 0.05, abs(vWX - uCut));
        if (vWX > uCut) {   // paper
          gl_FragColor = vec4(0.965, 0.973, 0.988, gl_FragColor.a);   // keeps its own alpha: glass stays see-through on paper too
          // (shapes without edge lines get an ink outline from their hull, below)
        }
        gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.024, 0.341, 1.0), seam);
      }`); };
    if (m.userData.cut) m.customProgramCacheKey = () => 'cut-' + m.userData.cut;
    m.needsUpdate = true; };
  scene.traverse(o => { if (o.isMesh && o.userData.keep) o.material = Array.isArray(o.material) ? o.material.map(m => m.clone()) : o.material.clone(); });   // the sky stays out of it
  scene.traverse(o => { if (!o.isMesh || o.userData.keep || !o.visible) return;
    (Array.isArray(o.material) ? o.material : [o.material]).forEach(patch);
    if (o.isInstancedMesh) hulls.push(o);
    else if (!o.children.some(k => k.isLineSegments)) o.add(new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry, 32), inkM)); });   // ink, only on the drawn side
  // pieces drawn many times over (one instanced mesh) can't carry edge lines of their own: one set of the piece's
  // edges is drawn per piece, from the same instance matrices, so the lines move with the coins (drawn side only)
  const edgeLinesM = new THREE.ShaderMaterial({ uniforms: { uCut }, transparent: true,
    vertexShader: 'attribute mat4 iM; varying float vWX; void main() { vec4 wp = modelMatrix * iM * vec4(position, 1.0); vWX = wp.x; gl_Position = projectionMatrix * viewMatrix * wp; }',
    fragmentShader: 'uniform float uCut; varying float vWX; void main() { if (vWX < uCut) discard; gl_FragColor = vec4(0.043, 0.082, 0.2, 0.55); }' });
  for (const o of hulls) {   // coins, carbon granules, crushed rock: each piece outlined along its own edges
    const e = new THREE.EdgesGeometry(o.geometry, 32), g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', e.attributes.position); g.setAttribute('iM', o.instanceMatrix); g.instanceCount = o.count;
    const l = new THREE.LineSegments(g, edgeLinesM); l.frustumCulled = false; o.add(l); }
  // where the cut stands at each stop: station 01 built from the start, each next station drawn in as the camera moves to it
  const CUT = [ST[0] + 4.2, ST[1] + 3.6, ST[2] + 3.6, ST[3] + 3.6, ST[4] + 3.6, ST[5] + 4, ST[5] + 16];
  let cutShown = NaN;
  let seen = false, p = 0, shown = -1;
  const t0 = performance.now();
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; }, { threshold: 0 }).observe(el);
  const v = new THREE.Vector3();
  const api = { get p() { return p; }, scene };
  window.__factory = api;   // for stills and QA
  app.add((t, dt) => {
    if (!seen || !W) return;
    // scroll → a place along the stops, gliding straight through each one
    const sr = sec.getBoundingClientRect(), span = Math.max(1, sr.height - innerHeight);
    const want = Math.max(0, Math.min(1, -sr.top / span)) * (STOPS.length - 1);
    p = app.reduced ? want : p + (want - p) * Math.min(1, dt * 7);
    const i = Math.min(STOPS.length - 2, Math.floor(p)), e = Math.min(1, Math.max(0, p - i));   // no rest at a stop: the camera keeps moving with the scroll
    const A = frames[STOPS[i]], B = frames[STOPS[i + 1]];
    const L = A[0] + (B[0] - A[0]) * e, Bt = A[1] + (B[1] - A[1]) * e, hh = A[2] + (B[2] - A[2]) * e;
    cam.left = L; cam.right = L + hh * 2 * W / H; cam.bottom = Bt; cam.top = Bt + hh * 2; cam.updateProjectionMatrix();
    const at = STOPS[e < .5 ? i : i + 1];   // 0: the whole line · 1–6: a station
    if (at !== shown) {
      shown = at; el.classList.toggle('at-station', at > 0);
      signs.forEach((s, k) => { s.classList.toggle('on', k === at - 1); s.classList.toggle('dim', at > 0 && k !== at - 1); });
      bars.forEach((b, k) => b.classList.toggle('on', k === at - 1));
      if (at > 0) { const it = items[at - 1]; T.n.textContent = `0${at} / 0${items.length}`; T.t.textContent = it.title; T.b.textContent = it.body; }
    }
    // the cut glides with the camera between stops
    const cx = CUT[i] + (CUT[i + 1] - CUT[i]) * e;
    if (cx !== cutShown) { cutShown = cx; uCut.value = cx; cutPlane.constant = -cx; }
    const time = app.reduced ? 0 : (performance.now() - t0) / 1000;
    for (const a of anims) a(time);
    R.render(scene, cam);
    const boxes = [];
    for (let k = 0; k < signs.length; k++) {
      const low = at === 0 && (k === 1 || k === 3); signs[k].classList.toggle('low', low);   // 02 and 04 hang below; 06 stands on the tall tower
      v.copy(low ? ANCH_LOW[k] : ANCH[k]).project(cam); const ax = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H;
      const hw = signs[k].offsetWidth / 2 + 10, x = ax < -60 || ax > W + 60 ? ax : Math.min(W - hw, Math.max(hw, ax));   // kept inside the screen
      signs[k].style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      // a sign never sits on the copy: its box (centred on x, standing above y) is checked against the copy's
      const sw = signs[k].offsetWidth, sh = signs[k].offsetHeight, l = x - sw / 2, t = low ? y + 16 : y - 56;
      const C = at > 0 ? CRs : CRo, onCopy = l < C.r && l + sw > C.l && t < C.b && t + sh > C.t;
      let onSign = false; for (let j = 0; j < k; j++) { const q = boxes[j]; if (q && l < q[2] && l + sw > q[0] && t < q[3] && t + sh > q[1]) onSign = true; }   // nor on another sign
      const hide = onCopy || onSign || signs[k].classList.contains('dim'); boxes[k] = hide ? null : [l - 4, t - 4, l + sw + 4, t + sh + 4];
      signs[k].style.visibility = onCopy || onSign || x < -60 || x > W + 60 || y < -60 || y > H + 60 ? 'hidden' : '';
    }
  }, 72);
  return api;
}
