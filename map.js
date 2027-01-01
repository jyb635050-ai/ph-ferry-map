/* Cartoon map engine.
   #base (land, scenery) and #net (every route) are oversized snapshots: while the view moves they are only shifted and scaled by the compositor.
   A new #base is prepared on a hidden twin canvas, a slice per frame, and swapped in when ready, so no single frame has to do the whole job. #live holds the few things that really animate. Frosted glass is a tiny blurred copy of #base. */
window.FerryMap = (() => {
  const D = window.FERRY, G = window.GEO, TAU = Math.PI * 2;
  const $ = s => document.querySelector(s), live = $('#live'), L = live.getContext('2d');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const COL = { fast: '#ff5d4a', roro: '#2c6be0', night: '#7a4fe0', bangka: '#ff9d2e', land: '#8a5b34' };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
  const my = lat => -Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)) * 180 / Math.PI;
  let W = 1, H = 1, dpr = 1, res = 1, MW = 2, MH = 2, MINK = 30, handlers = {};
  const MAXK = 2600, v = { x: 122.5, y: my(10.5), k: 60 }, vel = { x: 0, y: 0 };
  let zoomTo = null, fly = null;
  const st = { lang: 'zh', active: null, focus: null, hotRoute: null, hotPort: null, types: new Set(['fast', 'roro', 'night', 'bangka']), company: null, land: [], pad: { l: 0, r: 0, t: 0, b: 0 } };

  const layer = id => { const cv = $(id); return { cv, c: cv.getContext('2d'), x: 0, y: 0, k: 1, dirty: true, tx: 0, ty: 0, r: 1 }; };
  let base = layer('#base'), spare = layer('#base2'), job = null; const net = layer('#net');

  /* geometry: one path per island with its bounds, so off-screen islands cost nothing */
  const ring = f => {
    const n = f.length / 2, p = new Path2D(), X = i => f[(i % n) * 2], ys = []; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (let i = 0; i < n; i++) { const y = my(f[i * 2 + 1]), x = f[i * 2]; ys.push(y); if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const Y = i => ys[i % n];
    p.moveTo((X(0) + X(n - 1)) / 2, (Y(0) + Y(n - 1)) / 2);
    for (let i = 0; i < n; i++) p.quadraticCurveTo(X(i), Y(i), (X(i) + X(i + 1)) / 2, (Y(i) + Y(i + 1)) / 2);
    p.closePath(); return { p, x0, x1, y0, y1 };
  };
  const LAND = G.land.map(ring), NEAR = G.near.map(ring);
  const on = (set, x, y) => set.some(r => x > r.x0 && x < r.x1 && y > r.y0 && y < r.y1 && L.isPointInPath(r.p, x, y));

  const ports = Object.entries(D.ports).map(([id, p]) => ({ id, en: p[0], zh: p[1], x: G.ports[id][0], y: my(G.ports[id][1]), deg: 0, s: 1, a: 1, la: 0, ox: 0, oy: 0, side: 0, want: null, pr: 0, z: 0, shy: false }));
  const P = Object.fromEntries(ports.map(p => [p.id, p]));
  const chaikin = q => { const o = [q[0]]; for (let i = 0; i < q.length - 1; i++) { const [a, b] = q[i], [c, d] = q[i + 1]; if (i) o.push([a * .75 + c * .25, b * .75 + d * .25]); if (i < q.length - 2) o.push([a * .25 + c * .75, b * .25 + d * .75]); } o.push(q[q.length - 1]); return o; };
  const routes = D.routes.map((r, i) => {
    const raw = G.paths[r.a + '-' + r.b]; let q = [];
    for (let j = 1; j < raw.length; j += 2) q.push([raw[j], my(raw[j + 1])]);
    if (q.length === 2) { const [a, b] = q, dx = b[0] - a[0], dy = b[1] - a[1]; q = [a, [(a[0] + b[0]) / 2 - dy * .08, (a[1] + b[1]) / 2 + dx * .08], b]; }
    for (let j = 0; j < 3; j++) q = chaikin(q);
    const len = [0]; for (let j = 1; j < q.length; j++) len.push(len[j - 1] + Math.hypot(q[j][0] - q[j - 1][0], q[j][1] - q[j - 1][1]));
    const path = new Path2D(); q.forEach((p, j) => j ? path.lineTo(p[0], p[1]) : path.moveTo(p[0], p[1]));
    P[r.a].deg++; P[r.b].deg++;
    const xs = q.map(p => p[0]), ys = q.map(p => p[1]);
    return { i, r, q, len, total: len[len.length - 1], path, h: 0, sa: 0, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], phase: (i * .381966) % 1, types: [...new Set(r.ops.map(o => o.v))] };
  });
  /* busy ports come first: a smaller port waits until there is room for its pin, so zooming in keeps revealing more of them */
  routes.forEach(r => { r.chk = r.r.ops.every(o => o.chk); if (!r.chk) { P[r.r.a].ok = (P[r.r.a].ok || 0) + 1; P[r.r.b].ok = (P[r.r.b].ok || 0) + 1; } });
  const rank = p => (p.ok || 0) + p.deg * .3;
  [...ports].sort((a, b) => rank(b) - rank(a)).forEach((p, i, l) => { for (let j = 0; j < i; j++) { const d = Math.hypot(p.x - l[j].x, p.y - l[j].y); p.z = Math.max(p.z, Math.min(700, 21 / (d || .001))); } });
  const landLinks = {}; (D.land || []).forEach(l => landLinks[l[0] + '-' + l[1]] = l);
  const at = (r, t) => {
    const d = t * r.total; let a = 0, b = r.len.length - 1;
    while (b - a > 1) { const m = (a + b) >> 1; r.len[m] <= d ? a = m : b = m; }
    const u = (d - r.len[a]) / ((r.len[b] - r.len[a]) || 1), p = r.q[a], q = r.q[b];
    return [lerp(p[0], q[0], u), lerp(p[1], q[1], u), q[0] - p[0], q[1] - p[1]];
  };


  /* sprites: SVG turned into bitmaps once, in halving sizes, so drawing one is a plain copy */
  const IMG = {}, canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
  /* they share one sheet, so the GPU can copy hundreds in a single batch */
  const SHEET = canvas(2048, 2048), shc = SHEET.getContext('2d'); let shx = 0, shy = 0, shh = 0;
  const slot = (w, h) => { if (shx + w + 4 > 2048) { shx = 0; shy += shh; shh = 0; } const s = { im: SHEET, x: shx + 2, y: shy + 2, w, h }; shx += w + 4; shh = Math.max(shh, h + 4); return s; };
  const mips = (w, h, top, paint, own) => {
    const m = [];
    for (let s = top; s >= 12; s /= 2) { const pw = Math.ceil(s), ph = Math.max(1, Math.ceil(s * h / w)), o = own ? { im: canvas(pw, ph), x: 0, y: 0, w: pw, h: ph } : slot(pw, ph), x = own ? o.im.getContext('2d') : shc; x.save(); x.translate(o.x, o.y); x.beginPath(); x.rect(0, 0, pw, ph); x.clip(); x.scale(pw / w, ph / h); paint(x); x.restore(); m.push(o); }
    return { m, q: h / w };
  };
  const TOP = { cloud: 512, tree: 64, fast: 192, roro: 192, night: 192, bangka: 192, whale: 192, turtle: 192, surf: 192, palm: 160, jeepney: 160 };
  for (const [k, [w, h, svg]] of Object.entries(window.SPRITES)) { const im = new Image(); im.onload = () => { IMG[k] = mips(w, h, TOP[k] || 320, x => x.drawImage(im, 0, 0, w, h)); base.dirty = true; }; im.src = 'data:image/svg+xml,' + encodeURIComponent(svg); }
  const oval = col => mips(100, 20, 192, x => { x.fillStyle = col; x.beginPath(); x.ellipse(50, 10, 49, 9, 0, 0, TAU); x.fill(); });
  IMG.wake = oval('rgba(255,255,255,.75)'); IMG.shade = oval('#0a4a70');
  IMG.wavelet = mips(24, 10, 96, x => { x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = 2; x.lineCap = 'round'; x.beginPath(); x.moveTo(2.4, 7); x.quadraticCurveTo(7.2, 2.2, 12, 7); x.quadraticCurveTo(16.8, 2.2, 21.6, 7); x.stroke(); });
  const pin = col => mips(40, 40, 96, x => { const dot = (X, Y, r, c) => { x.fillStyle = c; x.beginPath(); x.arc(X, Y, r, 0, TAU); x.fill(); }; dot(20, 22.4, 16, 'rgba(10,60,95,.28)'); dot(20, 20, 16, '#fff'); dot(20, 20, 9.8, col); dot(17.3, 17, 2.8, '#fff'); });
  IMG.pin = pin('#12324a'); IMG.pinHot = pin('#ff5d4a'); IMG.pinOff = pin('#9aa9b3');
  const pick = (s, px) => { const m = s.m; let i = m.length - 1; while (i && m[i].w < px) i--; return m[i]; };
  const blit = (c, s, x, y, w, h) => c.drawImage(s.im, s.x, s.y, s.w, s.h, x, y, w, h);
  const draw = (c, k, x, y, w, flip, rot = 0) => {
    const s = IMG[k]; if (!s) return; const h = w * s.q, im = pick(s, w * dpr * .9);
    if (!flip && !rot) return blit(c, im, x - w / 2, y - h, w, h);
    const a = Math.cos(rot) * dpr, b = Math.sin(rot) * dpr, f = flip ? -1 : 1;
    c.setTransform(a * f, b * f, -b, a, x * dpr, y * dpr); blit(c, im, -w / 2, -h, w, h); c.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  /* scenery */
  const rnd = (s => () => (s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9e3779b9 | 0, ((s ^ s >>> 13) >>> 0) / 4294967296))(77);
  const trees = [], waves = [];
  for (let i = 0; i < 9000 && trees.length < 1500; i++) { const x = 117 + rnd() * 9.8, y = lerp(my(18.7), my(5), rnd()); if (on(LAND, x, y) && on(LAND, x + .02, y + .02) && on(LAND, x - .02, y)) trees.push({ x, y, r: trees.length % 97 / 97, s: .75 + rnd() * .5 }); }
  for (let i = 0; i < 900; i++) { const x = 114 + rnd() * 16, y = lerp(my(22.5), my(2), rnd()); if (![[0, 0], [.12, 0], [-.12, 0], [0, .1], [0, -.1]].some(o => on(LAND, x + o[0], y + o[1]) || on(NEAR, x + o[0], y + o[1]))) waves.push({ x, y, r: i / 900, p: rnd() * TAU }); }
  trees.sort((a, b) => a.y - b.y);
  const props = [['volcano', 123.685, 13.257, .62], ['volcano', 121.0, 14.01, .34], ['mountain', 120.95, 16.7, .9], ['mountain', 121.7, 17.4, .8], ['mountain', 121.05, 13.0, .5], ['hills', 124.17, 9.79, .42], ['volcano', 123.13, 10.41, .46], ['mountain', 125.27, 7.0, .7], ['mountain', 124.6, 7.9, .7], ['volcano', 124.72, 9.17, .13], ['karst', 119.45, 11.08, .26], ['karst', 120.2, 12.1, .2], ['palm', 121.925, 11.968, .05], ['jeepney', 121.12, 14.72, .42], ['mountain', 122.3, 11.2, .5], ['mountain', 118.6, 9.75, .3], ['mountain', 125.0, 11.7, .5], ['palm', 123.6, 9.19, .09], ['palm', 126.05, 9.87, .1], ['palm', 122.55, 12.41, .13]];
  const swim = [['whale', 123.62, 9.3, .34], ['turtle', 123.05, 8.95, .22], ['surf', 126.42, 9.75, .16], ['whale', 119.6, 8.2, .6], ['turtle', 120.65, 11.4, .28], ['whale', 124.75, 14.6, .55]];
  const clouds = Array.from({ length: 4 }, (_, i) => ({ x: 116 + i * 3.25, y: my(6 + (i * 5.3) % 12), s: 1 + (i % 3) * .35, v: .018 + (i % 4) * .006 }));
  const isles = [['巴丹群岛', 'Batanes', 122.25, 20.6, 40], ['巴布延群岛', 'Babuyan Islands', 122.2, 19.2, 40], ['波利略岛', 'Polillo', 121.93, 14.83, 150], ['巴西兰岛', 'Basilan', 122.0, 6.55, 130], ['塔威塔威', 'Tawi-Tawi', 120.0, 5.2, 90], ['霍洛岛', 'Jolo', 121.15, 5.95, 130], ['吕宋岛', 'Luzon', 121.3, 15.7, 20], ['棉兰老岛', 'Mindanao', 125.1, 7.6, 20], ['巴拉望岛', 'Palawan', 118.55, 9.55, 30], ['民都洛岛', 'Mindoro', 121.1, 12.85, 45], ['班乃岛', 'Panay', 122.5, 11.15, 45], ['内格罗斯岛', 'Negros', 122.9, 10.1, 75], ['宿务岛', 'Cebu', 123.72, 10.62, 160], ['薄荷岛', 'Bohol', 124.17, 9.76, 130], ['莱特岛', 'Leyte', 124.82, 10.92, 120], ['萨马岛', 'Samar', 125.05, 11.9, 45], ['马斯巴特岛', 'Masbate', 123.6, 12.2, 130], ['马林杜克岛', 'Marinduque', 121.97, 13.38, 110], ['锡布延岛', 'Sibuyan', 122.57, 12.4, 160], ['塔布拉斯岛', 'Tablas', 122.06, 12.4, 160], ['卡坦端内斯岛', 'Catanduanes', 124.24, 13.8, 95], ['锡亚高岛', 'Siargao', 126.06, 9.89, 150], ['锡基霍尔岛', 'Siquijor', 123.58, 9.185, 220], ['甘米银岛', 'Camiguin', 124.73, 9.165, 260], ['吉马拉斯岛', 'Guimaras', 122.62, 10.57, 170], ['布桑加岛', 'Busuanga', 120.08, 12.13, 150], ['迪纳加特群岛', 'Dinagat', 125.6, 10.17, 130], ['长滩岛', 'Boracay', 121.927, 11.975, 700], ['班塔延岛', 'Bantayan', 123.75, 11.2, 300], ['巴西兰岛', 'Basilan', 122.03, 6.57, 130], ['卡莫特斯群岛', 'Camotes', 124.37, 10.68, 260], ['霍洛岛', 'Jolo', 121.15, 5.97, 170]].map(i => ({ zh: i[0], en: i[1], x: i[2], y: my(i[3]), k: i[4] }));
  isles.push({ zh: '马来西亚 · 沙巴', en: 'Sabah, Malaysia', x: 117.4, y: my(5.55), k: 40, dim: 1 });
  const seas = [['苏禄海', 'Sulu Sea', 119.9, 8.7], ['菲律宾海', 'Philippine Sea', 126.2, 13.5], ['米沙鄢海', 'Visayan Sea', 123.5, 11.45], ['保和海', 'Bohol Sea', 124.1, 8.95], ['南海', 'South China Sea', 118.6, 13.6], ['西里伯斯海', 'Celebes Sea', 123.2, 5.3]].map(i => ({ zh: i[0], en: i[1], x: i[2], y: my(i[3]) }));


  props.forEach(p => p[2] = my(p[2])); swim.forEach(p => p[2] = my(p[2]));

  const sx = x => (x - v.x) * v.k + W / 2, sy = y => (y - v.y) * v.k + H / 2;
  const FONT = (w, s) => `${w} ${s}px Fredoka,"Yuanti SC","PingFang SC","Microsoft YaHei",sans-serif`;
  const inside = (x, y, m) => x > -m && y > -m && x < W + m && y < H + m;

  /* ---- snapshots ---- */
  const begin = l => { l.x = v.x; l.y = v.y; l.k = v.k; l.dirty = false; l.s = ''; const c = l.c; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.setLineDash([]); c.clearRect(0, 0, l.cv.width, l.cv.height); c.lineCap = c.lineJoin = 'round'; const m = 60 / v.k; return { x0: v.x - MW / 2 / v.k - m, x1: v.x + MW / 2 / v.k + m, y0: v.y - MH / 2 / v.k - m, y1: v.y + MH / 2 / v.k + m }; };
  const world = (c, w, h, o = v, q = dpr) => c.setTransform(q * o.k, 0, 0, q * o.k, q * (w / 2 - o.x * o.k), q * (h / 2 - o.y * o.k));

  function* paintBase(l) {
    const b = begin(l), c = l.c, k = l.k, z = clamp(Math.log2(k / 45), 0, 5), sets = [];
    for (const set of [NEAR, LAND]) { const p = new Path2D(); let n = 0; for (const r of set) if (r.x1 > b.x0 && r.x0 < b.x1 && r.y1 > b.y0 && r.y0 < b.y1) { p.addPath(r.p); n++; } if (n) sets.push([p, set === NEAR]); }
    for (const [p, near] of sets) {
      world(c, MW, MH, l, res);
      for (const [w, col] of [[26 + z * 9, 'rgba(255,255,255,.16)'], [15 + z * 6, 'rgba(255,255,255,.24)']]) { c.lineWidth = w / k; c.strokeStyle = col; c.stroke(p); }
      yield;
      const d = 2.5 + z * 1.1; c.save(); c.translate(0, d / k); c.lineWidth = (3 + z * 1.6) / k; c.strokeStyle = c.fillStyle = near ? '#a9b9b4' : '#c79a5c'; c.stroke(p); c.fill(p); c.restore();
      c.lineWidth = (3 + z * 1.6) / k; c.strokeStyle = near ? '#d6dfd8' : '#ffe7b3'; c.stroke(p);
      c.fillStyle = near ? '#c3d2c4' : '#9fdc8b'; c.fill(p);
      yield;
      if (!near) { c.save(); c.clip(p); c.translate(0, (4 + z * 2) / k); c.lineWidth = (4 + z * 2.4) / k; c.strokeStyle = '#b9ea9f'; c.stroke(p); c.restore(); yield; }
    }
    c.setTransform(res, 0, 0, res, 0, 0);
    const X = x => (x - l.x) * k + MW / 2, Y = y => (y - l.y) * k + MH / 2, ts = clamp(k * .075, 6, 26), show = clamp((k - 38) / 260, .06, 1);
    for (const t of trees) if (t.r < show && t.x > b.x0 && t.x < b.x1 && t.y > b.y0 && t.y < b.y1) draw(c, 'tree', X(t.x), Y(t.y), ts * t.s);
    for (const [n, x, y, s] of props) { const w = clamp(s * k, 0, 150), m = 100 / k; if (w > 11 && x > b.x0 - m && x < b.x1 + m && y > b.y0 - m && y < b.y1 + m) draw(c, n, X(x), Y(y) + w * .25, w); }
  }
  function workBase(all) {
    job ??= paintBase(spare); let done; do done = job.next().done; while (all && !done);
    if (!done) return; job = null; const old = base; base = spare; spare = old; place(base); base.cv.style.visibility = 'visible'; spare.cv.style.visibility = 'hidden'; blurMini();
  }
  const visible = r => r.types.some(t => st.types.has(t)) && (!st.company || r.r.ops.some(o => o.c === st.company));
  const mainType = r => { const o = r.r.ops.find(o => (!st.company || o.c === st.company) && st.types.has(o.v)); return o ? o.v : r.types[0]; };
  const colour = r => st.company ? D.companies[st.company][1] : COL[mainType(r)];
  const thin = () => clamp(1.7 + Math.log2(v.k / 45) * .55, 1.6, 4);
  const seen = (r, b) => r.box[2] > b.x0 && r.box[0] < b.x1 && r.box[3] > b.y0 && r.box[1] < b.y1;
  function drawNet() {
    const b = begin(net), c = net.c, k = v.k, t = thin(), dots = [1 / k, 6 / k]; world(c, MW, MH, net, res);
    for (const r of routes) {
      if (!visible(r) || !seen(r, b) || P[r.r.a].z > k && P[r.r.b].z > k) continue;
      c.globalAlpha = r.chk ? .4 : .5; c.setLineDash(r.chk ? dots : []); c.lineWidth = t * .8 / k; c.strokeStyle = colour(r); c.stroke(r.path);
    }
  }
  const place = l => {
    l.r = v.k / l.k; l.tx = W / 2 + (l.x - v.x) * v.k - MW * l.r / 2; l.ty = H / 2 + (l.y - v.y) * v.k - MH * l.r / 2;
    if (l.r === 1) { l.tx = Math.round(l.tx * dpr) / dpr; l.ty = Math.round(l.ty * dpr) / dpr; }
    const s = `translate3d(${l.tx}px,${l.ty}px,0) scale(${l.r})`; if (s !== l.s) l.cv.style.transform = l.s = s;
  };
  /* 3 = a gap would show, 2 = getting close, 1 = could be sharper or better centred (done at rest), 0 = fine */
  const stale = l => {
    if (l.dirty) return 3; const r = v.k / l.k, o = Math.max(Math.abs(l.x - v.x) * v.k + (W - MW * r) / 2, Math.abs(l.y - v.y) * v.k + (H - MH * r) / 2);
    if (r > 1.7 || o > -4) return 3; if (r > 1.2 || r < .87 || o > -70) return 2;
    return r !== 1 || Math.abs(l.x - v.x) * v.k > MW * .06 || Math.abs(l.y - v.y) * v.k > MH * .06 ? 1 : 0;
  };

  /* ---- frosted glass ---- */
  const mini = canvas(1, 1), mc = mini.getContext('2d'), tiny = canvas(1, 1), tc = tiny.getContext('2d'), glass = new Map(), Q = 8; let frosty = true;
  function blurMini() {
    mc.setTransform(1, 0, 0, 1, 0, 0); mc.clearRect(0, 0, mini.width, mini.height); mc.imageSmoothingQuality = tc.imageSmoothingQuality = 'high'; mc.drawImage(base.cv, 0, 0, mini.width, mini.height);
    tc.clearRect(0, 0, tiny.width, tiny.height); if ('filter' in tc) tc.filter = 'saturate(1.5)'; tc.drawImage(mini, 0, 0, tiny.width, tiny.height);
    mc.clearRect(0, 0, mini.width, mini.height); mc.drawImage(tiny, 0, 0, mini.width, mini.height); frosty = true;
  }
  /* tell the engine where a glass element sits; it paints the blurred map behind it */
  function setGlass(el, x, y, w, h) {
    let g = glass.get(el); if (!g) { const cv = document.createElement('canvas'); cv.className = 'frost'; g = { cv, c: cv.getContext('2d', { alpha: false }) }; glass.set(el, g); }
    if (g.cv.parentNode !== el) el.prepend(g.cv);
    const cw = Math.max(1, Math.ceil(w / Q)), ch = Math.max(1, Math.ceil(h / Q)); if (g.cv.width !== cw || g.cv.height !== ch) { g.cv.width = cw; g.cv.height = ch; }
    g.x = x; g.y = y; g.w = w; g.h = h; paintGlass(g);
  }
  function paintGlass(g) {
    const c = g.c, qx = g.cv.width / g.w, qy = g.cv.height / g.h; if (!g.w) return; c.setTransform(qx, 0, 0, qy, -g.x * qx, -g.y * qy);
    let f = c.createLinearGradient(0, 0, 0, H); f.addColorStop(0, '#8ce4f8'); f.addColorStop(1, '#52c0ea'); c.fillStyle = f; c.fillRect(g.x, g.y, g.w, g.h);
    c.drawImage(mini, base.tx, base.ty, MW * base.r, MH * base.r);
    f = c.createLinearGradient(g.x, g.y, g.x + g.w * .35, g.y + g.h); f.addColorStop(0, 'rgba(255,255,255,.8)'); f.addColorStop(1, 'rgba(255,255,255,.6)'); c.fillStyle = f; c.fillRect(g.x, g.y, g.w, g.h);
  }

  /* ---- text, drawn once per string ---- */
  let text = {};
  const pill = (s, size, main) => text[s + size + main] ??= (() => { const f = FONT(main ? 600 : 500, size); L.font = f; const w = Math.ceil(L.measureText(s).width) + 14, h = size + 9, cv = canvas((w + 2) * dpr, (h + 2) * dpr), c = cv.getContext('2d'); c.scale(dpr, dpr); c.fillStyle = main ? '#d94331' : 'rgba(255,255,255,.93)'; c.beginPath(); c.roundRect(1, 1, w, h, h / 2); c.fill(); c.fillStyle = main ? '#fff' : '#12324a'; c.font = f; c.textBaseline = 'middle'; c.fillText(s, 8, h / 2 + 2); return { cv, w, h, W: cv.width / dpr, H: cv.height / dpr }; })();
  const word = (s, size, wt, fill, edge) => text[s + fill] ??= (() => { const f = FONT(wt, size); L.font = f; const w = L.measureText(s).width + 12, h = size * 1.5; return mips(w, h, Math.min(1024, w * dpr), c => { c.font = f; c.textBaseline = 'middle'; c.lineJoin = 'round'; if (edge) { c.lineWidth = 6; c.strokeStyle = edge; c.strokeText(s, 6, h / 2); } c.fillStyle = fill; c.fillText(s, 6, h / 2); }, true); })();
  const wordAt = (c, s, x, y, scale) => { const w = s.m[0].w / dpr * scale, h = w * s.q; blit(c, pick(s, w * dpr * .9), x - w / 2, y - h / 2, w, h); };
  document.fonts?.addEventListener?.('loadingdone', () => { text = {}; key = ''; });

  /* ---- what is highlighted: worked out only when it changes ---- */
  let key = '', act = null, calm = true, hover = null, hoverT = 0, ends = new Set(), has = new Set(), dimAll = false, netKey = '', placedAt = 0;
  function state(ms, moving) {
    const nk = [...st.types].join() + st.company; if (nk !== netKey) { netKey = nk; net.dirty = true; }
    if (hover !== st.hotPort) { hover = st.hotPort; hoverT = ms; } const hp = hover && ms - hoverT > 160 ? hover : null; /* passing over a port must not flash the map */
    const k = nk + '|' + hp + '|' + st.hotRoute + '|' + st.hotPort + '|' + st.focus + '|' + st.lang + '|' + st.land + '|' + (st.active ? [...st.active] : '');
    if (k !== key) {
      key = k; placedAt = 0;
      act = st.active || (hp ? new Set(routes.filter(r => r.r.a === hp || r.r.b === hp).map(r => r.i)) : null); dimAll = !!(act || st.land.length);
      ends = new Set(); if (act) for (const i of act) { ends.add(routes[i].r.a); ends.add(routes[i].r.b); }
      for (const l of st.land) l.split('-').forEach(p => ends.add(p));
      if (st.hotRoute != null) { ends.add(routes[st.hotRoute].r.a); ends.add(routes[st.hotRoute].r.b); }
      has = new Set(); for (const r of routes) { r.vis = visible(r); r.strong = r.vis && (st.hotRoute === r.i || !!(act && act.has(r.i))); if (r.vis) { has.add(r.r.a); has.add(r.r.b); } }
      net.cv.style.opacity = st.active ? .16 : act ? .4 : 1; calm = !act || act.size > 5;
    }
    if (!placedAt || ms - placedAt > (moving ? 110 : 1e9) || (!moving && placedAt < movedAt)) { placedAt = ms; labels(); sail(); }
  }
  /* Only what is being looked at moves: the route under the pointer, or a chosen route or trip. A busy port stays still.
     With nothing chosen, a few ships far apart keep the sea alive */
  const sail = () => {
    const room = act || st.hotRoute != null ? 0 : W > 760 ? 4 : 2, far = W > 760 ? 300 : 170, spots = [], l = st.pad.l, R = W - st.pad.r, B = H - st.pad.b;
    const fits = r => { if (spots.length >= room || !r.vis || r.chk || r.total * v.k < 110) return false; const [x, y] = at(r, .5), X = sx(x), Y = sy(y); if (X < l + 30 || X > R - 30 || Y < 60 || Y > B - 30 || spots.some(p => Math.hypot(p[0] - X, p[1] - Y) < far)) return false; spots.push([X, Y]); return true; };
    const was = routes.filter(r => r.sail), now = new Set([...was, ...routes].filter(r => !r.seenBy && (r.seenBy = 1) && fits(r))); for (const r of routes) { r.seenBy = 0; r.sail = now.has(r); }
  };
  const size = p => clamp(3.1 + Math.log2(v.k / 40) * .8 + Math.min(p.deg, 14) * .2, 3, 9.5);
  function labels() {
    const free = !st.company && st.types.size === 4;
    const k = v.k, need = k > 330 ? 0 : k > 190 ? 1 : k > 120 ? 2 : k > 75 ? 4 : 6, boxes = [], list = [];
    for (const p of ports) {
      const main = p.id === st.focus || p.id === st.hotPort, in2 = ends.has(p.id); p.main = main; p.ts = main ? 1.75 : in2 && dimAll ? 1.3 : 1; p.shy = !main && !in2 && k < p.z * (p.shy ? 1 : .92); p.ta = main || in2 ? 1 : p.shy ? 0 : !p.deg ? (free && !dimAll ? .9 : .12) : !has.has(p.id) ? .12 : dimAll ? .4 : 1; p.want = null;
      p.pr = main ? 1e4 : in2 && (dimAll || st.hotRoute != null) ? 1e3 + p.deg : p.ta < .5 ? -1 : p.deg + (k > p.z * 5 ? 5 : 0);
      const X = sx(p.x), Y = sy(p.y); if (p.pr >= 0 && inside(X, Y, 60)) list.push({ p, X, Y, R: size(p) * p.ts });
    }
    list.sort((a, b) => b.p.pr - a.p.pr || (b.p.la > .5) - (a.p.la > .5));
    for (const o of list) boxes.push([o.X - o.R, o.Y - o.R, o.X + o.R, o.Y + o.R, o.p]);
    for (const { p, X, Y, R } of list) {
      if (p.pr < need) continue;
      const s = pill(p[st.lang].replace(/ \(.*\)$/, ''), p.main ? 16 : p.pr >= 1e3 ? 14.5 : 13.5, p.main), w = s.w, h = s.h, g = R + 5;
      const spots = [[g, -h / 2], [-g - w, -h / 2], [-w / 2, -g - h], [-w / 2, g], [g * .6, -g - h * .8], [g * .6, g * .6], [-g * .6 - w, -g - h * .8], [-g * .6 - w, g * .6]];
      for (let n = 0; n < 9; n++) { /* the side it already uses is tried first, so labels do not jump about */
        const i = n ? n - 1 : p.side, x = X + spots[i][0], y = Y + spots[i][1];
        if (x < 4 || x + w > W - 4 || y < 4) continue;
        if (!p.main && boxes.some(b => b[4] !== p && x < b[2] + 1 && x + w > b[0] - 1 && y < b[3] + 1 && y + h > b[1] - 1)) continue;
        boxes.push([x, y, x + w, y + h, null]); p.want = spots[i]; p.side = i; p.lab = s; if (p.la < .03) { p.ox = spots[i][0]; p.oy = spots[i][1]; } break;
      }
    }
  }

  function drawLive(T, dt) {
    const c = L, k = v.k, z = clamp(Math.log2(k / 45), 0, 5), move = !still.matches, ease = move ? 1 - Math.exp(-dt * 12) : 1, ez = move ? 1 - Math.exp(-dt * 16) : 1;
    const b = { x0: v.x - W / 2 / k, x1: v.x + W / 2 / k, y0: v.y - H / 2 / k, y1: v.y + H / 2 / k }, m = 60 / k;
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, W, H); c.lineCap = c.lineJoin = 'round';
    const dens = clamp(k / 300, .1, .45);
    for (const w of waves) if (w.r < dens && w.x > b.x0 - m && w.x < b.x1 + m && w.y > b.y0 - m && w.y < b.y1 + m) draw(c, 'wavelet', sx(w.x), sy(w.y) + 3, 24);
    for (const [n, x, y, s] of swim) { const w = clamp(s * k, 0, 92), X = sx(x), Y = sy(y); if (w > 15 && inside(X, Y, 90)) draw(c, n, X, Y, w); }
    const quiet = act ? .45 : 1;
    for (const s of seas) { const a = clamp((k - 40) / 25, 0, 1) * clamp((420 - k) / 160, 0, 1) * quiet, X = sx(s.x), Y = sy(s.y); if (a && inside(X, Y, 100)) { c.globalAlpha = a * .62; wordAt(c, word(s[st.lang], 25, 500, '#0d6289'), X, Y, (15 + z * 2) / 25); } }
    for (const s of isles) { const a = clamp((k - s.k) / (s.k * .25), 0, 1), X = sx(s.x), Y = sy(s.y); if (a && inside(X, Y, 120)) { c.globalAlpha = a * .9 * quiet; wordAt(c, word(s[st.lang], 26, 600, s.dim ? '#52665a' : '#23613a', s.dim ? 'rgba(195,210,196,.9)' : 'rgba(178,228,156,.9)'), X, Y, clamp(12 + (k / s.k) * 1.6, 13, 26) / 26); } }

    /* highlighted routes and overland legs; everything else is in #net */
    world(c, W, H); c.globalAlpha = 1;
    for (const id of st.land) { const l = landLinks[id]; if (!l) continue; const a = P[l[0]], q = P[l[1]]; c.beginPath(); c.moveTo(a.x, a.y); c.quadraticCurveTo((a.x + q.x) / 2 - (q.y - a.y) * .12, (a.y + q.y) / 2 + (q.x - a.x) * .12, q.x, q.y); c.setLineDash([]); c.lineWidth = 8 / k; c.strokeStyle = 'rgba(255,255,255,.95)'; c.stroke(); c.lineWidth = 4 / k; c.strokeStyle = COL.land; c.setLineDash([9 / k, 8 / k]); c.stroke(); }
    const t = thin();
    /* reading one route: it is drawn last, and its neighbours step back */
    const hot = routes[st.hotRoute ?? -1], order = hot ? [...routes.filter(r => r !== hot), hot] : routes;
    for (const r of order) {
      r.h = lerp(r.h, r.strong ? (hot === r ? 1.35 : hot ? .2 : 1) : 0, ease); if (r.h < .02) { r.h = 0; continue; } if (!seen(r, b)) continue;
      const w = t * (1 + r.h * .6); c.globalAlpha = Math.min(1, r.h);
      c.setLineDash([]); c.lineWidth = (w + 3.4) / k; c.strokeStyle = 'rgba(255,255,255,.88)'; c.stroke(r.path);
      c.lineWidth = w / k; c.strokeStyle = colour(r); c.stroke(r.path);
      if (calm && st.hotRoute !== r.i) continue;
      c.setLineDash([2 / k, 15 / k]); c.lineDashOffset = move ? -(T * 14 % 17) / k : 0; c.lineWidth = w * .62 / k; c.strokeStyle = '#fff'; c.stroke(r.path);
    }
    c.setLineDash([]); c.setTransform(dpr, 0, 0, dpr, 0, 0);

    /* ships */
    const sw = clamp(20 + Math.log2(k / 40) * 7, 20, 52);
    for (const r of routes) {
      const px = r.total * k, show = r.vis && (r.sail && px >= 70 || r.strong && px >= 34 && (st.hotRoute === r.i || !calm && st.hotRoute == null));
      r.sa = lerp(r.sa, show ? 1 : 0, ease); if (r.sa < .02 || !seen(r, { x0: b.x0 - m, x1: b.x1 + m, y0: b.y0 - m, y1: b.y1 + m })) continue;
      const span = clamp(r.total * 12, 16, 110), tt = move ? (T / span + r.phase * 2) % 2 : .5 + (r.phase - .5) * .4, back = tt > 1, u = clamp(back ? 2 - tt : tt, .03, .97);
      const [wx, wy, dx] = at(r, u), X = sx(wx), Y = sy(wy); if (!inside(X, Y, 60)) continue;
      const w = Math.min(sw * (1 + Math.min(1, r.h) * .25), px * .6), left = (back ? -dx : dx) < 0, bob = move ? Math.sin(T * 1.5 + r.i) * .7 : 0;
      c.globalAlpha = r.sa * clamp(Math.min(u, 1 - u) * 14, .25, 1);
      draw(c, 'wake', X + (left ? 1 : -1) * w * .1, Y + w * .24, w * 1.1); draw(c, mainType(r), X, Y + w * .16 + bob, w, left, bob * .035);
    }

    /* pins, then their labels */
    for (const p of ports) {
      p.s = lerp(p.s, p.ts, ez); p.a = lerp(p.a, p.ta, ease); p.la = lerp(p.la, p.want ? 1 : 0, ease); if (p.want) { p.ox = lerp(p.ox, p.want[0], ez); p.oy = lerp(p.oy, p.want[1], ez); }
      const X = p.X = sx(p.x), Y = p.Y = sy(p.y); if (!(p.in = p.a > .02 && inside(X, Y, 60))) continue; const R = size(p) * p.s, d = R * 2.5 + 4;
      if (p.main && move) { const q = (T * .8) % 1; c.globalAlpha = (1 - q) * .55; c.strokeStyle = '#ff5d4a'; c.lineWidth = 3; c.beginPath(); c.arc(X, Y, R + q * 22, 0, TAU); c.stroke(); }
      c.globalAlpha = p.a; draw(c, p.main ? 'pinHot' : p.deg ? 'pin' : 'pinOff', X, Y + d / 2, d);
    }
    for (const pass of [0, 1]) for (const p of ports) if (p.in && p.lab && p.la > .02 && !!p.main === !!pass) { c.globalAlpha = p.la; c.drawImage(p.lab.cv, Math.round((p.X + p.ox - 1) * dpr) / dpr, Math.round((p.Y + p.oy - 1) * dpr) / dpr, p.lab.W, p.lab.H); }

    /* where the visitor is, once they have asked for it */
    if (st.me) { const X = sx(st.me.lng), Y = sy(my(st.me.lat)); if (inside(X, Y, 60)) { const q = move ? (T * .6) % 1 : .5, dot = (r, f, a) => { c.globalAlpha = a; c.fillStyle = f; c.beginPath(); c.arc(X, Y, r, 0, TAU); c.fill(); }; dot(10 + q * 20, '#1673d1', (1 - q) * .35); dot(10, '#fff', 1); dot(6.500, '#1673d1', 1); } }

    /* clouds, only when zoomed out */
    const ca = clamp((150 - k) / 70, 0, 1) * (act ? 0 : .7);
    if (ca) for (const q of clouds) { const X = sx(116 + (q.x - 116 + (move ? T * q.v : 0)) % 13), Y = sy(q.y), w = q.s * k * 1.15; if (!inside(X, Y, w)) continue; c.globalAlpha = ca * .22; draw(c, 'shade', X + w * .1, Y + w * .37, w * .76); c.globalAlpha = ca; draw(c, 'cloud', X, Y, w); }
    c.globalAlpha = 1;
  }

  /* ---- view ---- */
  const bound = () => { v.x = clamp(v.x, 114.5, 129.5); v.y = clamp(v.y, my(22), my(3)); };
  function step(dt) {
    if (fly) {
      fly.t = Math.min(1, fly.t + dt / fly.d); const u = 1 - fly.t, e = 1 - u * u * u * u * (1 + 4 * fly.t);
      const k = Math.exp(lerp(Math.log(fly.a.k), Math.log(fly.b.k), e)), f = Math.abs(Math.log(fly.b.k / fly.a.k)) < .02 ? e : (1 / fly.a.k - 1 / k) / (1 / fly.a.k - 1 / fly.b.k);
      v.k = k; v.x = lerp(fly.a.x, fly.b.x, f); v.y = lerp(fly.a.y, fly.b.y, f); if (fly.t >= 1) { Object.assign(v, fly.b); fly = null; }
    } else if (zoomTo) {
      const k = v.k * Math.pow(zoomTo.k / v.k, 1 - Math.exp(-dt * 16)), wx = (zoomTo.x - W / 2) / v.k + v.x, wy = (zoomTo.y - H / 2) / v.k + v.y;
      v.k = Math.abs(k / zoomTo.k - 1) < .0015 ? zoomTo.k : k; v.x = wx - (zoomTo.x - W / 2) / v.k; v.y = wy - (zoomTo.y - H / 2) / v.k; bound(); if (v.k === zoomTo.k) zoomTo = null;
    } else if (!ptr.size && Math.hypot(vel.x, vel.y) > 6) { const q = Math.exp(-dt * 3.6), s = (1 - q) / 3.6; v.x -= vel.x * s / v.k; v.y -= vel.y * s / v.k; vel.x *= q; vel.y *= q; bound(); }
  }
  let last = 0, movedAt = 0, px = 0, py = 0, pk = 0;
  const hooks = [];
  function frame(ms) {
    const T = ms / 1000, dt = Math.min(.05, T - last || .016); last = T; for (const f of hooks) f(dt);
    if (hoverAt) { const h = hoverAt; hoverAt = null; if (!ptr.size) handlers.hover?.(hit(h[0], h[1]), h[0], h[1]); }
    step(dt); const moved = v.x !== px || v.y !== py || v.k !== pk; if (moved) { px = v.x; py = v.y; pk = v.k; movedAt = ms; }
    const rest = ms - movedAt > 90 && !ptr.size; state(ms, !rest);
    const sb = stale(base), sn = stale(net);
    if (sb === 3) workBase(true); if (sn === 3) drawNet();
    if (sb < 3 && sn < 3) { if (sn === 2 && !job) drawNet(); else if (job || sb === 2 || (rest && sb)) workBase(); else if (rest && sn) drawNet(); }
    place(base); place(net); if (moved || frosty) { frosty = false; for (const g of glass.values()) paintGlass(g); }
    drawLive(T, dt); requestAnimationFrame(frame);
  }

  const viewFor = (pts, maxK = 900) => {
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), p = st.pad;
    const w = Math.max(120, W - p.l - p.r), h = Math.max(120, H - p.t - p.b), k = clamp(Math.min((w - 90) / Math.max(x1 - x0, 1e-4), (h - 70) / Math.max(y1 - y0, 1e-4)), MINK, maxK);
    return { k, x: (x0 + x1) / 2 - (p.l - p.r) / 2 / k, y: (y0 + y1) / 2 - (p.t - p.b) / 2 / k };
  };
  const go = (b, now) => { zoomTo = null; vel.x = vel.y = 0; if (now || still.matches) { Object.assign(v, b); fly = null; } else { const d = Math.hypot(b.x - v.x, b.y - v.y) * Math.min(b.k, v.k) / 900 + Math.abs(Math.log(b.k / v.k)) * .35; if (d < .002) return; fly = { a: { ...v }, b, t: 0, d: clamp(.6 + d * .4, .65, 1.5) }; } };
  const HOME = [[117.4, my(20.8)], [126.5, my(4.9)]];
  function resize() {
    W = innerWidth; H = innerHeight; const d = Math.min(2, devicePixelRatio || 1); if (d !== dpr) { dpr = d; text = {}; key = ''; }
    MW = Math.ceil(W * 1.45 / 2) * 2; MH = Math.ceil(H * 1.45 / 2) * 2; res = Math.min(dpr, Math.sqrt(15e6 / (MW * MH))); job = null;
    live.width = W * dpr; live.height = H * dpr;
    for (const l of [base, spare, net]) { l.cv.width = MW * res; l.cv.height = MH * res; l.cv.style.width = MW + 'px'; l.cv.style.height = MH + 'px'; l.dirty = true; l.s = ''; }
    mini.width = MW / 10; mini.height = MH / 10; tiny.width = MW / 34; tiny.height = MH / 34; MINK = Math.min(W / 13, H / 13) * .58; placedAt = 0;
  }
  addEventListener('resize', resize); resize();

  /* ---- input ---- */
  const ptr = new Map(); let moved = 0, pinch = null, trail = [], hoverAt = null;
  const hit = (x, y, touch) => {
    let best = touch ? 26 : 17, port = null;
    for (const p of ports) { if (p.a < .15) continue; const d = Math.hypot(sx(p.x) - x, sy(p.y) - y); if (d < best) { best = d; port = p.id; } }
    if (port) return { port };
    const wx = (x - W / 2) / v.k + v.x, wy = (y - H / 2) / v.k + v.y; let bd = (touch ? 16 : 9) / v.k, route = null;
    for (const r of routes) {
      if (!r.vis || (act && !r.strong) || wx < r.box[0] - bd || wx > r.box[2] + bd || wy < r.box[1] - bd || wy > r.box[3] + bd) continue;
      for (let i = 1; i < r.q.length; i++) { const a = r.q[i - 1], dx = r.q[i][0] - a[0], dy = r.q[i][1] - a[1], u = clamp(((wx - a[0]) * dx + (wy - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1), d = Math.hypot(a[0] + u * dx - wx, a[1] + u * dy - wy); if (d < bd) { bd = d; route = r.i; } }
    }
    return { route };
  };
  live.addEventListener('pointerdown', e => { live.setPointerCapture(e.pointerId); ptr.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (ptr.size === 1) moved = 0; fly = zoomTo = null; vel.x = vel.y = 0; pinch = null; trail = []; });
  live.addEventListener('pointermove', e => {
    const p = ptr.get(e.pointerId);
    if (!p) { if (e.pointerType === 'mouse') hoverAt = [e.clientX, e.clientY]; return; }
    const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; const was = moved; moved += Math.abs(dx) + Math.abs(dy);
    if (ptr.size === 1) { if (moved < 5) return; if (was < 5) { live.classList.add('drag'); handlers.hover?.({}, 0, 0); } v.x -= dx / v.k; v.y -= dy / v.k; const now = performance.now(); trail.push([now, e.clientX, e.clientY]); while (now - trail[0][0] > 90) trail.shift(); bound(); }
    else { const [a, b] = [...ptr.values()], d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, mY = (a.y + b.y) / 2; if (pinch) { const wx = (pinch.x - W / 2) / v.k + v.x, wy = (pinch.y - H / 2) / v.k + v.y; v.k = clamp(v.k * d / pinch.d, MINK, MAXK); v.x = wx - (mx - W / 2) / v.k; v.y = wy - (mY - H / 2) / v.k; bound(); } pinch = { d, x: mx, y: mY }; }
  });
  const up = e => {
    if (!ptr.delete(e.pointerId)) return; pinch = null; live.classList.remove('drag');
    const now = performance.now(), a = trail.find(q => now - q[0] < 90), z = trail[trail.length - 1]; /* throw speed = the last 90 ms of the drag */
    if (!ptr.size && a && z && z[0] - a[0] > 12 && now - z[0] < 50) { const s = (z[0] - a[0]) / 1000; vel.x = clamp((z[1] - a[1]) / s, -3200, 3200); vel.y = clamp((z[2] - a[2]) / s, -3200, 3200); } trail = [];
    if (e.type === 'pointerup' && moved < 6 && !ptr.size) handlers.click?.(hit(e.clientX, e.clientY, e.pointerType !== 'mouse'));
  };
  live.addEventListener('pointerup', up); live.addEventListener('pointercancel', up);
  live.addEventListener('pointerleave', () => { hoverAt = null; handlers.hover?.({}, 0, 0); });
  const zoomBy = (f, x, y) => { fly = null; vel.x = vel.y = 0; zoomTo = { k: clamp((zoomTo?.k ?? v.k) * f, MINK, MAXK), x, y }; };
  live.addEventListener('wheel', e => { e.preventDefault(); if (e.ctrlKey || e.deltaMode || Math.abs(e.deltaY) > Math.abs(e.deltaX) * .5) zoomBy(Math.exp(-e.deltaY * (e.deltaMode ? .05 : e.ctrlKey ? .012 : .0022)), e.clientX, e.clientY); }, { passive: false });

  return {
    st, COL, routes, ports: P, on: h => handlers = h, start: () => requestAnimationFrame(frame), glass: setGlass, each: f => hooks.push(f),
    home: now => go(viewFor(HOME), now), zoom: f => zoomBy(f, st.pad.l + (W - st.pad.l - st.pad.r) / 2, st.pad.t + (H - st.pad.t - st.pad.b) / 2),
    fitRoutes: (ids, extra = [], maxK) => { const pts = [...extra.map(i => [P[i].x, P[i].y])]; ids.forEach(i => pts.push(...routes[i].q)); if (pts.length) go(viewFor(pts, maxK)); },
    fitMe: ids => go(viewFor([[st.me.lng, my(st.me.lat)], ...ids.map(i => [P[i].x, P[i].y])], 700)),
    visible, view: v, km: r => G.paths[r.a + '-' + r.b][0]
  };
})();
