// Sitt Esmat: small and upright at 71, keeps the lodging house by the boats. A black dress and headscarf, a grey fringed
// shawl crossed in front, a cord belt with her seven keys, and over her forearms a folded blanket for whoever needs a bed.
// Fitted to docs/campaign/reference/views/esmat/*.jpg on the shared skeleton; the sizes are in parts.json there. Named parts: "rig|paint".
import "kit" as kit;
import "body" as body;

const TITLE = "Sitt Esmat";
const EXPECT = #{ height: [1.90, 2.05] }; // the blanket is modelled round the left hand's grip, so it lies at the feet here
const SKIN = 0xdcae88; const SHADE = 0x9c6e56;

// Functions, not constants: `kit` calls back into these, and there `global` would mean its own.
// One black cloth whose planes just tell apart: warm and cool near-blacks, the lightest half as bright again as the darkest.
fn black() { [0x232326, 0x282a30, 0x29282a, 0x2e3138, 0x302f32, 0x343740] } fn ink() { 0x101116 }
fn pleats() { [0x232326, 0x282a30, 0x29282a, 0x2e3138, 0x302f32, 0x343740] }
fn veil() { [0x2a2b30, 0x25262a, 0x2e3138, 0x2b2a2c, 0x363942] }
fn wool() { [0x77787a, 0x6a6b6f, 0x85868b, 0x716e6b, 0x7f8188, 0x303137] } fn soot() { 0x35363c }
fn hemp() { [0x8a5232, 0x5a3220] } fn umber() { 0x2c1912 }
// Half width, depth in front and depth behind of the dress: narrow shoulders, a drawn-in waist, a long straight skirt.
fn table() { [[0.235, 0.276, 0.242, 0.242], [0.42, 0.265, 0.233, 0.231], [0.60, 0.261, 0.227, 0.224], [0.80, 0.246, 0.213, 0.209], [0.90, 0.234, 0.202, 0.198], [0.98, 0.215, 0.189, 0.182], [1.04, 0.192, 0.174, 0.162], [1.07, 0.168, 0.160, 0.145],
    [1.13, 0.181, 0.170, 0.152], [1.19, 0.183, 0.174, 0.154], [1.25, 0.183, 0.173, 0.152], [1.31, 0.181, 0.160, 0.148], [1.37, 0.172, 0.137, 0.138], [1.42, 0.156, 0.112, 0.122], [1.46, 0.120, 0.086, 0.098], [1.50, 0.080, 0.060, 0.074]] }
fn front(x, y) { body::shell_front(table(), x, y) }
fn about(y, deg, out) { body::shell(table(), y, deg, out) }
fn mm(line) { line.map(|p| vec3(p[0], p[1], p[2]) * 0.001) }
fn between(line, at) { let k = min(floor(at).to_int(), line.len() - 2); lerp(line[k], line[k + 1], at - k) }
fn pick(a, b, seed) { kit::hash3(vec3(a * 0.71, b * 1.37, 0.5), seed) }

// Cloth over rows of points in which every four-sided patch has one colour: `tone(k, i)` picks it, 0..1.
// Patches that look down or lie in a fold lean toward `deep`.
fn patches(rows, closed, flip, palette, deep, tone) {
    let n = rows[0].len(); let list = palette.map(|c| hx(c)); let s = hx(deep); let parts = [];
    for i in 0..rows.len() - 1 { for k in 0..if closed { n } else { n - 1 } {
        let b = list[min(floor(tone.call(k, i) * list.len()).to_int(), list.len() - 1)]; let q = (k + 1) % n;
        parts.push(kit::skin([[rows[i][k], rows[i][q]], [rows[i + 1][k], rows[i + 1][q]]], false, flip, 0xffffff).paint_by(|c, m| {
            let l = clamp(0.80 + 0.48 * m.y + 0.10 * abs(m.z), 0.0, 1.0); kit::range(0, 3).map(|j| lerp(s[j], b[j], l)) }));
    } }
    join(parts)
}
// A small solid without hollows: its faces are turned away from its middle.
fn chunk(v, faces) {
    let mid = vec3(0, 0, 0); for p in v { mid += p; } mid = mid * (1.0 / v.len());
    mesh(v, faces.map(|t| { let a = v[t[0]]; if dot(cross(v[t[1]] - a, v[t[2]] - a), a - mid) < 0.0 { [t[0], t[2], t[1]] } else { t } }), 0xffffff)
}
fn block(at, a, b, c) {
    let v = []; for i in [-1.0, 1.0] { for j in [-1.0, 1.0] { for k in [-1.0, 1.0] { v.push(at + a * i + b * j + c * k); } } }
    chunk(v, [[0, 1, 3], [0, 3, 2], [4, 5, 7], [4, 7, 6], [0, 1, 5], [0, 5, 4], [2, 3, 7], [2, 7, 6], [0, 2, 6], [0, 6, 4], [1, 3, 7], [1, 7, 5]])
}

// ---------- Dress ----------
// Corner `k` of 24 round the dress: gathered under the belt, below it every other corner falls into a pleat.
// Those lie nearer to one neighbour, so each pleat has a steep narrow side and a flat wide one and keeps its edge in the town.
fn gown(y, k, out) {
    let folds = [0.6, -0.7, 0.8, -0.4, 0.9, -0.9, 0.5, -0.8, 0.7, -0.6, 0.4, -0.9, 0.8, -0.3, 0.7, -0.8, 0.5, -0.5, 0.9, -0.8, 0.3, -0.7, 0.8, -0.9];
    let d = k * 15.0 + (if k % 2 == 1 { 5.5 * smoothstep(1.06, 0.90, y) } else { 0.0 }); let f = folds[k % 24]; let loose = smoothstep(1.10, 1.15, y) * smoothstep(1.42, 1.36, y);
    let j = kit::hash3(vec3(k * 0.7, y, 0.3), 5.0) - 0.5; let i = kit::hash3(vec3(k * 0.7, y, 0.3), 9.0) - 0.5;
    body::shell(table(), y + 0.040 * i * loose + 0.010 * f * smoothstep(0.30, 0.235, y), d + 8.0 * j * loose, out + f * (0.007 * smoothstep(1.075, 1.03, y) + 0.016 * smoothstep(1.00, 0.45, y)) + 0.012 * j * loose)
}
fn dress() {
    let turn = kit::range(0, 24); let rows = |ys, out| ys.map(|y| turn.map(|k| gown(y, k, out)));
    // Long strokes of one tone run down the pleats, a dark one beside a lighter one, and change once on the way.
    let skirt = patches(rows.call([0.235, 0.315, 0.42, 0.55, 0.68, 0.80, 0.90, 0.98, 1.04, 1.07], 0.0), true, false, pleats(), ink(), |k, i| 0.5 * (k % 2) + 0.5 * pick(k, if i < 2 + (k * 3) % 6 { 0 } else { 1 }, 1.0));
    let chest = patches(rows.call([1.07, 1.13, 1.19, 1.25, 1.31, 1.37, 1.42, 1.46], 0.0), true, false, black(), ink(), |k, i| pick(k, (i + k % 2) / 2, 4.0));
    // The facing inside the hem lies behind the outside in the direction in which the legs push (`way` in people-shaders.ts).
    let hem = rows.call([0.235, 0.315, 0.42], 0.0); let facing = kit::plait([hem[0]] + hem.map(|r| r.map(|p| p - normalize(vec3(p.x * 0.3, 0, p.z + 0.008)) * 0.021)), true, true, 0xffffff, true);
    [skirt.named("skirt|cloth"), facing.paint(0x1b1c21).named("skirt|cloth"), chest.named("trunk|cloth")]
}

// ---------- Belt, cord ends and keys ----------
// Twisted cord: four corners that turn as it goes, light and dark by turns, so its two strands wind round each other.
fn cord(path, r, twist, closed) {
    let n = path.len(); let rows = [];
    for k in 0..n {
        let d = normalize(path[if closed { (k + 1) % n } else { min(k + 1, n - 1) }] - path[if closed { (k + n - 1) % n } else { max(k - 1, 0) }]);
        let s = normalize(cross(vec3(0.02, 0.3, 1), d)); let u = cross(d, s); let w = if type_of(r) == "array" { r[k] } else { r };
        rows.push(kit::range(0, 4).map(|j| { let a = PI() / 2.0 * j + twist * k; path[k] + u * (cos(a) * w) + s * (sin(a) * w) }));
    }
    let ends = []; if closed { rows.push(kit::range(0, 4).map(|j| rows[0][j])); } else { ends = [kit::lid(rows[0], [0, 0, 0], false, umber()), kit::lid(rows[n - 1], [0, 0, 0], true, umber())]; }
    join([patches(rows, true, true, hemp(), umber(), |k, i| if k % 2 == 0 { 0.2 } else { 0.8 })] + ends)
}
fn on(x, y, out) { vec3(x, y, front(x, y) + out) }
fn belt() {
    // It lies over the two ends of the shawl that are tucked into it at the sides.
    let ring = kit::range(0, 32).map(|k| { let d = k * 11.25; let side = abs(if d > 180.0 { d - 360.0 } else { d }); about(1.072 + 0.004 * smoothstep(60.0, 180.0, side), d, 0.004 + 0.012 * smoothstep(30.0, 42.0, side) * smoothstep(78.0, 60.0, side)) });
    let parts = [cord(ring, 0.0112, PI() / 4.0, true)];
    // A flat knot with two ends of unequal length.
    parts.push(cord([on(-0.024, 1.084, 0.012), on(-0.008, 1.082, 0.024), on(0.010, 1.066, 0.026), on(0.022, 1.050, 0.012)], 0.0100, 0.7, false));
    parts.push(cord([on(0.022, 1.088, 0.012), on(0.006, 1.080, 0.030), on(-0.008, 1.062, 0.028), on(-0.012, 1.042, 0.014)], 0.0095, 0.7, false));
    parts.push(cord([on(-0.006, 1.066, 0.016), on(-0.014, 1.030, 0.014), on(-0.025, 0.985, 0.013), on(-0.033, 0.940, 0.012), on(-0.038, 0.900, 0.013), on(-0.040, 0.876, 0.013)], [0.0085, 0.0085, 0.0085, 0.0085, 0.0095, 0.0110], 0.8, false));
    parts.push(cord([on(0.010, 1.060, 0.016), on(0.021, 1.020, 0.014), on(0.028, 0.970, 0.013), on(0.031, 0.920, 0.012), on(0.033, 0.875, 0.012), on(0.034, 0.852, 0.013), on(0.034, 0.830, 0.013)], [0.0085, 0.0085, 0.0085, 0.0085, 0.0085, 0.0095, 0.0110], 0.8, false));
    // The loop that carries the ring, at her left hip.
    let y = [1.092, 1.050, 1.010, 0.982, 1.010, 1.050, 1.092]; let d = [40.0, 41.5, 43.0, 45.0, 47.5, 49.5, 51.0]; let out = [0.026, 0.030, 0.026, 0.018, 0.022, 0.028, 0.026];
    parts.push(cord(kit::range(0, 7).map(|k| about(y[k], d[k], out[k])), 0.0068, 0.8, false));
    [join(parts).named("skirt|cloth")]
}
// A hoop of wire round `mid` in the plane of `a` and `b`.
fn hoop(mid, a, b, r, wire, n, m) {
    let o = normalize(cross(a, b)); let rows = kit::range(0, n + 1).map(|k| { let t = 2.0 * PI() * (k % n) / n; let d = a * cos(t) + b * sin(t); kit::range(0, m).map(|j| { let q = 2.0 * PI() * (j + 0.5) / m; mid + d * (r + wire * cos(q)) + o * (wire * sin(q)) }) });
    kit::skin(rows, true, true, 0xffffff)
}
fn key_ring() {
    let up = vec3(0, 1, 0); let at = 46.0; let mid = about(0.941, at, 0.020); let out = normalize(about(0.94, at, 0.02) - about(0.94, at, 0.0)); let side = normalize(cross(up, out));
    let parts = [kit::formed(hoop(mid, side, up, 0.0395, 0.0056, 16, 5), 0x8c8a88, 0x35353a, 0.35, 61.0)];
    // Seven of them, longest in the middle: [turn round the hip where the tip hangs, length, how far it stands off, side of the bit].
    let k = 0;
    for q in [[29.0, 0.118, 0.012, -1.0], [35.0, 0.132, 0.022, -1.0], [40.5, 0.124, 0.011, 1.0], [45.5, 0.150, 0.023, -1.0], [51.0, 0.130, 0.012, 1.0], [56.0, 0.138, 0.021, 1.0], [61.5, 0.112, 0.012, 1.0]] {
        let a = radians(-150.0 + 20.0 * k); let bow = mid + side * (cos(a) * 0.0400) + up * (sin(a) * 0.0400 - 0.0065) + out * (if k % 2 == 0 { -0.004 } else { 0.006 });
        let tip = about(bow.y - q[1], q[0], q[2]); let d = normalize(tip - bow); let o = normalize(out - d * dot(out, d)); let s = cross(o, d) * q[3]; let shade_ = [0x888583, 0x74747a, 0x9a9691, 0x807d7f][k % 4];
        let shaft = body::bar([bow + d * 0.010, bow + d * 0.026, tip], [0.0066, 0.0048, 0.0046], 4, o, 0xffffff);
        let bit = [block(tip - d * 0.007 + s * 0.0100, s * 0.0085, d * 0.0046, o * 0.0028), block(tip - d * 0.022 + s * 0.0085, s * 0.0070, d * 0.0040, o * 0.0028)];
        parts.push(kit::formed(join([hoop(bow, s, d, 0.0120, 0.0042, 7, 3), shaft] + bit), shade_, 0x333338, 0.4, 62.0 + k)); k += 1;
    }
    [join(parts).named("skirt|metal")]
}

// ---------- Shawl ----------
// One side of the shawl from the middle of the back to the end that is tucked in at the other side of the waist. Corners run from
// the edge at the neck (turned in, then rolled over) down to the hem. Where the third number is missing the cloth lies on the dress.
fn half_shawl(over) {
    let lift = if over { 26 } else { 13 }; let lay = |p, up| if p.len() == 3 { mm([p])[0] } else { let y = p[1] * 0.001; let x = p[0] * 0.001; vec3(x, y, front(x, y) + (lift + up) * 0.001) };
    let cloth = [
        [[0, 1484, -92], [0, 1503, -110], [0, 1470, -138], [0, 1404, -164], [0, 1318, -180], [0, 1222, -188], [0, 1130, -187]],
        [[50, 1486, -84], [55, 1506, -101], [62, 1472, -128], [80, 1412, -160], [92, 1338, -167], [98, 1262, -182], [103, 1190, -177]],
        [[84, 1489, -64], [94, 1509, -77], [108, 1474, -99], [146, 1424, -121], [176, 1366, -142], [192, 1306, -147], [204, 1249, -152]],
        [[98, 1492, -38], [111, 1511, -45], [133, 1476, -58], [194, 1447, -78], [238, 1402, -84], [270, 1350, -97], [298, 1302, -92]],
        [[100, 1490, -8], [114, 1508, -10], [141, 1479, -14], [205, 1452, -20], [253, 1413, -13], [292, 1368, -20], [326, 1322, -14]],
        [[94, 1478, 24], [107, 1494, 28], [136, 1464, 34], [197, 1437, 38], [240, 1392, 55], [274, 1343, 49], [300, 1302, 54]],
        [[78, 1446, 66], [89, 1462, 73], [116, 1426, 88], [160, 1384, 97], [195, 1340, 112], [222, 1299, 108], [240, 1264, 104]],
        [[48, 1394, 104], [56, 1410, 114], [86, 1376, 133], [118, 1340, 142], [146, 1306, 154], [168, 1272, 152], [182, 1240, 146]],
        [[-6, 1330], [2, 1343], [36, 1312], [62, 1284], [84, 1252], [104, 1224], [124, 1202]],
        [[-50, 1252], [-46, 1266], [-14, 1240], [8, 1222], [28, 1202], [46, 1182], [60, 1168]],
        [[-98, 1180], [-94, 1192], [-68, 1176], [-50, 1164], [-34, 1152], [-18, 1141], [-4, 1130]],
        [[-136, 1120], [-134, 1130], [-118, 1120], [-104, 1113], [-92, 1107], [-80, 1101], [-68, 1095]],
        [[-160, 1070], [-158, 1076], [-150, 1072], [-142, 1070], [-134, 1068], [-126, 1066], [-118, 1064]],
    ]; let columns = []; let k = 0;
    // Folds run from the neck to the hem and wander a little to the side on the way.
    for c in cloth { let r = []; for j in 0..7 {
        let p = lay.call(c[j], [-7.0, 4.0, -3.0, 2.0, -2.0, 2.0, 0.0][j]); let deep = [0.0, 0.0, 0.004, 0.007, 0.008, 0.007, 0.004][j] * (if k < 8 { 1.0 } else { 0.6 });
        r.push(p + normalize(vec3(p.x, 0.05, p.z)) * (deep * (0.5 + sin(k * 2.3 + j * 0.8 + 0.6)))); } r.insert(3, lerp(r[2], r[3], 0.16) + normalize(vec3(r[2].x, 0.05, r[2].z)) * -0.002); columns.push(r); k += 1; }
    columns
}
// Where a point lies about her upper arm: how far along it, out from it and before it, and the arm's own directions.
fn arm_at(p) {
    let side = if p.x < 0.0 { -1.0 } else { 1.0 }; let s = body::shoulder(); let l = length(body::elbow() - s); let d = (body::elbow() - s) * (1.0 / l); let o = normalize(cross(vec3(0, 0, 1), d)); let f = cross(d, o);
    let q = vec3(p.x * side, p.y, p.z) - s; let a = dot(q, o); let b = dot(q, f); let turned = |v| vec3(v.x * side, v.y, v.z);
    #{ t: dot(q, d) / l, a: a, b: b, along: turned.call(d), side: turned.call(o), before: turned.call(f), out: turned.call(normalize(o * fmax(a, 0.001) + f * b)) }
}
// Moves a point that would be inside the sleeve out to `off` above it.
fn off_sleeve(p, off) {
    let q = arm_at(p); let rows = sleeve_rows(); let w = interp(q.t, rows.map(|r| r[0]), rows.map(|r| r[1])) + off; let h = interp(q.t, rows.map(|r| r[0]), rows.map(|r| r[2])) + off;
    let k = sqrt((q.a / w) ** 2 + (q.b / h) ** 2); if k >= 1.0 || k < 0.001 { p } else { p + (q.side * q.a + q.before * q.b) * (1.0 / k - 1.0) }
}
fn shawl() {
    let left = half_shawl(false); let right = half_shawl(true).map(|c| c.map(|p| vec3(-p.x, p.y, p.z)));
    // From the end of her left side round her left arm and the back to the end of her right side, which lies on top.
    let columns = []; for k in 0..13 { columns.push(left[12 - k]); } for k in 1..13 { columns.push(right[k]); }
    let rows = kit::range(0, 8).map(|j| columns.map(|c| c[7 - j]));
    let tones = [[0, 0, 3, 1, 5, 2, 2], [4, 0, 0, 1, 5, 4, 2], [3, 3, 1, 1, 5, 2, 4], [0, 4, 4, 3, 5, 4, 2], [1, 3, 0, 1, 5, 2, 2], [4, 4, 0, 1, 5, 4, 4], [0, 1, 1, 3, 5, 2, 4]];
    let cloth = kit::sheet(rows, 0.0055, false, 0xffffff, 0xffffff);
    let parts = [patches(rows, false, false, wool(), soot(), |k, i| tones[(k * 5 + k / 4) % 7][i] / 6.0 + 0.08).named("trunk|cloth"),
        kit::facets(cloth.rim, 0x5e5f64, 0.2, 71.0).named("trunk|cloth"), kit::facets(cloth.inside, 0x3f4046, 0.2, 72.0).named("trunk|cloth")];
    // The fringe: threads twisted into drops that hang from the hem, close together, no two quite alike.
    let hem = columns.map(|c| c[7]); let run = [0.0]; for k in 1..hem.len() { run.push(run[k - 1] + length(hem[k] - hem[k - 1])); }
    let n = 80; let drops = [];
    for i in 0..n {
        let s = (i + 0.5) / n * run[run.len() - 1]; let k = 0; while k < run.len() - 2 && run[k + 1] < s { k += 1; }
        // What her right side covers has no fringe that could show.
        if k >= 2 && k < 22 { let p = lerp(hem[k], hem[k + 1], (s - run[k]) / (run[k + 1] - run[k])); if k < 4 && p.x > -0.02 { continue; }
            let r = pick(i, 3, 2.0); let e = pick(i, 7, 5.0) - 0.5; let along = normalize(hem[k + 1] - hem[k]); let o = normalize(vec3(p.x, 0, p.z + 0.008)); let w = 0.0094 + 0.0018 * r; let long = 0.045 + 0.013 * r; if k < 6 || k > 19 { long = clamp(p.y - 1.086, 0.012, long); }
            // Over an arm the threads lie along the sleeve; everywhere else they hang straight down.
            let lies = smoothstep(0.24, 0.29, abs(p.x)); let hang = vec3(0, -1, 0); if lies > 0.0 { let q = arm_at(p); hang = normalize(lerp(hang, q.along, lies * 0.4)); o = normalize(lerp(o, q.out, lies)); }
            let flat = normalize(vec3(along.x, along.y * 0.3, along.z)); flat = normalize(flat - hang * dot(flat, hang)); if lies > 0.0 { flat = normalize(flat - o * dot(flat, o)); } let mid = p + hang * (long * 0.62) + flat * (e * 0.006) + o * 0.001; let list = [0x6b6c70, 0x7c7d82, 0x5b5c61, 0x747270];
            let end = p + hang * long + flat * (e * 0.010) + o * 0.001;
            if lies > 0.0 { mid = off_sleeve(mid, 0.004); end = off_sleeve(end, 0.001); }
            let v = [p - hang * 0.004 - o * 0.001, mid - flat * w, mid + flat * w, mid + o * (w * 0.80), end - flat * (w * 0.62), end + flat * (w * 0.55)];
            // A drop bent over the arm is hollow below, so `chunk` cannot tell its outside: its faces are turned by hand.
            let faces = [[0, 3, 1], [0, 2, 3], [0, 1, 2], [1, 3, 4], [3, 5, 4], [3, 2, 5], [1, 4, 2], [2, 4, 5]]; if dot(cross(flat, hang), o) < 0.0 { faces = faces.map(|t| [t[0], t[2], t[1]]); }
            drops.push(mesh(v, faces, 0xffffff).paint(list[(i * 7 + i / 3) % 4])); }
    }
    parts.push(join(drops).named("trunk|cloth")); parts
}

// ---------- Arms ----------
// Along the arm (0 shoulder, 1 elbow, 2 wrist), half width across and half depth.
fn sleeve_rows() { [[-0.02, 0.004, 0.004], [0.00, 0.026, 0.040], [0.17, 0.034, 0.047], [0.42, 0.038, 0.049], [0.70, 0.053, 0.061], [0.98, 0.060, 0.067], [1.20, 0.062, 0.067], [1.42, 0.060, 0.066], [1.64, 0.055, 0.061], [1.79, 0.045, 0.051]] }
fn sleeves() {
    let rows = sleeve_rows();
    let m = kit::braid(rows.len(), 9, true, 0xffffff, |k, a| {
        let r = rows[k]; let j = (kit::hash3(vec3(sin(a), k * 0.41, cos(a)), 7.0) - 0.5) * 0.013; body::arm(r[0] + (if k > 2 && k < 8 { j * 6.0 } else { 0.0 }), a, r[1] + j, r[2] + j) });
    let parts = kit::both(kit::patchwork(m, black(), ink(), 0.22, 31.0), "arm*|cloth"); let ring = |t, w| body::arm_ring(t, w, w + 0.005, 10);
    // A buttoned cuff, a little wider than what is gathered into it.
    let cuff = kit::skin([ring.call(1.775, 0.044), ring.call(1.785, 0.0505), ring.call(1.950, 0.0495), ring.call(1.955, 0.0430)], true, true, 0xffffff);
    parts += kit::both(kit::patchwork(cuff, [0x2f3138, 0x29292d, 0x343740], ink(), 0.2, 32.0), "arm*|cloth");
    let inside = kit::skin([ring.call(1.955, 0.0430), ring.call(1.80, 0.036), ring.call(1.80, 0.002)], true, true, 0xffffff); parts += kit::both(kit::facets(inside, 0x1a1b20, 0.2, 34.0), "arm*|cloth");
    let wrist = kit::skin([[1.76, 0.028, 0.031], [1.90, 0.024, 0.028], [2.07, 0.013, 0.017]].map(|r| body::arm_ring(r[0], r[1], r[2], 8)), true, true, 0xffffff);
    parts + kit::both(kit::formed(wrist, global::SKIN, global::SHADE, 0.18, 35.0), "arm*|skin")
}
fn hands() {
    let m = body::hand(0.95, 0.94).scale(0.90, 0.92, 0.90).rotate("y", -38.0).rotate("z", 24.0).move(body::wrist() + vec3(0.009, -0.014, 0.0));
    kit::both(kit::formed(m, global::SKIN, global::SHADE, 0.22, 41.0), "hand*|skin")
}

// ---------- Stockings and shoes ----------
fn feet() {
    // Ribbed grey stockings that wrinkle a little above the shoe. The paint draws the ribs.
    let shin = [[0.42, 0.054, 0.058, -0.020], [0.25, 0.051, 0.056, -0.020], [0.185, 0.046, 0.051, -0.018], [0.140, 0.045, 0.0535, -0.0165], [0.118, 0.042, 0.054, -0.016], [0.085, 0.039, 0.0555, -0.0145], [0.055, 0.035, 0.047, -0.012]].map(|r| kit::range(0, 10).map(|k| { let a = k * PI() / 5.0; vec3(0.102 + sin(a) * r[1], r[0], r[3] + cos(a) * r[2]) }));
    shin.reverse(); let parts = kit::both(kit::formed(kit::skin(shin, true, false, 0xffffff), 0x7e7f83, 0x494a50, 0.2, 51.0), "leg*|band");
    // Arches along the foot: [z, half width, height]. The stocking rises out of a low shoe.
    let arch = |r| [[1, 0], [1.02, 0.30], [0.92, 0.66], [0.52, 0.95], [0, 1.0], [-0.52, 0.95], [-0.90, 0.66], [-0.98, 0.30], [-0.97, 0]].map(|q| vec3(q[0] * r[1] + 0.006 * clamp(r[0] / 0.2, 0.0, 1.0), 0.018 + q[1] * (r[2] - 0.018), r[0] * 0.93));
    let full = |ring| join([kit::skin(ring, false, false, 0xffffff), kit::lid(ring[ring.len() - 1], [0, 0, 0.003], false, 0xffffff), kit::lid(ring[0], [0, 0, -0.004], true, 0xffffff)]);
    let put = |m| m.rotate("y", 7.0).move(0.101, 0, -0.012);
    let shoe = [[-0.074, 0.022, 0.070], [-0.062, 0.036, 0.080], [-0.038, 0.043, 0.074], [0.000, 0.045, 0.058], [0.050, 0.048, 0.050], [0.090, 0.051, 0.062], [0.128, 0.053, 0.056], [0.174, 0.044, 0.046], [0.204, 0.020, 0.034]].map(|r| arch.call(r));
    let foot = [[-0.062, 0.021, 0.075], [-0.035, 0.036, 0.095], [0.010, 0.039, 0.124], [0.050, 0.041, 0.090], [0.078, 0.038, 0.072], [0.108, 0.030, 0.052]].map(|r| arch.call(r));
    parts += kit::both(kit::formed(put.call(full.call(foot)), 0x7e7f83, 0x494a50, 0.2, 54.0), "foot*|band");
    parts += kit::both(kit::formed(put.call(full.call(shoe)), 0x3a3b44, 0x17181f, 0.6, 52.0), "foot*|leather");
    // The strap over the instep with its button on the outer side.
    // It follows the stocking 1 mm off, corner `j` of the arch at `z` along the foot, and runs into the shoe at both ends.
    let over = |j, z| { let zs = foot.map(|r| r[4].z / 0.93); vec3(interp(z, zs, foot.map(|r| r[j].x)), interp(z, zs, foot.map(|r| r[j].y)), z * 0.93) };
    let path = [vec3(0.0465, 0.032, 0.026), over.call(2, 0.040), over.call(3, 0.052), over.call(4, 0.058), over.call(5, 0.052), over.call(6, 0.040), vec3(-0.0425, 0.032, 0.026)];
    path = path.map(|p| p + normalize(vec3(p.x * 1.4, p.y - 0.045, 0.030)) * 0.001);
    let strap = kit::strap(path, path.map(|p| vec3(p.x * 1.4, p.y - 0.045, 0.030)), 0.0155, 0.0050, false, 0xffffff);
    parts += kit::both(kit::formed(put.call(strap), 0x3f404a, 0x1a1b22, 0.4, 55.0), "foot*|leather"); parts += kit::both(put.call(kit::button(path[1] + vec3(0.005, 0.002, 0.003), [1, 0.35, 0.35], 0.0062, 0x565964)), "foot*|metal");
    // A thin sole and a low heel, a little wider than the shoe.
    let edge = shoe.map(|r| r[8]); edge.reverse(); edge = shoe.map(|r| r[0]) + edge; let line = |y, grow| edge.map(|p| vec3(p.x * grow, y, 0.055 + (p.z - 0.055) * (1.0 + (grow - 1.0) * 0.4)));
    let sole = join([kit::skin([line.call(0.0, 1.0), line.call(0.004, 1.06), line.call(0.018, 1.05), line.call(0.020, 0.96)], true, true, 0xffffff), kit::lid(line.call(0.0, 1.0), [0, 0, 0], false, 0xffffff)]);
    parts + kit::both(put.call(sole).paint(0x22232a), "foot*|leather")
}

// ---------- Head ----------
fn head() {
    // An old, narrow face: cheeks that have sunk under high bones, a long nose with a dropped tip, a firm small chin.
    let moves = #{ C1: [0, 1692, 119.5], C2: [0, 1664, 122.5], C3: [0, 1648, 119.5], C4: [0, 1624, 136.5], C5: [0, 1602, 148], C6: [0, 1590.5, 143], C7: [0, 1587.5, 126], D1: [11.5, 1666.5, 122], D2: [45, 1672, 106], D4: [12, 1655, 117],
        N1: [5.5, 1648, 117.5], N2: [7, 1624, 132], N3: [9.5, 1603, 143.5], N4: [9.5, 1592.5, 140], N5: [18, 1611, 119], N6: [22, 1599, 117], N7: [18.5, 1590.5, 117], N8: [8, 1587.5, 125],
        C10: [0, 1558.5, 127.5], C11: [0, 1550, 116.5], C12: [0, 1537, 123.5], C13: [0, 1518, 118], C14: [0, 1506, 82], M2: [32, 1570.5, 103], M4: [12, 1558.5, 125], M5: [24, 1552, 112],
        K1: [23, 1627, 108], K2: [48, 1621, 105], K3: [69, 1631, 77], K4: [81, 1634, 40], K5: [32, 1599, 112.5], K6: [54, 1595, 94], K7: [52, 1560, 89], T3: [78, 1655, 42],
        J1: [20, 1535, 118.5], J2: [20, 1517, 111], J3: [49, 1530, 84], J4: [67, 1555, 38], J5: [78, 1589, 18], J6: [81, 1627, 22], J7: [73, 1587, 58], U1: [25, 1506, 74], U2: [47, 1520, 46], U3: [62, 1546, 0] };
    let half = body::half_head(moves, |p| p); let parts = [kit::sculpted(join([half, half.mirror_x()]), 0xffffff, 0xa87664, 0.08, 80.0).named("head|face")];
    // White hair, parted in the middle and drawn back flat on both sides.
    let hair = [[[0, 1722, 109], [26, 1719, 105.5], [48, 1705, 91], [67, 1681, 68], [80, 1650, 42]], [[0, 1741, 110], [28, 1738, 108], [55, 1718, 90], [75, 1686, 64], [85, 1648, 40]], [[0, 1768, 92], [36, 1757, 84], [65, 1724, 62], [83, 1676, 42], [87, 1640, 30]]].map(|r| mm(r));
    parts += kit::both(kit::facets(kit::skin(hair, false, false, 0xffffff), 0xd9d8d6, 0.22, 81.0), "head|hair"); parts + scarf()
}
fn scarf() {
    // Loops from the crown down past the cheek to the chin, stepping back from the face to the nape. The last corners are tucked in below.
    let loops = [
        [[0, 1752, 89], [36, 1741, 79], [61, 1714, 55], [75, 1671, 33], [78, 1627, 16], [73, 1580, 12], [58, 1537, 36], [33, 1513, 64], [0, 1504, 77]], [[0, 1765, 101], [41, 1753, 89], [70, 1721, 66], [87, 1675, 43], [94, 1627, 29], [91, 1577, 27], [73, 1530, 48], [42, 1502, 77], [0, 1492, 89]],
        [[0, 1777, 85], [47, 1763, 74], [81, 1726, 50], [102, 1676, 23], [110, 1623, 7], [107, 1569, 5], [90, 1516, 26], [52, 1487, 56], [0, 1476, 78]], [[0, 1785, 38], [50, 1775, 30], [88, 1739, 12], [111, 1681, -12], [121, 1622, -26], [119, 1557, -29], [106, 1503, -10], [71, 1477, 14], [0, 1470, 42]],
        [[0, 1782, -14], [48, 1773, -20], [84, 1737, -34], [108, 1684, -54], [120, 1621, -68], [118, 1553, -72], [106, 1505, -52], [70, 1478, -30], [30, 1476, -10]], [[0, 1762, -66], [40, 1752, -71], [69, 1716, -87], [91, 1663, -107], [102, 1604, -121], [101, 1546, -120], [90, 1510, -92], [58, 1482, -60], [26, 1478, -36]],
        [[0, 1736, -99], [21, 1728, -103], [39, 1694, -121], [51, 1645, -139], [57, 1595, -150], [58, 1545, -146], [50, 1514, -110], [36, 1484, -74], [18, 1478, -52]], [[0, 1731, -103], [0, 1722, -107], [0, 1688, -127], [0, 1641, -146], [0, 1593, -157], [0, 1542, -152], [0, 1515, -116], [0, 1484, -80], [0, 1478, -58]]].map(|r| mm(r));
    // Between the loops the cloth sinks into soft folds that deepen toward the neck.
    let rows = [];
    for i in 0..loops.len() {
        if i > 3 && i < 7 { let fold = []; for j in 0..9 { let m = lerp(loops[i - 1][j], loops[i][j], 0.60); let out = normalize(vec3(m.x, (m.y - 1.64) * 0.6, m.z)); fold.push(m - out * [0.0, 0.001, 0.003, 0.006, 0.009, 0.010, 0.004, 0.0, 0.0][j]); } rows.push(fold); }
        rows.push(loops[i]);
    }
    let other = |r| r.map(|q| q.map(|p| vec3(-p.x, p.y, p.z))); let long = |s| |k, i| pick(i, (k + i % 2) / 3, s);
    let parts = [join([patches(rows, false, false, veil(), ink(), long.call(6.0)), patches(other.call(rows), false, true, veil(), ink(), long.call(8.0))]).named("head|cloth")];
    // One end is wound under the chin, in folds that sag in front and go up behind the ears under the hood.
    let sag = [[[0, 1384, 128], [40, 1400, 114], [70, 1428, 84], [88, 1456, 50], [95, 1474, 10], [92, 1480, -28], [82, 1484, -58]], [[0, 1404, 132], [43, 1417, 119], [77, 1445, 90], [98, 1473, 54], [104, 1498, 16], [104, 1520, -16], [92, 1538, -44]],
        [[0, 1420, 117], [39, 1431, 106], [71, 1456, 81], [92, 1485, 49], [101, 1512, 16], [101, 1538, -12], [90, 1558, -36]], [[0, 1440, 125], [39, 1449, 115], [72, 1471, 90], [95, 1499, 57], [104, 1526, 24], [105, 1552, -6], [94, 1572, -32]],
        [[0, 1455, 109], [35, 1463, 101], [66, 1482, 80], [88, 1507, 51], [99, 1534, 22], [101, 1559, -4], [91, 1580, -28]], [[0, 1474, 117], [34, 1481, 108], [64, 1497, 86], [88, 1521, 56], [101, 1547, 26], [103, 1571, -2], [93, 1591, -26]],
        [[0, 1488, 101], [29, 1493, 95], [57, 1507, 78], [79, 1529, 54], [93, 1554, 27], [97, 1577, 0], [89, 1597, -22]], [[0, 1498, 76], [25, 1501, 72], [48, 1512, 60], [68, 1531, 41], [82, 1555, 18], [88, 1578, -6], [84, 1598, -28]]].map(|r| mm(r));
    let tones = [[3, 3, 3, 1, 0, 0, 2, 2, 2, 1, 0], [1, 1, 4, 4, 2, 2, 4, 4, 3, 1, 1], [3, 0, 0, 1, 1, 0, 1, 1, 0, 3, 3], [1, 2, 2, 4, 4, 2, 2, 4, 4, 2, 1], [0, 1, 1, 0, 3, 3, 1, 1, 0, 0, 3], [1, 4, 4, 2, 2, 4, 4, 2, 2, 1, 1], [3, 3, 1, 1, 0, 0, 1, 1, 3, 3, 0]];
    let slant = [0.02, 0.05, 0.07, 0.09, 0.07, 0.04, 0.0, 0.0];
    let across = kit::range(0, sag.len()).map(|i| linspace(-6, 6, 12).map(|t| { let u = t + 0.30 * sin(i * 2.1) * (1.0 - t * t / 36.0); let p = between(sag[i], abs(u)); let x = if u < 0.0 { -p.x } else { p.x }; vec3(x, p.y + slant[i] * x * smoothstep(0.12, 0.06, p.x), p.z) }));
    parts.push(patches(across, false, false, veil(), ink(), |k, i| tones[i][k] / 5.0 + 0.1).named("scarf|cloth")); parts
}

// ---------- The blanket ----------
// Folded twice and once more: four thick layers with round folds in front, 51 x 38 x 16 cm here, and so about 45 x 34 x 14 in the town
// at her scale. It belongs to the left hand, but is laid out in her own directions (x to her left, y up, z ahead) from its middle, and `held`
// turns it to that hand: the palm is up, the fingers point ahead and 14 degrees inward, and the middle of the
// blanket is 11.9 cm to her right of the grip, 9.9 cm above it and 1.1 cm further out, over the middle of both forearms.
fn held(p) { let d = p + vec3(-0.119, 0.099, 0.011); vec3(-0.9707 * d.x - 0.2402 * d.z, -0.2402 * d.x + 0.9707 * d.z, d.y) }
fn blanket() {
    let xs = [-0.250, -0.243, -0.172, -0.146, -0.118, -0.078, -0.050, -0.024, 0.050, 0.135, 0.243, 0.250]; let blue = [2, 4, 6]; let th = 0.155 / 4.0;
    let ahead = [0.190, 0.181, 0.193, 0.184]; let behind = [-0.186, -0.190, -0.180, -0.187]; let slip = [0.004, -0.005, 0.003, -0.002];
    // The outline from the side, [z, up, layer], round from below: under it, up the folds in front, back over the top and down behind.
    let line = [[-0.09, 0.0, 0], [0.09, 0.0, 0]];
    for l in 0..4 { let y = l * th; let f = ahead[l]; line += [[f - 0.026, y + 0.0015, l], [f - 0.006, y + 0.0065, l], [f, y + 0.020, l], [f - 0.007, y + th - 0.006, l]]; }
    line += [[ahead[3] - 0.030, 0.155, 3], [0.06, 0.158, 3], [-0.07, 0.156, 3]];
    for l in [3, 2, 1, 0] { let y = l * th; let b = behind[l]; line += [[b + 0.010, y + th - 0.004, l], [b, y + 0.018, l]]; } line += [[-0.168, 0.0, 0]];
    let point = |q, c| {
        let x = xs[c] + (if c > 1 && c < 10 { slip[q[2]] } else { 0.0 }); let e = (abs(x) / 0.25) ** 4; let low = 1.0 - q[1] / 0.155;
        // It sags between the forearms and beyond them, the corners are rounded, and the top is not quite flat.
        vec3(x * (1.0 - 0.03 * smoothstep(0.15, 0.19, abs(q[0]))), q[1] - 0.0775 - 0.007 * e - 0.009 * low * cos(x * 19.0) ** 2 + 0.003 * sin(x * 31.0 + q[0] * 17.0) * (1.0 - low), q[0] * (1.0 - 0.035 * e) + 0.003 * sin(x * 23.0 + q[2] * 2.0) * smoothstep(0.1, 0.18, abs(q[0])))
    };
    let rows = line.map(|q| kit::range(0, 12).map(|c| point.call(q, c))); rows.push(rows[0]);
    let parts = []; let cream = [0xe9dfc8, 0xdfd3b8, 0xf0e8d6, 0xe3d8c2]; let sky = [0x3f5f94, 0x456699, 0x3a588a];
    let tones = |k, i| pick(k, line[i % line.len()][2] + (if i > 20 { 5 } else { 0 }), 3.0);
    for c in 0..11 { let strip = rows.map(|r| [r[c], r[c + 1]]); parts.push(patches(strip, false, false, if blue.contains(c) { sky } else { cream }, if blue.contains(c) { 0x22355c } else { 0x8f8068 }, |k, i| tones.call(c, i))); }
    // Seen from its sides, every layer is a doubled edge of cloth.
    for l in 0..4 { for s in [0, 11] {
        let ring = []; for q in line { let y = q[1] - l * th; if (q[2] == l || (q[2] == l + 1 && q[0] > 0.0 && y < th + 0.003) || (q[2] == l - 1 && q[0] < 0.0 && y > -0.006 && l > 0)) { ring.push(point.call(q, s)); } }
        // It bulges toward a ridge along its middle.
        let x = if s == 0 { -0.0125 } else { 0.0125 }; let mid = |z| point.call([z, (l + 0.5) * th, l], s) + vec3(x, 0, 0); let n = ring.len(); let v = ring + [mid.call(0.150), mid.call(-0.150)]; let f = []; let near = |k| if v[k].z > 0.0 { n } else { n + 1 };
        for k in 0..n { let q = (k + 1) % n; f.push([k, q, near.call(q)]); if near.call(k) != near.call(q) { f.push([k, near.call(q), near.call(k)]); } }
        parts.push(kit::facets(mesh(v, if s == 0 { f } else { f.map(|t| [t[2], t[1], t[0]]) }, 0xffffff), if l % 2 == 0 { 0xc6b897 } else { 0xe2d7be }, 0.12, 90.0 + l));
    } }
    [join(parts).map_vertices(|p| held(p)).named("heldL|cloth")]
}

fn figure() { kit::all([dress(), belt(), key_ring(), shawl(), sleeves(), hands(), feet(), head()]) }
fn build() { join([figure()] + blanket()) }
