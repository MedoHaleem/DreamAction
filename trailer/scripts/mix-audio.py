#!/usr/bin/env python
"""Multi-stem music + frame-synced in-game SFX master (v2) for The Banisher trailer."""
import json
import math
import re
import subprocess
import wave
from pathlib import Path

import numpy as np

TRAILER_DIR = Path(__file__).resolve().parent.parent
REPO_DIR = TRAILER_DIR.parent
SFX_DIR = REPO_DIR / "scripts" / "arena" / "sound" / "effects"
OUT_DIR = TRAILER_DIR / "out"
OUT_DIR.mkdir(parents=True, exist_ok=True)

SR = 48000
CHANNELS = 2


def db_to_lin(db: float) -> float:
    return 10.0 ** (db / 20.0)


def decode_audio(path: Path, sr: int = SR) -> np.ndarray:
    cmd = [
        "ffmpeg", "-v", "error", "-i", str(path),
        "-f", "f32le", "-ac", str(CHANNELS), "-ar", str(sr), "-",
    ]
    raw = subprocess.check_output(cmd)
    if not raw:
        return np.zeros((0, CHANNELS), dtype=np.float32)
    return np.frombuffer(raw, dtype=np.float32).reshape(-1, CHANNELS).copy()


def apply_fades(buf: np.ndarray, fade_in_s: float = 0.0, fade_out_s: float = 0.0, equal_power: bool = False) -> np.ndarray:
    n = len(buf)
    if n == 0:
        return buf
    fi = min(int(round(fade_in_s * SR)), n)
    fo = min(int(round(fade_out_s * SR)), n)
    if fi > 0:
        k = np.linspace(0.0, 1.0, fi, dtype=np.float32)
        env = np.sin(0.5 * math.pi * k) if equal_power else k
        buf[:fi] *= env[:, None]
    if fo > 0:
        k = np.linspace(1.0, 0.0, fo, dtype=np.float32)
        env = np.sin(0.5 * math.pi * k) if equal_power else k
        buf[n - fo:] *= env[:, None]
    return buf


def add_clip(dst: np.ndarray, src: np.ndarray, start_s: float, gain_db: float = 0.0) -> None:
    if len(src) == 0:
        return
    i0 = int(round(start_s * SR))
    if i0 >= len(dst) or i0 + len(src) <= 0:
        return
    s0 = max(0, -i0)
    d0 = max(0, i0)
    count = min(len(src) - s0, len(dst) - d0)
    if count <= 0:
        return
    dst[d0:d0 + count] += src[s0:s0 + count] * db_to_lin(gain_db)


def add_duck(duck_db_arr: np.ndarray, start_s: float, dur_s: float, amount_db: float, attack_s: float = 0.015, release_s: float = 0.24) -> None:
    if amount_db >= 0.0:
        return
    n = len(duck_db_arr)
    i0 = max(0, int(round((start_s - attack_s) * SR)))
    i1 = min(n, int(round((start_s + dur_s + release_s) * SR)))
    if i1 <= i0:
        return
    t = np.arange(i0, i1, dtype=np.float32) / SR
    env = np.zeros(i1 - i0, dtype=np.float32)
    atk_mask = (t >= start_s - attack_s) & (t < start_s)
    hold_mask = (t >= start_s) & (t < start_s + dur_s)
    rel_mask = (t >= start_s + dur_s) & (t <= start_s + dur_s + release_s)
    if attack_s > 0:
        env[atk_mask] = (t[atk_mask] - (start_s - attack_s)) / attack_s
    env[hold_mask] = 1.0
    if release_s > 0:
        env[rel_mask] = 1.0 - (t[rel_mask] - (start_s + dur_s)) / release_s
    env = np.clip(env, 0.0, 1.0)
    duck_db_arr[i0:i1] = np.minimum(duck_db_arr[i0:i1], amount_db * env)


def synth_sub_riser(dur_s: float, f0: float = 40.0, f1: float = 92.0, gain_db: float = -15.5) -> np.ndarray:
    n = int(round(dur_s * SR))
    t = np.linspace(0.0, dur_s, n, endpoint=False, dtype=np.float32)
    k = t / dur_s
    freqs = f0 * ((f1 / f0) ** k)
    phase = 2.0 * math.pi * np.cumsum(freqs) / SR
    sine = np.sin(phase) + 0.32 * np.sin(2.0 * phase)
    pulse = 0.72 + 0.28 * np.sin(2.0 * math.pi * (2.5 + 6.5 * k) * t)
    rng = np.random.default_rng(1337)
    noise = rng.standard_normal(n).astype(np.float32)
    win = 48
    noise_lp = np.convolve(noise, np.ones(win, dtype=np.float32) / win, mode="same")
    env = k ** 1.8
    sig = (0.78 * sine * pulse + 0.55 * noise_lp) * env * db_to_lin(gain_db)
    sig = apply_fades(np.stack([sig, sig], axis=1), fade_in_s=0.12, fade_out_s=0.05)
    return sig.astype(np.float32)


def synth_sub_boom(dur_s: float = 2.4, f0: float = 62.0, f1: float = 26.0, gain_db: float = -1.5) -> np.ndarray:
    n = int(round(dur_s * SR))
    t = np.linspace(0.0, dur_s, n, endpoint=False, dtype=np.float32)
    freqs = f1 + (f0 - f1) * np.exp(-t * 6.5)
    phase = 2.0 * math.pi * np.cumsum(freqs) / SR
    sub = np.sin(phase) * np.exp(-t * 1.9)
    punch = 0.45 * np.sin(2.0 * phase) * np.exp(-t * 7.5)
    sig = np.tanh((sub + punch) * 1.25) * db_to_lin(gain_db)
    sig = apply_fades(np.stack([sig, sig], axis=1), fade_in_s=0.004, fade_out_s=0.35)
    return sig.astype(np.float32)


def synth_ember_tail(dur_s: float, gain_db: float = -32.0) -> np.ndarray:
    n = int(round(dur_s * SR))
    rng = np.random.default_rng(42)
    left = rng.standard_normal(n).astype(np.float32)
    right = rng.standard_normal(n).astype(np.float32)
    win = 192
    kernel = np.ones(win, dtype=np.float32) / win
    left = np.convolve(left, kernel, mode="same")
    right = np.convolve(right, kernel, mode="same")
    t = np.linspace(0.0, dur_s, n, endpoint=False, dtype=np.float32)
    mod = 0.65 + 0.35 * np.sin(2.0 * math.pi * 0.25 * t)
    buf = np.stack([left * mod, right * mod], axis=1) * db_to_lin(gain_db) * 6.0
    buf = apply_fades(buf, fade_in_s=0.5, fade_out_s=1.2)
    return buf.astype(np.float32)


def write_wav_f24(path: Path, data: np.ndarray) -> None:
    clipped = np.clip(data, -1.0, 1.0)
    pcm24 = (clipped * (2 ** 23 - 1)).astype(np.int32)
    raw = np.empty((pcm24.size, 3), dtype=np.uint8)
    flat = pcm24.reshape(-1)
    raw[:, 0] = flat & 0xFF
    raw[:, 1] = (flat >> 8) & 0xFF
    raw[:, 2] = (flat >> 16) & 0xFF
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(CHANNELS)
        wf.setsampwidth(3)
        wf.setframerate(SR)
        wf.writeframes(raw.tobytes())


def main() -> None:
    timeline = json.loads((TRAILER_DIR / "timeline.json").read_text(encoding="utf-8"))
    total_dur = float(timeline["duration_s"])
    total_samples = int(round(total_dur * SR))

    music_cfg = timeline["music"]
    stems_dir = TRAILER_DIR / music_cfg["stems_dir"]
    prefix = music_cfg["stem_prefix"]
    headroom_lin = db_to_lin(float(music_cfg.get("headroom_db", -5.0)))

    print("Decoding stems...")
    stem_data = {}
    for stem in ("drums", "bass", "other"):
        p = stems_dir / f"{prefix}_{stem}.m4a"
        stem_data[stem] = decode_audio(p) * headroom_lin
        print(f"  {stem}: {len(stem_data[stem]) / SR:.3f}s")

    song_len = min(len(v) for v in stem_data.values())
    song = stem_data["drums"][:song_len] + stem_data["bass"][:song_len] + stem_data["other"][:song_len]

    music_bus = np.zeros((total_samples, CHANNELS), dtype=np.float32)
    for seg in music_cfg["segments"]:
        s0 = max(0, int(round(seg["src_start"] * SR)))
        s1 = min(song_len, int(round(seg["src_end"] * SR)))
        piece = song[s0:s1].copy()
        gain_db = float(seg.get("gain_db", 0.0))
        if "ramp_in_from_db" in seg and "ramp_in_s" in seg:
            ramp_n = min(int(round(seg["ramp_in_s"] * SR)), len(piece))
            ramp_db = np.linspace(float(seg["ramp_in_from_db"]), gain_db, ramp_n, dtype=np.float32)
            piece[:ramp_n] *= (10.0 ** (ramp_db / 20.0))[:, None]
            if ramp_n < len(piece):
                piece[ramp_n:] *= db_to_lin(gain_db)
        else:
            piece *= db_to_lin(gain_db)

        fi = float(seg.get("crossfade_in_ms", 20)) / 1000.0
        fo = float(seg.get("crossfade_out_ms", 20)) / 1000.0
        piece = apply_fades(piece, fade_in_s=fi, fade_out_s=fo, equal_power=True)
        start_s = float(seg["timeline_start"])
        if seg["id"] in ("act2b_groove", "act3b_swell"):
            start_s -= fi * 0.5
        add_clip(music_bus, piece, start_s, gain_db=0.0)
        print(f"  Music [{seg['id']}]: tl {seg['timeline_start']:.3f}->{seg['timeline_end']:.3f}s <- src {s0/SR:.3f}->{s1/SR:.3f}s")

    sfx_cache: dict[str, np.ndarray] = {}

    def get_sfx(filename: str) -> np.ndarray | None:
        if filename in sfx_cache:
            return sfx_cache[filename]
        p = SFX_DIR / filename
        if not p.exists():
            return None
        arr = decode_audio(p)
        sfx_cache[filename] = arr
        return arr

    sfx_bus = np.zeros((total_samples, CHANNELS), dtype=np.float32)
    duck_db = np.zeros(total_samples, dtype=np.float32)

    rr: dict[str, int] = {}

    def pick_var(key: str, choices: list[str]) -> str:
        idx = rr.get(key, 0)
        rr[key] = idx + 1
        return choices[idx % len(choices)]

    # 1. Layer frame-accurate event SFX with smart rapid-fire polyphony control
    last_shot_t: dict[str, float] = {}
    last_raw_shot_t: dict[str, float] = {}
    event_count = 0
    skipped_rapid = 0
    for shot in timeline["shots"]:
        # Optional trimmed native audio (intentionally omitted on C26/C27 whose Veo audio peaks at 0 dB)
        if shot.get("native_audio_db") is not None:
            vid_path = TRAILER_DIR / shot["source"]
            vid_audio = decode_audio(vid_path)
            s0 = int(round(shot["src_start"] * SR))
            s1 = int(round(shot["src_end"] * SR))
            piece = apply_fades(vid_audio[s0:s1].copy(), fade_in_s=0.04, fade_out_s=0.08)
            add_clip(sfx_bus, piece, float(shot["start"]), gain_db=float(shot["native_audio_db"]))
            print(f"  Native [{shot['id']}]: {shot['source']} @ {shot['native_audio_db']} dB")

        ev_rel = shot.get("events")
        if not ev_rel or shot["id"] == "C10":
            continue
        ev_path = TRAILER_DIR / ev_rel
        if not ev_path.exists():
            continue
        raw_ev = json.loads(ev_path.read_text(encoding="utf-8"))
        evs = raw_ev["events"] if isinstance(raw_ev, dict) else raw_ev
        s_start = float(shot["src_start"])
        s_end = float(shot["src_end"])
        tl_start = float(shot["start"])
        is_climax = shot["act"] >= 5

        for ev in evs:
            et = float(ev["t"])
            if et < s_start - 0.01 or et > s_end - 0.02:
                continue
            tl_t = tl_start + (et - s_start)
            kind = ev.get("kind", "")
            d = ev.get("detail") or {}

            placed: list[tuple[str, float, float]] = []
            if kind == "shot":
                weapon = d.get("weapon", "lamplighter")
                # Smart v2 rapid-fire cooldowns & relative gain scaling
                raw_gap = tl_t - last_raw_shot_t.get(weapon, -9.0)
                last_raw_shot_t[weapon] = tl_t

                if weapon == "nightlight":
                    min_gap = 0.08
                elif weapon == "lamplighter":
                    min_gap = 0.11
                else:
                    min_gap = 0.07

                if tl_t - last_shot_t.get(weapon, -9.0) < min_gap:
                    skipped_rapid += 1
                    continue
                last_shot_t[weapon] = tl_t

                if weapon == "lamplighter":
                    # Single heavy shot keeps full punch; rapid twin fire sits -2.5 dB cleaner
                    is_rapid = raw_gap < 0.25
                    base_g = -7.5 if is_rapid else -5.0
                    if is_climax:
                        base_g -= 2.0
                    placed.append((pick_var("shot", ["shot-1.mp3", "shot-2.mp3", "shot-3.mp3", "shot-4.mp3"]), base_g, 0.0))
                elif weapon == "nightlight":
                    # -5.5 dB relative to single heavy shot (-5.0 -> -10.5 dB) for crisp rhythmic chatter
                    base_g = -10.5 if not is_climax else -12.5
                    placed.append((pick_var("nshot", ["nightlight-shot-1.mp3", "nightlight-shot-2.mp3"]), base_g, 0.0))
                elif weapon == "crescent":
                    placed.append((pick_var("cshot", ["crescent-shot-1.mp3", "crescent-shot-2.mp3"]), -2.5, -2.2))
                elif weapon == "telescope":
                    placed.append((pick_var("tshot", ["telescope-shot-1.mp3", "telescope-shot-2.mp3"]), -2.0, -2.6))
                elif weapon == "toy":
                    placed.append((pick_var("toyshot", ["toy-shot-1.mp3", "toy-shot-2.mp3"]), -3.8, -1.8))
                    placed.append(("toy-burst.mp3", -6.0, 0.0))
                elif weapon == "mirror":
                    placed.append((pick_var("mshot", ["mirror-shot-1.mp3", "mirror-shot-2.mp3"]), -5.2, 0.0))
                    if d.get("bounces"):
                        placed.append(("mirror-bounce.mp3", -7.8, 0.0))

                if d.get("hit") == "weak":
                    placed.append((pick_var("weak", ["weak-1.mp3", "weak-2.mp3"]), -5.5, -1.0))
                elif d.get("hit") == "stone" and shot["id"] != "C03":
                    placed.append((pick_var("stone", ["stone-1.mp3", "stone-2.mp3"]), -12.0, 0.0))
            elif kind == "reload":
                placed.append(("reload.mp3", -6.5, 0.0))
            elif kind == "switch":
                placed.append(("weapon-switch.mp3", -8.0, 0.0))
            elif kind == "dive":
                placed.append(("dodge.mp3", -5.0, -1.2))
            elif kind == "cast":
                sp = d.get("spell", "")
                if not sp and shot["id"] == "C25":
                    sp = "angel"
                if sp == "sight":
                    placed.append(("sight-in.mp3", -1.5, -3.5))
                elif sp == "angel":
                    placed.append(("angel-call.mp3", -2.0, -2.5))
                elif sp == "collapse":
                    placed.append(("collapse-cast.mp3", -2.5, -2.5))
                elif sp == "blanket":
                    placed.append(("blanket-cast.mp3", -3.0, -2.0))
                elif sp == "embrace":
                    placed.append(("embrace-call.mp3", -2.5, -2.0))
                elif sp == "stand":
                    placed.append(("stand-cast.mp3", -2.5, -2.2))
            elif kind == "closed":
                placed.append(("embrace-close.mp3", -3.0, -1.5))
            elif kind == "collapse-burst":
                placed.append(("collapse-burst.mp3", -2.0, -2.5))
            elif kind == "land":
                # C19/C19b hero land is fired exclusively via boosted special_sfx cue at exact climax drop
                if shot["id"] not in ("C19", "C19b"):
                    placed.append(("angel-land.mp3", -1.0, -2.8))
            elif kind == "hit" and d.get("weak"):
                placed.append((pick_var("weak", ["weak-1.mp3", "weak-2.mp3"]), -3.5, -2.0))
            elif kind == "fall":
                placed.append((pick_var("fall", ["fall-1.mp3", "fall-2.mp3"]), -7.5, 0.0))
            elif kind == "cluster":
                if tl_t - last_shot_t.get("cluster", -9.0) >= 0.16:
                    last_shot_t["cluster"] = tl_t
                    placed.append(("toy-burst.mp3", -6.5, 0.0))
            elif kind == "own" or kind.startswith("own:"):
                what = d.get("what", "") if kind == "own" else kind[4:]
                if what == "boss-slump":
                    placed.append(("boss-slump.mp3", -1.5, -3.0))
                elif what == "boss-whirl":
                    placed.append(("boss-whirl.mp3", -5.0, -1.5))
                elif what == "boss-sweep":
                    placed.append(("boss-sweep.mp3", -4.5, -1.5))
            elif kind == "boss:posture_break":
                placed.append(("boss-slump.mp3", -1.0, -3.0))
                placed.append(("toy-burst.mp3", -2.0, -2.0))

            for fn, gdb, ddb in placed:
                data = get_sfx(fn)
                if data is None:
                    continue
                add_clip(sfx_bus, data, tl_t, gain_db=gdb)
                event_count += 1
                if ddb < 0.0:
                    add_duck(duck_db, tl_t, min(0.55, len(data) / SR), ddb)

    print(f"  Layered {event_count} event SFX hits (culled {skipped_rapid} dense rapid-fire overlaps)")

    # 2. Layer curated special SFX cues
    for cue in timeline.get("special_sfx", []):
        data = get_sfx(cue["file"])
        if data is None:
            print(f"  WARNING missing special SFX: {cue['file']}")
            continue
        piece = data.copy()
        if "src_start" in cue or "src_end" in cue:
            s0 = int(round(float(cue.get("src_start", 0.0)) * SR))
            s1 = int(round(float(cue.get("src_end", len(piece) / SR)) * SR))
            piece = piece[s0:s1].copy()
        fi = float(cue.get("fade_in_s", 0.0))
        fo = float(cue.get("fade_out_s", 0.0))
        if fi > 0 or fo > 0:
            piece = apply_fades(piece, fade_in_s=fi, fade_out_s=fo)
        add_clip(sfx_bus, piece, float(cue["t"]), gain_db=float(cue.get("gain_db", 0.0)))
        if cue.get("duck_db", 0.0) < 0.0:
            add_duck(duck_db, float(cue["t"]), min(0.75, len(piece) / SR), float(cue["duck_db"]))
        print(f"  Special [{cue['file']}] @ {cue['t']:.3f}s ({cue.get('gain_db', 0.0):+.1f} dB)")

    # 3. Synthesize sub-bass riser (silence lunge), final shot boom & dark ember tail from timeline.json
    sc = timeline.get("synth_cues", {})
    riser_t = float(sc.get("sub_riser_start", 88.50))
    riser_d = float(sc.get("sub_riser_dur", 3.30))
    boom_t = float(sc.get("sub_boom_t", 91.838))
    boom_d = float(sc.get("sub_boom_dur", 2.40))
    ember_t = float(sc.get("ember_tail_start", max(0.0, total_dur - 3.328)))
    ember_d = float(sc.get("ember_tail_dur", total_dur - ember_t))

    add_clip(sfx_bus, synth_sub_riser(riser_d, f0=40.0, f1=92.0, gain_db=-15.5), riser_t, gain_db=0.0)
    add_clip(sfx_bus, synth_sub_boom(boom_d, f0=62.0, f1=26.0, gain_db=-1.5), boom_t, gain_db=0.0)
    add_clip(sfx_bus, synth_ember_tail(ember_d, gain_db=-32.0), ember_t, gain_db=0.0)
    print(f"  Synthesized sub-riser ({riser_t:.2f}->{riser_t+riser_d:.2f}s), sub-boom ({boom_t:.3f}s), ember tail ({ember_t:.2f}->{ember_t+ember_d:.2f}s)")

    duck_lin = (10.0 ** (duck_db / 20.0))[:, None]
    mix = music_bus * duck_lin + sfx_bus
    mix = apply_fades(mix, fade_in_s=0.03, fade_out_s=0.45)

    peak_pre = float(np.max(np.abs(mix)))
    peak_db_pre = 20.0 * math.log10(max(1e-7, peak_pre))
    print(f"Premaster peak: {peak_db_pre:.2f} dBFS")
    if peak_pre > 0.95:
        mix *= (0.95 / peak_pre)
        print(f"  Scaled premaster by {0.95 / peak_pre:.3f} to prevent inter-sample clip")

    premaster = OUT_DIR / "_premaster.wav"
    final_wav = OUT_DIR / "trailer-audio.wav"
    write_wav_f24(premaster, mix)

    # Pass 1: measure loudnorm JSON with generous true-peak headroom
    print("Running ffmpeg two-pass loudnorm (I=-14, TP=-2.5, LRA=11)...")
    p1 = subprocess.run(
        [
            "ffmpeg", "-hide_banner", "-i", str(premaster),
            "-af", "loudnorm=I=-14:TP=-2.5:LRA=11:print_format=json",
            "-f", "null", "-",
        ],
        capture_output=True, text=True, check=True,
    )
    m = re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", p1.stderr, re.S)
    if not m:
        raise RuntimeError(f"Could not parse loudnorm JSON from ffmpeg:\n{p1.stderr[-1200:]}")
    stats = json.loads(m.group(0))
    print(f"  Pass 1: I={stats['input_i']} LUFS, TP={stats['input_tp']} dBTP, LRA={stats['input_lra']} LU")

    # Pass 2: linear loudnorm + ultrasonic rolloff + 4x oversampled true-peak limiter @ 0.62 (-4.15 dBFS) for clean AAC headroom
    af2 = (
        f"loudnorm=I=-14:TP=-2.5:LRA=11:linear=true"
        f":measured_I={stats['input_i']}:measured_TP={stats['input_tp']}"
        f":measured_LRA={stats['input_lra']}:measured_thresh={stats['input_thresh']}"
        f":offset={stats['target_offset']},"
        f"lowpass=f=17500:p=2,"
        f"aresample=192000,"
        f"alimiter=limit=0.62:attack=4:release=60:level=disabled,"
        f"aresample={SR}"
    )
    subprocess.run(
        [
            "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
            "-i", str(premaster),
            "-af", af2,
            "-ar", str(SR), "-ac", str(CHANNELS), "-c:a", "pcm_s24le",
            str(final_wav),
        ],
        check=True,
    )
    premaster.unlink(missing_ok=True)

    p_ebur = subprocess.run(
        [
            "ffmpeg", "-hide_banner", "-i", str(final_wav),
            "-af", "ebur128=peak=true", "-f", "null", "-",
        ],
        capture_output=True, text=True, check=True,
    )
    tail_lines = [ln for ln in p_ebur.stderr.splitlines() if ln.strip()][-12:]
    print("=== Final trailer-audio.wav ebur128 ===")
    for ln in tail_lines:
        print(" ", ln)
    print(f"Wrote {final_wav} ({final_wav.stat().st_size:,} bytes)")


if __name__ == "__main__":
    main()
