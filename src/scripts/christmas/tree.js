import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import marks from './points.json';

const $ = (s) => document.querySelector(s);
const stage = $('#stage'),
    disc = $('#disc'),
    shade = $('#shade'),
    back = $('#back'),
    open = $('#open'),
    save = $('#save'),
    pause = $('.pause'),
    hint = $('#hint');
const reduce = matchMedia('(prefers-reduced-motion:reduce)');
const TAU = 2 * Math.PI,
    { sin, cos, abs, min, max, hypot, pow } = Math,
    V = (...a) => new T.Vector3(...a);
let seed = 12525;
const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
const range = (a, b) => a + rand() * (b - a),
    mix = (a, b, t) => a + (b - a) * t,
    clamp = (x) => max(0, min(1, x)),
    smooth = (a, b, x) => {
        let t = clamp((x - a) / (b - a));
        return t * t * (3 - 2 * t);
    };
const color = (c) => new T.Color(c);
const scene = new T.Scene(),
    cam = new T.OrthographicCamera(-1, 1, 1, -1, 2, 4200),
    root = new T.Group();
scene.add(root);
const mat = (c, shine = 0) =>
    shine
        ? new T.MeshPhongMaterial({ color: c, shininess: shine, specular: 0x93714b, side: T.DoubleSide })
        : new T.MeshLambertMaterial({ color: c, side: T.DoubleSide });
const mesh = (parent, g, m, x = 0, y = 0, z = 0) => {
    let o = new T.Mesh(g, m);
    o.position.set(x, y, z);
    parent.add(o);
    return o;
};
const group = (parent, x = 0, y = 0, z = 0) => {
    const o = new T.Group();
    parent.add(o);
    o.position.set(x, y, z);
    return o;
};
function combine(g) {
    const map = new Map();
    g.children.forEach((o) => {
        if (!o.isMesh || o.isInstancedMesh || o.geometry.attributes.color) return;
        o.updateMatrix();
        const geom = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
        geom.applyMatrix4(o.matrix);
        if (!map.has(o.material)) map.set(o.material, []);
        map.get(o.material).push([o, geom]);
    });
    for (let [m, list] of map) {
        if (list.length < 2) continue;
        mesh(g, mergeGeometries(list.map((a) => a[1])), m);
        list.forEach(([o, b]) => {
            g.remove(o);
            b.dispose();
        });
    }
}
function tube(g, pts, r, m, steps = 16, closed = false) {
    return mesh(g, new T.TubeGeometry(new T.CatmullRomCurve3(pts, closed), steps, r, 6, closed), m);
}
function disk(g, r, h, y, m) {
    return mesh(g, new T.CylinderGeometry(r, r, h, 128), m, 0, y, 0);
}
function ring(g, r, t, y, m) {
    let o = mesh(g, new T.TorusGeometry(r, t, 10, 128), m, 0, y, 0);
    o.rotation.x = -Math.PI / 2;
    return o;
}
const gold = mat(0xf4aa32, 45),
    champagne = mat(0xffd976, 48),
    red = mat(0xb71823, 35),
    snow = new T.MeshBasicMaterial({ color: 0xfffefb }),
    fir = mat(0x07462c),
    cran = mat(0x900816, 42);
const stand = group(root),
    tree = group(root),
    finders = group(root),
    trunk = group(tree),
    things = group(tree);
const light = new T.HemisphereLight(0xfff9ef, 0xc6ada3, 1.75);
scene.add(light);
function sun(c, n, x, y, z) {
    const l = new T.DirectionalLight(c, n);
    l.position.set(x, y, z);
    scene.add(l);
}
sun(0xfff9e9, 2.25, -390, 650, 445);
sun(0xffe6af, 1.65, 250, 370, -450);
disk(stand, 268, 17, -13, cran);
ring(stand, 267.5, 2.5, -19, gold);
ring(stand, 269, 1, -14, champagne);
disk(stand, 273, 6, -6, gold);
ring(stand, 272, 2, -4, champagne);
disk(stand, 270, 4, -2, snow);
ring(stand, 267, 1.2, 0.2, champagne);
const pedestal = group(stand);
for (let i = 0; i < 80; i++) {
    let a = (i * TAU) / 80;
    const o = mesh(pedestal, new T.OctahedronGeometry(1), gold, 268.8 * sin(a), -10.7, 268.8 * cos(a));
    o.scale.set(3, 2, 3);
}
combine(pedestal);
const wood = mat(0x583021);
mesh(trunk, new T.CylinderGeometry(7, 23, 330, 22), wood, 0, 165, 0);
disk(trunk, 34, 10, 6, red);
disk(trunk, 35, 2, 11, champagne);
function shadowTexture(size, fn) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d');
    fn(ctx, size);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    return t;
}
const giftPlaces = [
    [-146.4, -146.4, 46, 42, 0],
    [146.8, -146.5, 49, 40, 1],
    [-146.5, 146.8, 52, 45, 2],
    [149.6, 149.7, 54, 46, 0],
    [84, 193, 43, 32, 1],
    [-80, 185, 49, 32, 0],
    [30, 154, 60, 45, 3],
    [-31, 181, 37, 28, 2],
    [161, -79, 54, 30, 3],
    [-181, -60, 57, 32, 1],
    [-195, 67, 37, 38, 3],
    [44, -182, 54, 42, 0]
];
const ground = new T.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    map: shadowTexture(768, (c, s) => {
        c.translate(s / 2, s / 2);
        c.scale(s / 550, s / 550);
        function blot(x, z, r, k) {
            let g = c.createRadialGradient(x, z, 0, x, z, r);
            g.addColorStop(0, 'rgba(36,21,12,' + k + ')');
            g.addColorStop(0.52, 'rgba(65,42,26,' + k * 0.58 + ')');
            g.addColorStop(1, 'transparent');
            c.fillStyle = g;
            c.fillRect(x - r, z - r, 2 * r, 2 * r);
        }
        blot(4, 0, 247, 0.47);
        blot(4, 0, 64, 0.58);
        for (let [x, z, d] of giftPlaces) {
            blot(x + 5, z, d * 0.96, 0.42);
            blot(x, z, d * 0.68, 0.7);
        }
    })
});
const s = mesh(stand, new T.PlaneGeometry(550, 550), ground, 0, 0.5, 0);
s.rotation.x = -Math.PI / 2;
const gifts = group(root);
const wraps = [red, mat(0x115943, 30), mat(0xffedc9), mat(0xe7a739, 20)];
function box(g, w, h, d, m, x, y, z) {
    return mesh(g, new T.BoxGeometry(w, h, d), m, x, y, z);
}
for (const [x, z, d, h, id] of giftPlaces) {
    let g = group(gifts, x, 1, z);
    g.rotation.y = range(-0.48, 0.48);
    let paper = wraps[id],
        tape = id < 2 ? champagne : red;
    box(g, d, h, 0.9 * d, paper, 0, h / 2, 0);
    box(g, d + 3, h * 0.21, 0.9 * d + 3, paper, 0, h * 0.935, 0);
    box(g, d * 0.16, h * 1.06, 0.9 * d + 4, tape, 0, h * 0.53, 0);
    box(g, d + 4, h * 1.06, 0.16 * d, tape, 0, h * 0.53, 0);
    for (let a of [-1, 1]) {
        const y = h * 1.07,
            v = (px, py, pz) => V(px * d * a, y + py * d, pz * d);
        tube(g, [v(0, 0, 0), v(0.17, 0.155, 0.02), v(0.3, 0.125, 0), v(0.26, 0.05, -0.01), v(0, 0.015, 0)], 2.25, tape);
        tube(g, [v(0, 0.04, 0), v(0.09, 0.05, 0.085), v(0.16, 0.012, 0.22)], 1.75, tape);
    }
    if (id === 2) for (let side of [-1, 1]) for (let a of [-0.37, -0.23, 0.23, 0.37]) box(g, 1.6, h * 0.8, 1.6, red, d * a, h * 0.41, side * 0.45 * d);
}
function mergeChildren(g) {
    const toMerge = [];
    g.updateWorldMatrix(true, true);
    const inverse = g.matrixWorld.clone().invert();
    g.traverse((o) => {
        if (o.isMesh) toMerge.push(o);
    });
    for (let o of toMerge) {
        const b = o.geometry.clone().applyMatrix4(inverse.clone().multiply(o.matrixWorld));
        mesh(g, b, o.material);
        o.parent.remove(o);
    }
    combine(g);
}
for (const g of gifts.children) combine(g);
// The three circular markers are small evergreen wreaths at the gift locations.
const ruby = mat(0xd31626, 50),
    dust = mat(0x33874b);
for (let [x, z] of giftPlaces.slice(0, 3)) {
    const w = group(finders, x, 3, z);
    ring(w, 19.2, 3.5, 1, fir);
    mesh(w, new T.SphereGeometry(4.5, 14, 12), ruby, 0, 2, 0);
    for (let i = 0; i < 48; i++) {
        let a = (i * TAU) / 48,
            r = range(18, 20);
        const t = mesh(w, new T.OctahedronGeometry(1), i % 3 ? fir : dust, cos(a) * r, range(3.1, 4.4), sin(a) * r);
        t.scale.set(3.55, 1.9, 1.8);
        t.rotation.y = -a + range(0.7, 2);
        if (i % 6 === 0) mesh(w, new T.SphereGeometry(1.85, 7, 6), i % 4 ? ruby : champagne, cos(a) * r, 5.75, sin(a) * r);
    }
}
// Small windows in the snow expose the real avatar and seal as the branches open.
const original = $('#code');
const photo = new T.Texture(original);
photo.colorSpace = T.SRGBColorSpace;
photo.minFilter = T.LinearFilter;
photo.generateMipmaps = false;
if (original.complete) photo.needsUpdate = true;
else
    original.addEventListener('load', () => {
        photo.needsUpdate = true;
        dirty = true;
        request();
    });
const print = new T.MeshBasicMaterial({ map: photo, transparent: true, opacity: 0 });
function inlay(x, z, span) {
    const geo = x === 0 ? new T.PlaneGeometry(span, span) : new T.CircleGeometry(span / 2, 80);
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
        uv.setXY(i, (576 + x + (uv.getX(i) - 0.5) * span) / 1152, 1 - (441 + z + (0.5 - uv.getY(i)) * span) / 1152);
    }
    const tile = mesh(stand, geo, print, x, 1.1, z);
    tile.rotation.x = -Math.PI / 2;
}
inlay(0, 0, 190);
inlay(149.5, 149.5, 96);
mergeChildren(finders);
// Procedural fir. Each needle spray folds into one measured radial dash.
const P = [],
    Q = [],
    C = [],
    bend = { value: 0 };
function vert(a, b, c) {
    P.push(a.x, a.y, a.z);
    Q.push(b.x, b.y, b.z);
    C.push(c.r, c.g, c.b);
}
const targets = marks.map(([x, z, len]) => {
    let r = hypot(x, z);
    return {
        x,
        z,
        r,
        h: Math.max(0, (len - 8.4) / 2),
        u: x / r,
        v: z / r,
        y: 58 + 2 * (236 - r) + range(-22, 24)
    };
});
const greens = [0x105233, 0x197048, 0x115338, 0x0a412b, 0x29693a, 0x287348, 0x144b2b, 0x106040, 0x226433, 0x0b452d, 0x328350].map(color);
function nearest(pt) {
    let d = 1e9,
        b;
    for (let t of targets) {
        let q = (t.x - pt.x) ** 2 + (t.z - pt.z) ** 2 + 0.018 * (t.y - pt.y) ** 2;
        if (q < d) {
            d = q;
            b = t;
        }
    }
    return b;
}
function tuft(base, tip, width, lum, n) {
    const A = tip.clone().sub(base).normalize(),
        B = V(-A.z, 0, A.x).normalize(),
        D = V().crossVectors(B, A);
    const m = nearest(tip),
        t = range(-m.h, m.h),
        y = m.y - abs(t) * 0.4 + range(-4, 3),
        cx = m.x + m.u * t,
        cz = m.z + m.v * t;
    const c = greens[~~(rand() * greens.length)].clone().multiplyScalar(lum);
    const b = V(cx, y, cz),
        fwd = width * 0.53;
    for (let i = 0; i < n; i++) {
        const a = i * 2.399 + rand() * 0.5,
            f = i / n,
            sz = (1 - f * 0.64) * range(0.72, 1.23);
        let p = base.clone().lerp(tip, f),
            e = p
                .clone()
                .addScaledVector(B, cos(a) * sz * width)
                .addScaledVector(D, sin(a) * sz * width)
                .addScaledVector(A, fwd * range(0.65, 1.4));
        let side = B.clone()
            .multiplyScalar(-sin(a))
            .addScaledVector(D, cos(a))
            .multiplyScalar(width * range(0.068, 0.175));
        const to = V(cx + (m.u * cos(a) - m.v * sin(a)) * 4.62, y + rand() * 1.5, cz + (m.v * cos(a) + m.u * sin(a)) * 4.62);
        const shade = c.clone().multiplyScalar(range(0.55, 1.32) * (0.7 + 0.35 * f));
        vert(p.clone().sub(side), b, shade);
        vert(p.clone().add(side), V(cx + m.u * 0.9, y, cz + m.v * 0.9), shade);
        vert(e, to, shade.clone().multiplyScalar(range(1.35, 2.8)));
    }
}
// Overlapping, irregular tiers with drooping tips and lighter further growth.
for (let layer = 0; layer < 15; layer++) {
    const a0 = rand() * TAU,
        h = 103 + layer * 31.5,
        f = (h - 100) / 465,
        R = 219 * (1 - f) ** 0.89;
    let count = ~~(6 + R * 0.13);
    for (let k = 0; k < count; k++) {
        let a = a0 + ((k + range(-0.3, 0.3)) * TAU) / count,
            r = R * range(0.86, 1.06),
            sy = h + range(-10, 10),
            fall = range(32, 62) * (1 - 0.94 * f) - 11 * f;
        const drift = range(-0.13, 0.13),
            b = (t, w = 0, dy = 0) =>
                V(sin(a + drift * t) * r * t + cos(a) * w, sy + dy - fall * t * t + sin(t * 3.2) * 9, cos(a + drift * t) * r * t - sin(a) * w);
        const n = ~~(3 + r / 22);
        for (let j = 0; j < n; j++) {
            let t = 0.1 + 0.83 * (j / n),
                size = (0.86 + 0.14 * (1 - f)) * range(0.85, 1.1);
            let blush = 0.32 + 0.52 * t + 0.23 * f;
            const elem = b(t, 0, range(-5, 5));
            for (let side of [-1, 1]) {
                let end = b(min(1, t + range(18, 35) / r), side * size * range(12, 28) * (1 - 0.7 * f), range(-6, 17) + f * 10);
                tuft(elem, end, range(9, 15) * size, blush, 19);
            }
            tuft(b(t), b(min(1, t + 30 / r), range(-5, 5), range(-5, 13) + f * 10), 13 * size, blush, 17);
        }
        tuft(b(max(0, 1 - 38 / r)), b(1, range(-5, 5), range(-10, 10) + f * 12), range(10, 14), 1, 25);
    }
}
for (let i = 0; i < 28; i++) tuft(V(0, 500 + i, 0), V(14 * sin(i * 2.4), 551 + rand() * 9, 14 * cos(i * 2.4)), 9, 0.9, 30);
function foliage() {
    let g = new T.BufferGeometry();
    for (let [name, arr] of [
        ['position', P],
        ['dest', Q],
        ['tint', C]
    ]) {
        g.setAttribute(name, new T.Float32BufferAttribute(arr, 3));
        arr.length = 0;
    }
    const m = new T.ShaderMaterial({
        uniforms: { fold: bend },
        side: T.DoubleSide,
        vertexShader: `attribute vec3 dest,tint;uniform float fold;varying vec3 col;
 void main(){vec3 q=mix(position,dest,fold);vec4 p=modelViewMatrix*vec4(q,1.);float fac=0.90+0.24*dot(normalize(vec3(p.x*0.006,0.6,0.65)),vec3(-0.75,0.4,0.5));col=tint*fac;gl_Position=projectionMatrix*p;}`,
        fragmentShader: `varying vec3 col; void main(){gl_FragColor=vec4(col,1.0);
 #include <colorspace_fragment>
 }`
    });
    mesh(root, g, m);
}
foliage();
// Evergreen capsule cores give the correct top projection even at small sizes.
const cores = group(root);
for (let { x, z, h, y, u, v } of targets) {
    const g = new T.CapsuleGeometry(4.22, h * 2, 5, 10);
    const o = mesh(cores, g, fir, x, y - 3, z);
    o.quaternion.setFromUnitVectors(V(0, 1, 0), V(u, 0, v));
}
mergeChildren(cores);
// Glass baubles, warm lights and a folded brass star.
function bauble(c) {
    return new T.ShaderMaterial({
        uniforms: { tint: { value: color(c) } },
        vertexShader: `
 varying vec3 norm;
 void main(){norm=normalMatrix*mat3(instanceMatrix)*normal;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
        fragmentShader: `uniform vec3 tint;varying vec3 norm;
 void main(){vec3 n=normalize(norm);float d=dot(n,normalize(vec3(-.6,.85,.62)));
 float k=max(0.,n.z); float rim=pow(1.-k,2.);
 vec3 c=tint*(.24+1.14*max(d,0.)+.42*(1.-smoothstep(.14,.32,abs(n.y+.59)))+.7*rim);
 c+=vec3(1.0,.94,.72)*(.58*rim+.12*pow(max(0.,d),12.)+1.22*pow(max(dot(n,vec3(-.34,.54,.77)),0.),55.)+.66*pow(max(dot(n,vec3(.66,.24,.71)),0.),85.));
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`
    });
}
const balls = [[], [], [], []],
    glows = [];
function instances(parent, arr, geometry, material) {
    const inst = new T.InstancedMesh(geometry, material, arr.length);
    arr.forEach(([pt, size], i) => {
        inst.setMatrixAt(i, new T.Matrix4().makeScale(size, size, size).setPosition(pt));
    });
    parent.add(inst);
    return inst;
}
const caps = [];
for (let i = 0; i < 11; i++) {
    let h = 75 + i * 42,
        r = 218 * pow(1 - (h - 55) / 501, 0.91),
        count = ~~(3 + r / 18);
    for (let k = 0; k < count; k++) {
        let rad = r + range(-14, 2),
            a = ((k + range(-0.2, 0.2)) * TAU) / count + 1.76 * i,
            d = range(9.4, 16) * (1 - h * 0.00059);
        let pt = V(rad * sin(a), h + range(-13, 13), rad * cos(a)),
            id = (k + i) % 6;
        balls[[0, 1, 0, 2, 1, 0][id]].push([pt, d]);
        caps.push([pt.clone().add(V(0, d, 0)), d * 0.32]);
    }
}
const sphere = new T.SphereGeometry(1, 20, 13);
[0xcf0a17, 0xffad21, 0xfff4cc].forEach((c, i) => instances(things, balls[i], sphere, bauble(c)));
instances(things, caps, new T.CylinderGeometry(0.86, 1, 1.38, 10), champagne);
const wire = mat(0xc59142, 20),
    beads = [],
    bulbs = [];
function garland(t, phase) {
    let a = t * TAU * 5.65 + phase;
    const y = 62 + 470 * t + 11 * cos(a * 3.4 + 1.1) * (1 - t * 0.7);
    let r = 223 * pow(1 - (y - 55) / 507, 0.92) + 3;
    return V(sin(a) * r, y, cos(a) * r);
}
tube(
    things,
    Array.from({ length: 321 }, (_, i) => garland(i / 320, 0)),
    1.2,
    wire,
    540
);
for (let i = 0; i < 700; i++) {
    const p = garland(i / 700, 0);
    if (i % 5 === 0) {
        bulbs.push([p, 3.2]);
        glows.push([p, range(23, 44)]);
    } else if (i % 2 === 0) beads.push([p, 1.95]);
}
for (let i = 0; i < 175; i++) {
    let p = garland(rand(), range(1, 5)).multiply(V(0.94, 1, 0.94));
    bulbs.push([p, range(1.5, 3.1)]);
    glows.push([p, range(18, 34)]);
}
instances(things, beads, new T.SphereGeometry(1, 7, 6), champagne);
instances(things, bulbs, new T.SphereGeometry(1, 8, 7), new T.MeshBasicMaterial({ color: 0xfff7b4 }));
const star = group(tree, 0, 600, 0);
const sp = [],
    sc = [];
for (let i = 0; i < 10; i++) {
    const p = (k) => {
        const a = (k * Math.PI) / 5,
            r = k % 2 === 0 ? 44 : 20.7;
        return V(sin(a) * r, cos(a) * r, 0);
    };
    for (let front of [1, -1]) {
        for (let [v, c] of [
            [p(i), i % 2 ? 0xffd750 : 0xffe678],
            [p(i + 1), i % 2 ? 0xe18d10 : 0xfff29b],
            [V(0, 0, 15 * front), i % 2 ? 0xdb6904 : 0xffcc28]
        ]) {
            sp.push(...v.toArray());
            sc.push(...color(c).toArray());
        }
    }
}
let sg = new T.BufferGeometry();
sg.setAttribute('position', new T.Float32BufferAttribute(sp, 3));
sg.setAttribute('color', new T.Float32BufferAttribute(sc, 3));
mesh(star, sg, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }));
mesh(star, new T.CylinderGeometry(2, 6, 32, 10), gold, 0, -31, 0);
glows.push([V(0, 600, -6), 148]);
const glowTime = { value: 0 },
    dim = { value: 1 },
    pixelScale = { value: 1 };
{
    const g = new T.BufferGeometry();
    g.setAttribute(
        'position',
        new T.Float32BufferAttribute(
            glows.flatMap(([p]) => p.toArray()),
            3
        )
    );
    g.setAttribute(
        'w',
        new T.Float32BufferAttribute(
            glows.map((a) => a[1]),
            1
        )
    );
    const m = new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.NormalBlending,
        uniforms: { uT: glowTime, uScale: pixelScale, uA: dim },
        vertexShader: `
 attribute float w;uniform float uT,uScale;varying float opacity;varying float top;
 void main(){vec4 v=modelViewMatrix*vec4(position,1.);v.z+=4.;gl_Position=projectionMatrix*v;top=step(100.,w);opacity=.72+.24*sin(uT*2.+position.y*.12+position.x);gl_PointSize=w*uScale*(.65+.53*opacity);}`,
        fragmentShader: `uniform float uA; varying float opacity;varying float top;
 void main(){float d=length(gl_PointCoord-vec2(.5))*2.;float a=pow(max(0.,1.-d),3.1);vec3 c=mix(vec3(1.,.54,.03),vec3(1.,1.,.76),a);gl_FragColor=vec4(c,a*opacity*uA*(1.28-.52*top));}`
    });
    things.add(new T.Points(g, m));
}
// A quiet, paper-coloured field of falling snow.
const canvas = $('#snow'),
    ctx = canvas.getContext('2d');
const flakes = Array.from({ length: 160 }, (_, i) => [rand(), rand(), range(0.8, 2.65), range(6, 24), range(0.2, 0.76), i % 11 === 0]);
function snowfall(t) {
    const W = canvas.clientWidth,
        H = canvas.clientHeight,
        N = min(160, max(42, (W * H) / 5550));
    ctx.clearRect(0, 0, W, H);
    for (let i = 0; i < N; i++) {
        let [u, v, r, s, op, detail] = flakes[i],
            x = u * W + 10 * sin(t * 0.52 + i),
            y = ((v * (H + 40) + s * t) % (H + 40)) - 20;
        ctx.save();
        ctx.translate(x, y);
        ctx.globalAlpha = op;
        if (detail) {
            ctx.strokeStyle = '#cba257';
            ctx.lineWidth = 1.15;
            ctx.rotate(v * 12 + 0.085 * t);
            ctx.beginPath();
            for (let j = 0; j < 6; j++) {
                ctx.rotate(TAU / 6);
                ctx.moveTo(0, 0);
                ctx.lineTo(0, -10);
                ctx.moveTo(-3, -7.8);
                ctx.lineTo(0, -5.2);
                ctx.lineTo(3, -7.8);
            }
            ctx.stroke();
        } else {
            ctx.fillStyle = i % 3 ? '#d3ad6b' : '#b8cfc5';
            ctx.beginPath();
            ctx.arc(0, 0, r, 0, TAU);
            ctx.fill();
        }
        ctx.restore();
    }
}
let lost = false,
    renderer,
    W,
    H,
    dpr,
    screenW,
    screenH,
    time = 0,
    progress = 0,
    aim = 0,
    angle = -0.33,
    vel = 0,
    drag = null,
    paused = false,
    prev = 0,
    id = 0,
    dirty = true;
const duration = 1.95;
function resize() {
    if (lost) return;
    const main = $('main');
    dpr = min(2, window.devicePixelRatio || 1);
    screenW = main.clientWidth;
    screenH = main.clientHeight;
    canvas.width = screenW * dpr;
    canvas.height = screenH * dpr;
    canvas.style.width = screenW + 'px';
    canvas.style.height = screenH + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    W = min(stage.clientWidth, Math.ceil(stage.clientHeight * 1.18));
    H = stage.clientHeight;
    renderer.setPixelRatio(dpr);
    renderer.setSize(W, H);
    dirty = true;
    request();
}
function draw() {
    let p = progress,
        q = smooth(0, 0.79, p),
        alpha = smooth(0.835, 1, p),
        lift = mix(0.218, Math.PI / 2, q);
    let st = sin(lift),
        ct = cos(lift),
        fold = smooth(0.39, 0.8, p);
    // Preserve one image pixel per world unit in the final overhead projection.
    let high = max(644 * ct * (1 - smooth(0.41, 0.69, p)), 555 * ct + 50 * st, 274 * st),
        low = 274 * st + 20 * ct;
    let cy = (high - low) / 2,
        zoom = min(W / mix(604, 615, q), H / mix(772, 590, q));
    cam.left = (-W * 0.5) / zoom;
    cam.right = -cam.left;
    cam.top = (H * 0.5) / zoom;
    cam.bottom = -cam.top;
    const target = V(0, ct * cy, -st * cy);
    cam.position.set(0, st * 1900, ct * 1900).add(target);
    cam.up.set(0, ct, -st);
    cam.lookAt(target);
    cam.updateProjectionMatrix();
    const yaw = angle * (1 - smooth(0, 0.71, p));
    root.rotation.y = yaw;
    star.rotation.y = -yaw;
    bend.value = fold;
    const fade = 1 - smooth(0.395, 0.554, p);
    tree.visible = fade > 0.002;
    if (tree.visible) {
        star.scale.setScalar(fade);
        star.position.y = 600 * (0.85 + 0.15 * fade);
        things.scale.setScalar(0.55 + 0.45 * fade);
        trunk.scale.setScalar(fade);
    }
    gifts.visible = p < 0.56;
    for (let item of gifts.children) item.scale.setScalar(1 - smooth(0.32, 0.56, p));
    finders.visible = p > 0.39;
    print.opacity = smooth(0.41, 0.55, p);
    cores.visible = fold > 0.932;
    ground.opacity = 1 - smooth(0.31, 0.46, p);
    pixelScale.value = zoom * dpr;
    dim.value = fade;
    glowTime.value = time;
    const side = zoom * 524;
    disc.style.width = side + 'px';
    disc.style.opacity = alpha;
    disc.style.pointerEvents = p === 1 ? 'auto' : 'none';
    shade.style.width = zoom * 516 + 'px';
    shade.style.height = zoom * (28 + 66 * st) + 'px';
    shade.style.transform = 'translate(-50%,-50%) translateY(' + (cy + 18 * ct + 167 * st) * zoom + 'px)';
    shade.style.opacity = 1 - smooth(0.24, 0.67, p);
    renderer.render(scene, cam);
    snowfall(time);
}
function request() {
    if (!id && !lost && !document.hidden) id = requestAnimationFrame(tick);
}
function tick(ms) {
    id = 0;
    const dt = prev ? min(0.15, (ms - prev) / 1000) : 0;
    prev = ms;
    if (progress !== aim) {
        progress = reduce.matches ? aim : clamp(progress + ((aim ? 1 : -1) * dt) / duration);
        dirty = true;
    }
    if (!paused && !reduce.matches && progress === 0 && !aim && !drag) {
        time += dt;
        vel *= Math.exp(-5 * dt);
        angle += dt * (0.136 + vel);
        dirty = true;
    }
    if (dirty) {
        dirty = false;
        draw();
    }
    if (progress !== aim || (!paused && !reduce.matches && progress === 0 && !drag)) request();
}
function toggle(show) {
    if (lost) return;
    aim = show ? 1 : 0;
    vel = 0;
    drag = null;
    prev = 0;
    angle = Math.atan2(sin(angle), cos(angle));
    let focused = stage === document.activeElement || open === document.activeElement || back === document.activeElement || save === document.activeElement;
    stage.classList.toggle('show', show);
    stage.tabIndex = show ? -1 : 0;
    if (show) {
        stage.removeAttribute('role');
        stage.removeAttribute('aria-label');
    } else {
        stage.setAttribute('role', 'button');
        stage.setAttribute('aria-label', 'Tsuki 的圣诞树，按左右键旋转，按回车键查看微信赞赏码');
    }
    disc.setAttribute('aria-hidden', String(!show));
    $('footer').classList.toggle('scan', show);
    open.hidden = show;
    back.hidden = save.hidden = !show;
    pause.hidden = show || reduce.matches;
    hint.textContent = show ? '微信扫码或长按识别，给 Tsuki 赞赏' : '左右拖动旋转圣诞树';
    if (focused) (show ? back : open).focus({ preventScroll: true });
    dirty = true;
    request();
}
function failed() {
    lost = true;
    cancelAnimationFrame(id);
    stage.querySelector('canvas')?.remove();
    stage.className = 'plain';
    disc.style.cssText = '';
    shade.hidden = true;
    open.hidden = back.hidden = pause.hidden = true;
    save.hidden = false;
    hint.textContent = '微信扫码或长按识别，给 Tsuki 赞赏';
    disc.setAttribute('aria-hidden', 'false');
    stage.removeAttribute('role');
    stage.removeAttribute('aria-label');
    stage.removeAttribute('tabindex');
}
try {
    renderer = new T.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
    stage.insertBefore(renderer.domElement, disc);
    renderer.domElement.addEventListener('webglcontextlost', failed, { once: true });
    resize();
    draw();
    stage.classList.remove('plain');
    toggle(location.hash === '#disc');
    open.onclick = () => toggle(true);
    back.onclick = () => toggle(false);
    pause.onclick = () => {
        paused = !paused;
        pause.setAttribute('aria-label', paused ? '继续飘雪和旋转' : '暂停飘雪和旋转');
        pause.querySelector('path').setAttribute('d', paused ? 'M5 3l10 6-10 6z' : 'M6 3v12m6-12v12');
        prev = 0;
        request();
    };
    stage.addEventListener('pointerdown', (e) => {
        if (!e.isPrimary || e.button !== 0 || aim || progress > 0) return;
        stage.setPointerCapture(e.pointerId);
        vel = 0;
        drag = { x: e.clientX, y: e.clientY, last: e.clientX, t: e.timeStamp, moved: false };
    });
    stage.addEventListener('pointermove', (e) => {
        if (!drag || !e.isPrimary) return;
        if (hypot(e.clientX - drag.x, e.clientY - drag.y) > 5) drag.moved = true;
        if (!drag.moved) return;
        const delta = ((e.clientX - drag.last) * 5) / W;
        angle += delta;
        vel = min(4, max(-4, (delta * 1000) / max(10, e.timeStamp - drag.t)));
        drag.last = e.clientX;
        drag.t = e.timeStamp;
        dirty = true;
        request();
    });
    stage.addEventListener('pointerup', (e) => {
        if (!drag || !e.isPrimary) return;
        if (e.timeStamp - drag.t > 100) vel = 0;
        const tap = !drag.moved;
        drag = null;
        prev = 0;
        if (tap) toggle(true);
        else request();
    });
    stage.addEventListener('pointercancel', () => {
        drag = null;
        vel = 0;
        prev = 0;
        request();
    });
    stage.addEventListener('keydown', (e) => {
        if (aim) return;
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            toggle(true);
        }
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
            e.preventDefault();
            angle += e.key === 'ArrowRight' ? 0.35 : -0.35;
            dirty = true;
            request();
        }
    });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && aim) toggle(false);
    });
    reduce.addEventListener('change', () => {
        prev = 0;
        toggle(!!aim);
    });
    document.addEventListener('visibilitychange', () => {
        if (!document.hidden) {
            prev = 0;
            dirty = true;
            request();
        }
    });
    new ResizeObserver(resize).observe(stage);
    window.addEventListener('resize', resize);
} catch (e) {
    console.warn(e);
    failed();
}
