"""Packs the Chime-Keeper for the game: a light body his joints, and his four modelled attacks, in two JSON files.

    <python with numpy, scipy, open3d and fast_simplification> scripts/pack-chimekeeper.py <chime-keeper folder>

The folder is `chime-keeper` of the card game's repository; it is only read. Every loose piece of the model (a rivet, a spoke, a plank)
loses triangles for as long as it stays within a few millimetres of its old shape, so that edges and gears keep theirs.
"""
import base64, json, struct, sys
from pathlib import Path

import fast_simplification
import numpy as np
import open3d as o3d
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components

SOURCE = Path(sys.argv[1])
OUT = Path(__file__).parent / "levels" / "creatures" / "chimekeeper-body.json"
SPAN = 3.0
FPS = 30
# How far a piece may stray from its shape, in metres, for its size; what is smaller than `CRUMB` is left out.
LOOSE, LEAST, MOST, CRUMB = 0.055, 0.0045, 0.018, 0.02


def read(path):
    raw = path.read_bytes()
    long = struct.unpack_from("<I", raw, 12)[0]
    gltf, data = json.loads(raw[20:20 + long]), raw[20 + long + 8:]

    def take(i):
        a = gltf["accessors"][i]
        view = gltf["bufferViews"][a["bufferView"]]
        kind = {5126: "<f4", 5125: "<u4", 5123: "<u2", 5121: "u1"}[a["componentType"]]
        wide = {"SCALAR": 1, "VEC3": 3, "VEC4": 4}[a["type"]]
        assert "byteStride" not in view or view["byteStride"] == np.dtype(kind).itemsize * wide
        return np.frombuffer(data, kind, a["count"] * wide, view.get("byteOffset", 0) + a.get("byteOffset", 0)).reshape(-1, wide)

    return gltf, take


def pieces(points, faces):
    """Welds corners that lie together, and yields what hangs together."""
    _, first, back = np.unique(np.round(points * 1e5).astype(np.int64), axis=0, return_index=True, return_inverse=True)
    v, f = points[first].astype(np.float64), back.reshape(-1)[faces]
    f = f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])]
    edges = np.concatenate([f[:, [0, 1]], f[:, [1, 2]]])
    _, label = connected_components(coo_matrix((np.ones(len(edges)), edges.T), shape=(len(v), len(v))), directed=False)
    of = label[f[:, 0]]
    for one in np.unique(of):
        g = f[of == one]
        used, again = np.unique(g, return_inverse=True)
        yield v[used], again.reshape(-1, 3)


def gaps(points, v, f):
    scene = o3d.t.geometry.RaycastingScene()
    scene.add_triangles(np.ascontiguousarray(v, np.float32), np.ascontiguousarray(f, np.uint32))
    return scene.compute_distance(o3d.core.Tensor(np.ascontiguousarray(points, np.float32))).numpy()


def strays(v, f, w, g):
    """How far the old corners lie from the new skin, and the new ones from the old."""
    return max(gaps(v, w, g).max(), gaps(w, v, f).max())


def lighten(v, f, most):
    best = (v, f)
    for keep in (0.75, 0.6, 0.48, 0.38, 0.3, 0.23, 0.17, 0.12, 0.08):
        target = int(len(f) * keep)
        if target < 8:
            break
        w, g = fast_simplification.simplify(v, f, target_count=target)
        if len(g) < 4 or len(g) >= len(best[1]):
            continue
        if strays(v, f, w, g) > most:
            break
        best = (w, g)
    return best


def main():
    gltf, take = read(SOURCE / "final" / "chime_keeper_attacks.glb")
    rig = json.loads((SOURCE / "attacks" / "rig.json").read_text(encoding="utf8"))
    bones = [{"name": j["name"], **({"parent": j["parent"]} if j["parent"] else {}), "at": j["pivot"]} for j in rig["joints"]]
    names = [b["name"] for b in bones]
    materials = [m["name"] for m in gltf["materials"]]
    corners, was = [], 0
    number = 0
    for mesh in gltf["meshes"]:
        now = 0
        for part in mesh["primitives"]:
            points, faces = take(part["attributes"]["POSITION"]), take(part["indices"]).reshape(-1, 3)
            was += len(faces)
            for v, f in pieces(points, faces):
                size = np.linalg.norm(np.ptp(v, axis=0))
                if size < CRUMB:
                    continue
                w, g = lighten(v, f, float(np.clip(size * LOOSE, LEAST, MOST)))
                number += 1
                now += len(g)
                for corner in w[g].reshape(-1, 3):
                    corners.append((corner, names.index(mesh["name"]), part["material"], number % 250))
        print(f"{mesh['name']:12} {now} triangles")
    r = np.zeros(len(corners), np.dtype([("p", "<i2", 3), ("bone", "u1"), ("look", "u1"), ("id", "u1"), ("none", "u1")]))
    r["p"] = np.round(np.array([c[0] for c in corners]) / SPAN * 32767)
    r["bone"], r["look"], r["id"] = ([c[k] for c in corners] for k in (1, 2, 3))
    different, index = np.unique(r, return_inverse=True)
    assert len(different) < 65536
    print(f"{was} triangles before, {len(corners) // 3} now, {len(different)} different corners")

    clips = {}
    for clip in json.loads((SOURCE / "attacks" / "attacks_generated.json").read_text(encoding="utf8"))["clips"]:
        frames = clip["frames"][::60 // FPS]
        rows = []
        for frame in frames:
            shift = frame["localTranslation"]
            rows.append([v for name in names for v in frame["q"][name]] + [v / 2 for name in ("pelvis", "head") for v in shift[name]])
        rows = np.array(rows)
        assert np.abs(rows).max() <= 1
        clips[clip["name"]] = {"seconds": (len(frames) - 1) / FPS, "frames": len(frames), "data": base64.b64encode(np.round(rows * 32767).astype("<i2").tobytes()).decode()}
    OUT.with_name("chimekeeper-bones.json").write_text(json.dumps(bones), encoding="utf8")
    OUT.write_text(json.dumps({
        "note": "The Chime-Keeper as modelled in the card game's repository; scripts/pack-chimekeeper.py writes this file.",
        "span": SPAN, "fps": FPS, "looks": materials, "different": len(different), "corners": len(corners),
        "data": base64.b64encode(different.tobytes() + index.reshape(-1).astype("<u2").tobytes()).decode(), "clips": clips,
    }), encoding="utf8")
    print(OUT, OUT.stat().st_size // 1024, "KB")


main()
