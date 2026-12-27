// Samira: a wedding singer who has stopped singing, in an open camel coat over a wine-red gown with petals at its hem.
// Fitted to docs/campaign/reference/people/samira-*.png and views/samira on the shared skeleton. Named parts: "rig|paint".
import "kit" as kit;
import "body" as body;

const TITLE = "Samira";
const EXPECT = #{ height: [1.76, 1.82] };
const SKIN = 0xd6a077; const GOLD = 0xc79a45;
// The grey streak starts at her right temple, as every picture shows it; 1.0 puts it on her left.
const STREAK = -1.0;

// Functions, not constants: `kit` calls back into these, and there `global` would mean its own.
fn camel() { [0xc49c6a, 0xb98f5f, 0xcaa474, 0xbf9565, 0xb58a5c] }
fn umber() { 0x76543a }
fn wine() { [0x6d2039, 0x621b34, 0x772541, 0x68203c] }
fn plum() { 0x35101f }
fn rose() { [0xb45a6c, 0xa95264, 0xbe6677, 0xae5a70] }
// Half width, depth in front and depth behind: the coat, the gown under it, the petals and the skirt under those.
fn table() { [[0.440, 0.263, 0.208, 0.213], [0.60, 0.246, 0.196, 0.195], [0.75, 0.225, 0.181, 0.171], [0.90, 0.204, 0.166, 0.145], [1.00, 0.184, 0.158, 0.122], [1.10, 0.164, 0.152, 0.107],
    [1.20, 0.166, 0.151, 0.110], [1.28, 0.176, 0.153, 0.120], [1.34, 0.190, 0.140, 0.126], [1.39, 0.201, 0.115, 0.128], [1.43, 0.206, 0.090, 0.123], [1.468, 0.152, 0.070, 0.106], [1.498, 0.092, 0.053, 0.090]] }
fn slip() { [[0.460, 0.205, 0.192, 0.172], [0.62, 0.200, 0.181, 0.160], [0.75, 0.192, 0.168, 0.146], [0.90, 0.180, 0.153, 0.124], [1.02, 0.158, 0.144, 0.104], [1.12, 0.147, 0.138, 0.092],
    [1.20, 0.150, 0.138, 0.095], [1.28, 0.158, 0.140, 0.104], [1.34, 0.168, 0.127, 0.108], [1.39, 0.176, 0.102, 0.108], [1.43, 0.168, 0.078, 0.104], [1.470, 0.110, 0.062, 0.084]] }
fn flare() { [[0.160, 0.270, 0.236, 0.228], [0.230, 0.266, 0.226, 0.220], [0.340, 0.240, 0.204, 0.200], [0.450, 0.210, 0.182, 0.176], [0.560, 0.196, 0.170, 0.158], [0.660, 0.188, 0.160, 0.146]] }
fn coat(y, deg, out) { body::shell(table(), y, deg, out) }
fn front(x, y) { body::shell_front(table(), x, y) }
fn edge(y) { interp(y, [0.436, 0.62, 0.90, 1.13, 1.38, 1.498], [0.110, 0.093, 0.076, 0.062, 0.068, 0.076]) }
fn mm(list) { list.map(|p| vec3(p[0], p[1], p[2]) * 0.001) }
fn wool(m, seed) { kit::patchwork(m, camel(), umber(), 0.14, seed) }

// ---------- Coat ----------
// One open sheet from edge to edge round the back. The part below the waist swings; its hem dips in front and behind.
fn gown_coat() {
    let parts = [];
    let wrap = |ys| ys.map(|y| { let turn = body::shell_turn(table(), y, edge(y));
        linspace(turn, 360.0 - turn, 22).map(|d| { let low = smoothstep(0.90, 0.440, y); let c = cos(radians(d));
            let p = coat(y, d, 0.007 * low * sin(radians(d * 5.0 + 90.0)) + 0.006 * (kit::hash3(vec3(d * 0.013, y, 0.4), 5.0) - 0.5));
            if y < 0.441 { p.y += 0.022 * (1.0 - c * c); } p }) });
    let low = kit::sheet(wrap.call([0.440, 0.50, 0.58, 0.69, 0.81, 0.93, 1.05]), 0.007, false, 0xffffff, 0xffffff);
    let high = kit::sheet(wrap.call([1.05, 1.15, 1.25, 1.33, 1.39, 1.43, 1.468, 1.498]), 0.007, false, 0xffffff, 0xffffff);
    parts.push(wool(low.out.drop_where(|c| c.y > 1.046), 1.0).named("skirt|cloth")); parts.push(kit::facets(low.inside, 0x6b4a36, 0.2, 2.0).named("skirt|cloth"));
    parts.push(wool(high.out.drop_where(|c| c.y < 1.054), 3.0).named("trunk|cloth"));    // its lining never shows; no rims at the waist, or the outline draws a line there
    parts
}

// The place on the coat's shoulder at x and z, `gap` above the cloth.
fn crown(x, z, gap) {
    let low = 1.39; let high = 1.498; let t = table(); let ys = t.map(|r| r[0]); let k = if z > -0.008 { 2 } else { 3 };
    for i in 0..14 { let y = (low + high) * 0.5; let w = interp(y, ys, t.map(|r| r[1])); let d = interp(y, ys, t.map(|r| r[k]));
        if (abs(x) / w) ** 2.44 + (abs(z + 0.008) / d) ** 2.44 < 1.0 { low = y; } else { high = y; } }
    vec3(x, low + gap, z)
}
fn trim() {
    let parts = [];
    // Collar and lapels are cloth laid on the coat: 2 mm off it at the outer edge, and 1 cm where they roll over at the opening.
    let on = |x, y, gap| vec3(x, y, front(x, y) + gap);
    let lay = |rows, seed| { let c = kit::sheet(rows, 0.006, true, 0xffffff, 0x8d6a48); [kit::patchwork(c.out, [0xcda878, 0xc49c6a, 0xd0ad7e], umber(), 0.06, seed).named("trunk|cloth"), c.inside.named("trunk|cloth")] };
    // Three rows, outer edge first, from the middle of the back over the shoulder to the notch. One band.
    let hem = [vec3(0, 1.466, -0.128), vec3(0.080, 1.467, -0.113), crown(0.120, -0.062, 0.006), crown(0.137, -0.008, 0.007), crown(0.146, 0.028, 0.007), on.call(0.152, 1.434, 0.008), on.call(0.155, 1.414, 0.008)];
    let mid = [vec3(0, 1.496, -0.114), vec3(0.068, 1.496, -0.099), crown(0.105, -0.046, 0.009), crown(0.114, 0.000, 0.009), crown(0.112, 0.034, 0.009), on.call(0.112, 1.438, 0.011), on.call(0.134, 1.409, 0.010)];
    let crest = [vec3(0, 1.523, -0.094), vec3(0.055, 1.520, -0.080), vec3(0.086, 1.508, -0.030), vec3(0.080, 1.508, 0.018), on.call(0.071, 1.488, 0.012), on.call(0.068, 1.440, 0.014), on.call(0.111, 1.404, 0.012)];
    let whole = |r| { let a = r.extract(1).map(|p| vec3(-p.x, p.y, p.z)); a.reverse(); a + r };
    parts += lay.call([whole.call(hem), whole.call(mid), whole.call(crest)], 21.0);
    // A lapel from the first button to the notch: roll, middle and outer edge.
    let lapel = [[[0.060, 1.130], [0.062, 1.130], [0.064, 1.130]], [[0.059, 1.210], [0.076, 1.210], [0.093, 1.210]], [[0.062, 1.304], [0.094, 1.302], [0.126, 1.300]], [[0.064, 1.398], [0.106, 1.386], [0.149, 1.374]], [[0.082, 1.424], [0.096, 1.414], [0.110, 1.404]]];
    let half = kit::range(0, 3).map(|k| lapel.map(|r| on.call(r[k][0], r[k][1], [0.012, 0.010, 0.008][k])));
    for s in [1.0, -1.0] {
        for m in lay.call(half, 11.0) { parts.push(if s < 0.0 { m.mirror_x() } else { m }); }
        // A welt over each pocket.
        let line = linspace(46, 74, 4).map(|d| coat(0.970, d, 0.002)); let m = kit::strap(line, line.map(|p| vec3(p.x, 0, p.z)), 0.016, 0.007, false, 0xffffff); if s < 0.0 { m = m.mirror_x(); }
        parts.push(kit::facets(m, 0x94704a, 0.15, 17.0 + s).named("skirt|cloth"));
    }
    // Three buttons on her left, their holes on her right.
    for q in [[0.091, 1.117], [0.099, 1.004], [0.109, 0.887]] {
        let rig = if q[1] > 1.05 { "trunk|leather" } else { "skirt|leather" }; let on = |x| vec3(x, q[1], front(x, q[1]) + 0.002);
        parts.push(kit::facets(kit::button(on.call(q[0]), [0.25, 0, 1], 0.0140, 0x6f452c), 0x74482e, 0.25, q[1]).named(rig));
        parts.push(kit::strap([on.call(-q[0] - 0.013), on.call(-q[0] + 0.013)], [[-0.25, 0, 1], [-0.25, 0, 1]], 0.006, 0.003, false, umber()).named(rig));
    }
    parts
}

fn sleeves() {
    let rows = [[-0.02, 0.004, 0.004], [0.00, 0.040, 0.050], [0.17, 0.060, 0.068], [0.42, 0.065, 0.070], [0.74, 0.060, 0.065], [0.94, 0.061, 0.065], [1.08, 0.055, 0.061], [1.38, 0.056, 0.060], [1.86, 0.050, 0.053]];
    let m = kit::braid(rows.len(), 8, true, 0xffffff, |k, a| {
        let r = rows[k]; let j = (kit::hash3(vec3(sin(a), k * 0.41, cos(a)), 7.0) - 0.5) * 0.010; body::arm(r[0] + (if k > 3 && k < 7 { j * 5.0 } else { 0.0 }), a, r[1] + j, r[2] + j) });
    let ring = |t, w, d| body::arm_ring(t, w, d, 8);
    let end = kit::skin([ring.call(1.820, 0.043, 0.046), ring.call(1.850, 0.0505, 0.0535), ring.call(1.90, 0.050, 0.053), ring.call(1.895, 0.041, 0.044), ring.call(1.85, 0.030, 0.032)], true, true, 0xffffff);
    let parts = kit::both(wool(join([m, end]), 31.0), "arm*|cloth");
    // The gown's own sleeve shows by a finger's width.
    let inner = kit::skin([ring.call(1.84, 0.040, 0.043), ring.call(1.950, 0.037, 0.040), ring.call(1.950, 0.028, 0.031), ring.call(1.90, 0.0005, 0.0005)], true, true, 0xffffff);
    parts + kit::both(kit::facets(inner, 0x6d2039, 0.3, 32.0), "arm*|cloth")
}
fn hands() {
    let m = body::hand(0.80, 0.88).scale(0.90, 0.95, 0.92);
    kit::both(kit::formed(m.rotate("y", -38.0).rotate("z", 24.0).move(body::wrist() + vec3(0.009, -0.014, 0.0)), global::SKIN, 0x9c6249, 0.18, 41.0), "hand*|skin")
}

// ---------- Gown ----------
// The thin gold hem is the outermost strip of the cloth itself, so it can never part from it. `line` is the lower edge as
// [angle, height]; this gives the same edge drawn in by `w`, square to its course.
fn drawn_in(line, w) {
    let n = line.len(); let k = PI() / 180.0 * 0.22; // metres for each degree, at the radius of the skirt
    kit::range(0, n).map(|i| { let a = line[max(i - 1, 0)]; let b = line[min(i + 1, n - 1)]; let x = (b[0] - a[0]) * k; let y = (b[1] - a[1]) * 1.0; let l = (x * x + y * y) ** 0.5;
        [line[i][0] - y / l * w / k, line[i][1] + x / l * w] })
}
fn gilt(rows, seed) { kit::facets(kit::skin(rows, false, false, 0xffffff), 0xc79a45, 0.25, seed).named("skirt|gold") }
// Soft folds that open toward the hem.
fn fold(d, y, seed) { 0.007 * sin(radians(d * 8.0 + seed)) * smoothstep(0.45, 0.20, y) }

// The skirt is laid like tiles: the legs push every layer by its own corners, so each piece ends just behind the edge of the
// one that covers it. Two whole layers would come through each other in mid-stride.
fn point_hem(d) { lerp(0.474, 0.625, clamp(abs(d) / 19.0, 0.0, 1.35)) }    // the gown ends in a point below the opening of the coat
fn petal_top(d) { interp(abs(d), [0.0, 19.0, 26.0, 32.0], [0.515, 0.660, 0.640, 0.520]) }
fn dress() {
    let parts = []; let cloth = |rows, closed, seed, name| kit::patchwork(kit::skin(rows, closed, false, 0xffffff), wine(), plum(), 0.12, seed).named(name);
    let body_ = |ys, turn| ys.map(|y| turn.map(|d| body::shell(slip(), y, d * 1.0, 0.004 * (kit::hash3(vec3(d * 0.02, y, 0.3), 5.0) - 0.5))));
    let round_ = [-150, -120, -90, -65, -42, -26, -12, 0, 12, 26, 42, 65, 90, 120, 150, 180];
    parts.push(cloth.call(body_.call([0.80, 0.92, 1.05], round_), true, 51.0, "skirt|cloth"));
    parts.push(cloth.call(body_.call([1.05, 1.13, 1.21, 1.28, 1.34, 1.39, 1.43, 1.470], round_), true, 52.0, "trunk|cloth"));
    // Below the hips only the front that shows in the open coat, its sides drawn back under the coat.
    let turn = [-32, -26, -19, -12.5, -6, 0, 6, 12.5, 19, 26, 32].map(|d| d * 1.0); let tuck = |d| -0.016 * smoothstep(18.0, 30.0, abs(d));
    let edge_ = turn.map(|d| [d, point_hem(d)]); let half = drawn_in(edge_, 0.006); let inner = drawn_in(edge_, 0.012);
    let on = |d, y, out| body::shell(slip(), y, d, out + tuck.call(d));
    let top = kit::range(0, turn.len()).map(|k| on.call(inner[k][0], inner[k][1], 0.0));
    let panel = [top] + [0.25, 0.60, 1.0].map(|t| turn.map(|d| on.call(d, lerp(point_hem(d) + 0.012, 0.812, t), 0.0)));
    parts.push(cloth.call(panel, false, 53.0, "skirt|cloth"));
    parts.push(gilt([edge_.map(|c| on.call(c[0], c[1], 0.0)), half.map(|c| on.call(c[0], c[1], 0.004)), top], 61.0));
    // The high neck, under the scarf.
    let neck = |out, y| kit::range(0, 14).map(|k| { let a = k * PI() / 7.0; let c = cos(a); vec3(sin(a) * (0.060 + out), y - 0.018 * c, -0.006 + c * ((if c > 0.0 { 0.070 } else { 0.066 }) + out)) });
    parts.push(kit::patchwork(kit::skin([neck.call(0.008, 1.455), neck.call(0.003, 1.500), neck.call(0.001, 1.527), neck.call(-0.006, 1.527), neck.call(-0.010, 1.505)], true, false, 0xffffff), wine(), plum(), 0.10, 54.0).named("neck|cloth"));


    // Two layers of petals: a pair before and a pair behind, and over their outer edges a broad one at each side.
    let place = |d, y, out, seed, back| { let p = body::shell(flare(), y, d * 1.0, out + fold(d * 1.0, y, seed)); if back { p.z = -0.016 - p.z * 0.96; } p };
    // `plain`: the last stretch is the upright outer edge, which has no gold. The hem then ends flush with it, at the corner.
    let petal = |cols, out, back, seed, plain| {
        let line = cols.map(|c| [c[0] * 1.0, c[1]]); let half = drawn_in(line, 0.006); let inside = drawn_in(line, 0.012); let above = drawn_in(line, 0.012);
        if plain { let n = cols.len(); let a = line[n - 2]; let b = line[n - 1]; let up = |w| { let t = w / (b[1] - a[1]); [lerp(a[0], b[0], t), a[1] + w] };
            half[n - 2] = up.call(0.006); inside[n - 2] = up.call(0.012); half[n - 1] = b; inside[n - 1] = b;
            if !back { half[0] = line[0]; inside[0] = line[0]; } } // the two hems thin out where they meet, behind the point of the gown
        let row = |r, lift| { let q = r.map(|c| place.call(c[0], c[1], out + lift + (if back { 0.0 } else { 0.005 * smoothstep(7.0, 2.0, abs(c[0])) * smoothstep(0.40, 0.47, c[1]) }), seed, back)); if back { q.reverse(); } q };
        let rows = [0.0, 0.28, 0.62, 1.0].map(|t| row.call(kit::range(0, cols.len()).map(|k| { let c = cols[k]; let i = if t > 0.0 { above[k] } else { inside[k] };
            [lerp(i[0], c[2] * 1.0, t), lerp(i[1], if back { 0.520 } else { petal_top(c[2]) }, t)] }), 0.0));
        let hem = row.call(line, 0.0); let leaf = kit::sheet([hem] + rows, 0.004, false, 0xffffff, 0xffffff);
        let upright = |c| plain && (c.x > 0.206 && c.y > 0.170 || c.x > 0.140 && c.y > 0.220);
        let trim_ = kit::skin([hem, row.call(half, 0.004), rows[0]], false, false, 0xffffff);
        [kit::patchwork(join([kit::skin(rows, false, false, 0xffffff), leaf.inside, join([trim_, leaf.rim]).drop_where(|c| !upright.call(c))]), rose(), 0x6b2c42, 0.14, 55.0 + seed).named("skirt|cloth"),
            join([kit::facets(trim_.drop_where(|c| upright.call(c)), 0xc79a45, 0.25, 62.0 + seed), kit::facets(leaf.rim.drop_where(|c| upright.call(c)), 0x9a7434, 0.2, 63.0)]).named("skirt|gold")]
    };
    // The angle at the lower edge, its height, and the angle at the top.
    let inner = [[1.2, 0.462, 1.2], [3.0, 0.390, 5], [7.0, 0.316, 10], [12, 0.258, 14], [20, 0.209, 19], [30, 0.183, 26], [40, 0.170, 32], [47, 0.167, 39], [50, 0.215, 44]];
    let meet = [[0.2, 0.492, 0.2], [1.1, 0.452, 1.6]] + inner.extract(1);    // in front the two run up to the point of the gown
    let side = [[39, 0.425, 39], [43, 0.348, 43], [47, 0.290, 49], [55, 0.252, 57], [65, 0.235, 66], [78, 0.227, 79], [102, 0.227, 101], [115, 0.235, 114], [125, 0.252, 123], [133, 0.290, 131], [137, 0.348, 137], [141, 0.425, 141]];
    // What shows of the wine-red skirt between and below them, with a hem in shallow scallops and a facing inside: angle, upper and lower edge.
    let under = |cols, back, seed| {
        let at = |c, t, deep| { let y = lerp(c[2], c[1], t); let p = place.call(c[0], y, -0.016, 20.0, back); p - normalize(vec3(p.x * 0.3, 0, p.z + 0.008)) * deep };
        let row = |t, deep| { let r = cols.map(|c| at.call(c, t, deep)); if back { r.reverse(); } r };
        let rim = |rise, deep| row.call(0.0, deep).map(|p| vec3(p.x, p.y + rise, p.z)); let low = rim.call(0.012, 0.0);
        [cloth.call([low, row.call(0.45, 0.0), row.call(1.0, 0.0)], false, seed, "skirt|cloth"), gilt([rim.call(0.0, 0.0), rim.call(0.006, -0.004), low], 64.0),
            kit::plait([rim.call(0.0, 0.0), rim.call(0.0, 0.014), row.call(0.7, 0.016)], false, true, 0xffffff, true).paint(0x35101f).named("skirt|cloth")]
    };
    let half = [[2.5, 0.460, 0.1475], [6, 0.385, 0.149], [11, 0.312, 0.155], [18, 0.250, 0.170], [26, 0.215, 0.190]];
    // In front it reaches up behind the point of the gown, or one looks through beside that point to the back of the coat.
    // Behind it stays low, and so do the outer columns: higher, it comes through the petals and the coat in mid-stride.
    let across = |half, top| { let r = half.map(|c| [-c[0], c[1], c[2]]); r.reverse(); r + [[0, top, 0.147]] + half };
    let ahead = [[2.5, 0.505, 0.1475]] + half.extract(1);
    let flank = [[42.5, 0.390, 0.180], [46, 0.350, 0.172], [50, 0.345, 0.168], [57, 0.278, 0.163], [66, 0.254, 0.160], [78, 0.247, 0.158], [102, 0.247, 0.158], [114, 0.254, 0.160], [123, 0.278, 0.163], [130, 0.345, 0.168], [134, 0.350, 0.172], [137.5, 0.390, 0.180]];
    parts += under.call(across.call(ahead, 0.515), false, 56.0) + under.call(across.call(half, 0.490), true, 57.0);
    let leaves = petal.call(meet, -0.002, false, 20.0, true) + petal.call(inner, -0.002, true, 50.0, true) + petal.call(side, 0.012, false, 0.0, false) + under.call(flank, false, 58.0);
    for m in leaves { parts.push(m); parts.push(m.mirror_x()); }
    parts
}

// ---------- Legs and shoes ----------
fn legs() {
    let ring = |y, w, d, z| kit::range(0, 8).map(|k| { let a = k * PI() / 4.0; vec3(0.102 + sin(a) * w, y, z + cos(a) * d) });
    let shin = [ring.call(0.095, 0.029, 0.036, -0.018), ring.call(0.150, 0.031, 0.037, -0.022), ring.call(0.250, 0.042, 0.048, -0.026), ring.call(0.420, 0.047, 0.052, -0.018)];
    let parts = kit::both(kit::formed(kit::skin(shin, true, false, 0xffffff), global::SKIN, 0x8f5c46, 0.2, 71.0), "leg*|skin");
    // Arches along the foot: [z, half width, underside, top].
    let arches = |rows| rows.map(|r| [[1, 0], [1.03, 0.30], [0.90, 0.68], [0.50, 0.95], [0, 1.0], [-0.50, 0.95], [-0.88, 0.68], [-0.99, 0.30], [-0.97, 0]]
        .map(|q| vec3(q[0] * r[1] + 0.006 * clamp(r[0] / 0.16, 0.0, 1.0), r[2] + q[1] * (r[3] - r[2]), r[0])));
    let full = |ring| join([kit::skin(ring, false, false, 0xffffff), kit::lid(ring[ring.len() - 1], [0, 0, 0.004], false, 0xffffff), kit::lid(ring[0], [0, 0, -0.004], true, 0xffffff)]);
    let put = |m| m.rotate("y", 7.0).move(0.101, 0, -0.008);
    let last = [[-0.082, 0.020, 0.052, 0.112], [-0.066, 0.031, 0.050, 0.120], [-0.036, 0.034, 0.045, 0.094], [0.004, 0.034, 0.033, 0.072], [0.042, 0.037, 0.018, 0.060], [0.078, 0.042, 0.008, 0.058], [0.112, 0.041, 0.006, 0.048], [0.142, 0.032, 0.006, 0.038], [0.160, 0.015, 0.007, 0.027]];
    let foot = arches.call([[-0.060, 0.020, 0.060, 0.128], [-0.034, 0.029, 0.055, 0.138], [0.004, 0.032, 0.045, 0.112], [0.042, 0.033, 0.030, 0.080], [0.074, 0.026, 0.020, 0.058]]);
    // The sole follows the arch down to the ball of the foot; a block of a heel stands under its high end.
    let plate = last.map(|r| { let x = 0.006 * clamp(r[0] / 0.16, 0.0, 1.0); let w = r[1] * 1.05 + 0.001; [vec3(x - w, r[2] + 0.002, r[0]), vec3(x - w * 0.97, r[2] - 0.006, r[0]), vec3(x + w * 0.97, r[2] - 0.006, r[0]), vec3(x + w, r[2] + 0.002, r[0])] });
    let block = [[0.052, -0.084, -0.038, 0.0290], [0.024, -0.080, -0.046, 0.0225], [0.0, -0.080, -0.044, 0.0235]].map(|r| [[1, 1], [1, 0.25], [0.6, 0], [-0.6, 0], [-1, 0.25], [-1, 1]].map(|q| vec3(q[0] * r[3], r[0], lerp(r[1], r[2], q[1]))));
    let heel = join([kit::skin(block, true, true, 0xffffff), kit::lid(block[2], [0, 0, 0], true, 0xffffff)]);
    parts += kit::both(kit::formed(put.call(full.call(arches.call(last))), 0xc09a48, 0x6e5426, 0.5, 72.0), "foot*|gold");
    parts += kit::both(kit::facets(put.call(join([kit::skin(plate, true, false, 0xffffff), kit::lid(plate[plate.len() - 1], [0, 0, 0], false, 0xffffff), kit::lid(plate[0], [0, 0, 0], true, 0xffffff), heel])), 0x86672f, 0.25, 73.0), "foot*|gold");
    parts + kit::both(kit::formed(put.call(full.call(foot)), global::SKIN, 0x8f5c46, 0.2, 74.0), "foot*|skin")
}

// ---------- Scarf ----------
// Ivory silk wound twice round the throat. The folds fall from her right side and gather in the brooch on her left.
// Each turn as [angle, lower edge, upper edge], angle 0 in front and 90 on her left.
fn upper_turn() { [[-30, 1.472, 1.505], [-12, 1.460, 1.495], [8, 1.452, 1.490], [22, 1.446, 1.490], [34, 1.444, 1.494], [50, 1.454, 1.505], [72, 1.476, 1.518], [98, 1.492, 1.526], [130, 1.499, 1.531], [160, 1.503, 1.534], [190, 1.504, 1.535], [220, 1.502, 1.533], [248, 1.498, 1.530], [272, 1.493, 1.526], [294, 1.487, 1.521], [313, 1.480, 1.514]] }
fn outer_turn() { [[-30, 1.412, 1.480], [-12, 1.397, 1.468], [8, 1.409, 1.461], [22, 1.421, 1.456], [34, 1.428, 1.455], [50, 1.432, 1.468], [72, 1.444, 1.488], [98, 1.460, 1.504], [130, 1.468, 1.510], [160, 1.472, 1.512], [190, 1.472, 1.512], [220, 1.470, 1.512], [248, 1.466, 1.510], [272, 1.458, 1.505], [294, 1.444, 1.498], [313, 1.428, 1.490]] }
fn scarf() {
    let ivory = |m, seed| kit::patchwork(m, [0xe9e0c8, 0xddd2b6, 0xf1ead6, 0xe4dabf], 0x9a8a6c, 0.22, seed);
    // Across a turn: place from its lower edge to its upper, and how far the fold stands out there.
    let wind = |turn, prof, w, f, b, off, seed| {
        let rows = prof.map(|q| turn.map(|r| { let a = radians(r[0]); let c = cos(a); let s = sin(a); let j = 0.003 * (kit::hash3(vec3(s, q[0], c), seed) - 0.5); let y = lerp(r[1], r[2], q[0]) + j;
            let x = kit::sgnpow(s, 0.9) * (w + q[1]); let z = -0.010 + kit::sgnpow(c, 0.9) * ((if c > 0.0 { f } else { b }) + q[1]);
            // In front it lies on the gown, and it bunches under the brooch.
            if c > 0.2 { z = fmax(z, body::shell_front(slip(), x, y) + off + q[1]); } vec3(x, y, z + 0.006 * smoothstep(24.0, 6.0, abs(r[0] - 32.0)) + j) }));
        ivory.call(kit::skin(rows, true, false, 0xffffff), seed).named("scarf|cloth") };
    let parts = [wind.call(upper_turn(), [[0.0, -0.012], [0.10, 0.0], [0.38, 0.004], [0.52, -0.003], [0.78, 0.002], [0.90, -0.004], [1.0, -0.016]], 0.070, 0.084, 0.074, 0.002, 81.0),
        wind.call(outer_turn(), [[0.0, -0.012], [0.06, 0.002], [0.28, 0.006], [0.40, -0.002], [0.60, 0.004], [0.70, -0.003], [0.90, 0.001], [1.0, -0.010]], 0.080, 0.096, 0.084, 0.011, 82.0)];
    // One short end hangs from the brooch in a few flat folds.
    let end = [[[-0.007, 1.262], [0.022, 1.244], [0.058, 1.216], [0.074, 1.262], [0.096, 1.309]], [[0.004, 1.322], [0.026, 1.314], [0.054, 1.304], [0.070, 1.322], [0.088, 1.346]],
        [[0.024, 1.384], [0.037, 1.382], [0.052, 1.380], [0.062, 1.384], [0.073, 1.390]], [[0.036, 1.436], [0.042, 1.438], [0.049, 1.440], [0.055, 1.438], [0.061, 1.436]]];
    let rows = kit::range(0, 4).map(|i| kit::range(0, 5).map(|j| { let p = end[i][j]; let z = front(p[0], p[1]) + lerp(-0.002, 0.022, smoothstep(0.040, 0.075, p[0])) + 0.008 * (j % 2);
        vec3(p[0], p[1], lerp(z, 0.092, smoothstep(1.36, 1.44, p[1]))) }));
    let sheet = kit::sheet(rows, 0.004, false, 0xffffff, 0xffffff); parts.push(ivory.call(join([sheet.out, sheet.inside]), 83.0).named("trunk|cloth"));
    // The brooch: a gold oval with an amber stone.
    let oval = |k, z| kit::range(0, 10).map(|i| { let a = i * PI() / 5.0; vec3(sin(a) * 0.0125 * k, cos(a) * 0.0175 * k, z) }); let put = |m| m.rotate("y", 24.0).rotate("x", -10.0).move(0.048, 1.440, 0.093);
    let rim = kit::skin([oval.call(0.95, -0.004), oval.call(1.0, 0.004), oval.call(0.82, 0.009), oval.call(0.66, 0.005)], true, true, 0xffffff);
    let stone = join([kit::skin([oval.call(0.66, 0.005), oval.call(0.40, 0.012)], true, true, 0xffffff), kit::lid(oval.call(0.40, 0.012), [0, 0, 0.001], true, 0xffffff)]);
    parts.push(kit::facets(put.call(rim), global::GOLD, 0.3, 84.0).named("trunk|gold")); parts.push(kit::facets(put.call(stone), 0xc8701a, 0.35, 85.0).named("trunk|gold"));
    parts
}

// ---------- Head ----------
fn head() {
    // Mariam's features, older: a longer and straighter nose, high cheeks, a firm jaw.
    let moves = #{ J1: [18, 1541, 115], J2: [17, 1527, 108], J3: [40, 1543, 82], J4: [59, 1568, 30], J5: [68, 1596, 17], J7: [64, 1595, 56], K7: [46, 1570, 87], C12: [0, 1542, 121], C13: [0, 1527, 113], C14: [0, 1520, 70],
        C1: [0, 1692, 119], C2: [0, 1664, 122], C3: [0, 1648, 118.5], C4: [0, 1626, 133], C5: [0, 1605, 144.5], C6: [0, 1595, 141], C7: [0, 1590, 125.5], N1: [4.5, 1648, 116.5], N2: [5, 1626, 131], N3: [6.5, 1605, 141.5], N4: [6.5, 1596, 138.5],
        N5: [14, 1611, 117.5], N6: [17, 1601, 115.5], N7: [15.5, 1593, 115.5], N8: [6.5, 1590.5, 124], N9: [13, 1625, 112.5], D1: [11, 1666, 120.5], D2: [44, 1673, 105], D3: [64, 1664, 80], D5: [40, 1659, 105.5], D4: [11.5, 1655, 116], M4: [12, 1558.5, 126], C10: [0, 1558.5, 128.5],
        K1: [23, 1627, 107.6], K2: [47, 1620, 102.5], K5: [29, 1601, 109], K6: [49, 1599, 94], K3: [65, 1628, 79], U1: [20, 1520, 63], U2: [40, 1533, 38], U3: [52, 1557, 0], M5: [24, 1555, 112], C11: [0, 1553, 117],
        V1: [25, 1478, 48], V2: [43, 1480, 24], V3: [51, 1484, -8], V4: [49, 1490, -36] };
    let half = body::half_head(moves, |p| p);
    // What the hair covers is left out. The jaw throws its shade on the throat, so that the chin stands clear of it.
    let face = kit::sculpted(join([half, half.mirror_x()]).drop_where(|c| c.y > 1.735), 0xffffff, 0xc89a8a, 0.05, 90.0);
    let parts = [face.paint_where(|c| c.y > 1.478 && c.y < 1.577 - 0.5 * c.z, 0xb8948a).named("head|face")];
    parts += kit::both(kit::formed(body::ear(0.94), global::SKIN, 0x8f5a44, 0.2, 91.0), "head|skin");
    let stud = kit::button([0.0805, 1.5945, 0.006], [1, 0, 0.35], 0.0062, 0xffffff); parts += kit::both(kit::facets(stud, 0xe0b04c, 0.3, 92.0), "head|gold");
    parts + hair()
}

// Strands run from the parting, or behind it from the crown, over the side of the head into the knot. From the hairline to the middle of the back.
fn strands() { [
    [[0, 1727, 109], [27, 1725, 106], [49, 1711, 92], [65, 1684, 67], [73, 1652, 42], [77, 1618, 20], [82, 1634, -8], [70, 1592, -27], [50, 1562, -52], [0, 1546, -62]],
    [[0, 1736, 117], [30, 1737, 113], [56, 1724, 97], [76, 1695, 73], [87, 1658, 47], [90, 1619, 22], [97, 1625, -14], [86, 1593, -43], [60, 1566, -73], [0, 1550, -84]],
    [[0, 1754, 111], [33, 1759, 105], [64, 1744, 85], [88, 1709, 59], [101, 1666, 33], [105, 1634, 5], [107, 1631, -25], [98, 1609, -58], [66, 1585, -88], [0, 1570, -98]],
    [[0, 1771, 88], [34, 1776, 80], [68, 1762, 60], [95, 1725, 35], [109, 1679, 11], [113, 1650, -17], [108, 1639, -45], [92, 1621, -76], [60, 1600, -101], [0, 1590, -107]],
    [[0, 1785, 34], [34, 1788, 28], [68, 1774, 14], [95, 1737, -6], [110, 1692, -28], [109, 1663, -48], [99, 1644, -71], [80, 1624, -92], [48, 1606, -105], [0, 1600, -109]],
    [[0, 1787, -4], [29, 1784, -15], [58, 1769, -27], [82, 1738, -43], [96, 1703, -59], [95, 1676, -75], [83, 1653, -91], [62, 1633, -102], [34, 1616, -108], [0, 1610, -111]],
    [[0, 1786, -10], [24, 1779, -26], [48, 1763, -41], [68, 1736, -56], [79, 1705, -71], [79, 1678, -85], [70, 1656, -96], [53, 1638, -104], [28, 1624, -109], [0, 1618, -112]],
    [[0, 1785, -14], [18, 1776, -32], [36, 1760, -50], [50, 1736, -67], [58, 1708, -82], [58, 1682, -94], [52, 1662, -102], [40, 1645, -108], [22, 1631, -110], [0, 1624, -112]],
    [[0, 1784, -16], [10, 1775, -36], [19, 1762, -56], [28, 1742, -75], [33, 1718, -91], [33, 1693, -102], [30, 1672, -108], [23, 1653, -112], [13, 1638, -113], [0, 1630, -114]],
    [[0, 1783, -18], [0, 1776, -38], [0, 1763, -60], [0, 1744, -79], [0, 1721, -95], [0, 1698, -106], [0, 1677, -112], [0, 1658, -115], [0, 1642, -115], [0, 1634, -114]]].map(|r| mm(r)) }

// Almost black: every lock has a blue-grey light of its own. `grey` is 0..1.
fn lock_paint(m, own, grey, seed) {
    let b = hx(0x3a3c47); let s = hx(0x0f0e13); let gb = hx(0xf0f0f0); let gs = hx(0x9c9da4);
    m.paint_by(|c, n| { let l = clamp(0.30 + 0.34 * n.y + 0.14 * abs(n.x) + 0.12 * n.z + own + (kit::hash3(c, seed) - 0.5) * 0.12, 0.0, 1.0); let q = floor(l * 7.0 + 0.5) / 7.0;
        kit::range(0, 3).map(|k| lerp(lerp(s[k], b[k], q), lerp(gs[k], gb[k], q), grey)) })
}
fn hair() {
    let lines = strands(); let mid = vec3(0, 1.665, -0.004); let rows = [];
    // Between two strands the hair swells into a lock.
    for i in 0..lines.len() {
        if i > 0 { rows.push(kit::range(0, 10).map(|j| { let p = lerp(lines[i - 1][j], lines[i][j], 0.5); p + normalize(p - mid) * ((if i == 1 { 0.002 } else { 0.0065 }) * sin(PI() * clamp((j + 0.6) / 9.0, 0.0, 1.0))) })); }
        rows.push(lines[i].map(|p| if i > 1 { p - normalize(p - mid) * 0.0025 } else { p }));
    }
    // The rows between which the streak runs, for each step along the strands.
    let low = [0, 0, 1, 2, 2, 3, 3, 3, 3, 9]; let high = [2, 3, 4, 4, 4, 4, 4, 4, 4, 0];
    let parts = [];
    for s in [1.0, -1.0] { let list = [];
        for i in 0..rows.len() - 1 { for j in 0..9 {
            let own = 0.30 * (kit::hash3(vec3(i / 2, 0.3 + s, 0.7), 3.0) - 0.5) + (if i % 2 == 0 { 0.10 } else { -0.13 }) + 0.16 * (kit::hash3(vec3(i / 2, j / 2, 0.2 + s), 8.0) - 0.5);
            let put = |m, grey| lock_paint(if s < 0.0 { m.mirror_x() } else { m }, own, grey, 93.0);
            // The streak: at the hairline beside the parting, then a ribbon that leaves the brow and thins over the temple and runs past the ear to the knot.
            // Its edges run slantwise through the patches, so those it touches are cut that way.
            let a = [i, j]; let b = [i, j + 1]; let c = [i + 1, j + 1]; let d = [i + 1, j];
            let lit = |t| { let all = s == global::STREAK; for q in t { if q[0] < low[q[1]] || q[0] > high[q[1]] { all = false; } } all };
            let one = lit.call([a, b, c]); let two = lit.call([a, c, d]);
            if one || two { let fade = [1.0, 1.0, 1.0, 0.95, 0.9, 0.8, 0.75, 0.65, 0.5][j];
                for t in [[a, b, c, one], [a, c, d, two]] { list.push(put.call(mesh([rows[t[0][0]][t[0][1]], rows[t[1][0]][t[1][1]], rows[t[2][0]][t[2][1]]], [[0, 1, 2]], 0xffffff), if t[3] { fade } else { 0.0 })); }
            } else { list.push(put.call(kit::skin([[rows[i][j], rows[i][j + 1]], [rows[i + 1][j], rows[i + 1][j + 1]]], false, false, 0xffffff), 0.0)); } } }
        parts.push(join(list).named("head|hair"));
    }
    parts + knot()
}
// The knot at the nape: five locks that turn into its middle.
fn knot() {
    let rings = [[0.70, 0.030, 0.0], [1.0, 0.012, 14.0], [1.02, -0.012, 36.0], [0.80, -0.034, 64.0], [0.48, -0.045, 98.0], [0.20, -0.047, 140.0]];
    let list = []; let n = 15;
    let at = |i, k| { let r = rings[i]; let a = radians(r[2] + k * 360.0 / n); let g = (if k % 3 == 0 { -0.006 } else { 0.0025 }) * fmin(1.0, r[0] * r[0] * 1.6); vec3(sin(a) * (0.072 * r[0] + g), cos(a) * (0.056 * r[0] + g), r[1] - g * -0.4 * (if i > 2 { 1.0 } else { 0.0 })) };
    for i in 0..5 { for k in 0..n {
        let m = kit::skin([[at.call(i, k), at.call(i, k + 1)], [at.call(i + 1, k), at.call(i + 1, k + 1)]], false, false, 0xffffff);
        list.push(lock_paint(m.rotate("x", -8.0).move(0, 1.577, -0.096), 0.20 * (kit::hash3(vec3(k / 3, 2.0, 0.4), 6.0) - 0.5) + [-0.06, 0.08, 0.0][k % 3], 0.0, 94.0)); } }
    let eye = kit::range(0, n).map(|k| at.call(5, k)); list.push(lock_paint(kit::lid(eye, [0, 0, 0.004], false, 0xffffff).rotate("x", -8.0).move(0, 1.577, -0.096), -0.1, 0.0, 95.0));
    [join(list).named("head|hair")]
}

fn build() { kit::all([gown_coat(), trim(), sleeves(), hands(), dress(), legs(), scarf(), head()]) }
