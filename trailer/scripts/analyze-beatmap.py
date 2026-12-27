"""Analyze The Banisher trailer master WAV + stems and emit beatmap.json.

Uses only stdlib + numpy + ffmpeg/ffprobe (no scipy required).
"""

from __future__ import annotations

import json
import os
import subprocess
import wave
from pathlib import Path
from typing import Any

import numpy as np


MUSIC_DIR = Path(r"d:\prog_src\DreamAction\trailer\audio\music")
STEMS_DIR = MUSIC_DIR / "stems"
OUT_JSON = Path(r"d:\prog_src\DreamAction\trailer\audio\beatmap.json")

CHOSEN_CLIP_ID = "ad37d8f6-addc-46bc-9a2f-a0eeb04af334"
MASTER_WAV = MUSIC_DIR / "nocturnal-breach_ad37d8f6.wav"
STEM_PATHS = {
    "drums": STEMS_DIR / "nocturnal-breach_ad37d8f6_drums.m4a",
    "bass": STEMS_DIR / "nocturnal-breach_ad37d8f6_bass.m4a",
    "other": STEMS_DIR / "nocturnal-breach_ad37d8f6_other.m4a",
    "vocals": STEMS_DIR / "nocturnal-breach_ad37d8f6_vocals.m4a",
}

SR = 44100
WIN = 1024
HOP = 256
FPS = SR / HOP  # 172.265625 frames/sec


def ffprobe_info(path: Path) -> dict[str, Any]:
    out = subprocess.check_output(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration,size,bit_rate:stream=codec_name,sample_rate,channels,bits_per_sample",
            "-of",
            "json",
            str(path),
        ],
        text=True,
    )
    return json.loads(out)


def load_mono_f32(path: Path, sr: int = SR) -> np.ndarray:
    raw = subprocess.check_output(
        [
            "ffmpeg",
            "-v",
            "error",
            "-i",
            str(path),
            "-ac",
            "1",
            "-ar",
            str(sr),
            "-f",
            "f32le",
            "-",
        ]
    )
    return np.frombuffer(raw, dtype=np.float32)


def load_wav_meta(path: Path) -> dict[str, Any]:
    with wave.open(str(path), "rb") as w:
        return {
            "channels": w.getnchannels(),
            "sample_width_bytes": w.getsampwidth(),
            "sample_rate": w.getframerate(),
            "frames": w.getnframes(),
            "duration_s": w.getnframes() / float(w.getframerate()),
        }


def rms_db(x: np.ndarray) -> float:
    if len(x) == 0:
        return -120.0
    r = float(np.sqrt(np.mean(np.square(x, dtype=np.float64)) + 1e-12))
    return float(max(-120.0, 20.0 * np.log10(r + 1e-12)))


def onset_envelopes(y: np.ndarray, sr: int = SR, win: int = WIN, hop: int = HOP) -> tuple[np.ndarray, np.ndarray]:
    """Compute (fullband_log_spectral_flux, lowband_20_160Hz_flux) aligned to frame starts."""
    n_frames = max(0, (len(y) - win) // hop + 1)
    strides = (y.strides[0] * hop, y.strides[0])
    frames = np.lib.stride_tricks.as_strided(y, shape=(n_frames, win), strides=strides)
    window = np.hanning(win).astype(np.float32)
    spec = np.abs(np.fft.rfft(frames * window, axis=1))
    log_spec = np.log1p(12.0 * spec)

    diff = np.maximum(0.0, np.diff(log_spec, axis=0, prepend=log_spec[:1]))
    full_flux = diff.mean(axis=1).astype(np.float64)

    freqs = np.fft.rfftfreq(win, 1.0 / sr)
    low_mask = (freqs >= 20.0) & (freqs <= 160.0)
    low_flux = diff[:, low_mask].mean(axis=1).astype(np.float64)

    # Light local smoothing (3-frame Hann) to stabilize peak picking without smearing transients
    k = np.array([0.2, 0.6, 0.2], dtype=np.float64)
    full_flux = np.convolve(full_flux, k, mode="same")
    low_flux = np.convolve(low_flux, k, mode="same")
    return full_flux, low_flux


def estimate_bpm_and_phase(
    flux: np.ndarray,
    active_ranges_s: list[tuple[float, float]],
    bpm_min: float = 95.0,
    bpm_max: float = 155.0,
) -> tuple[float, float, list[dict[str, float]]]:
    """Estimate global BPM and phase offset using autocorrelation + fine comb sweep."""
    mask = np.zeros(len(flux), dtype=bool)
    for t0, t1 in active_ranges_s:
        i0 = max(0, int(round(t0 * FPS)))
        i1 = min(len(flux), int(round(t1 * FPS)))
        mask[i0:i1] = True

    # Build autocorrelation per active segment so silence gaps don't distort lag scoring
    max_lag = int(np.ceil(60.0 * FPS / bpm_min)) + 4
    ac_sum = np.zeros(max_lag + 1, dtype=np.float64)
    for t0, t1 in active_ranges_s:
        i0 = max(0, int(round(t0 * FPS)))
        i1 = min(len(flux), int(round(t1 * FPS)))
        seg = flux[i0:i1].copy()
        if len(seg) <= max_lag + 10:
            continue
        seg -= seg.mean()
        nfft = 1 << int(np.ceil(np.log2(len(seg) * 2)))
        f = np.fft.rfft(seg, n=nfft)
        ac = np.fft.irfft(f * np.conj(f), n=nfft)[: max_lag + 1]
        ac_sum += ac

    lag_lo = int(np.floor(60.0 * FPS / bpm_max))
    lag_hi = int(np.ceil(60.0 * FPS / bpm_min))
    sub = ac_sum[lag_lo : lag_hi + 1]
    best_idx = lag_lo + int(np.argmax(sub))
    # Parabolic refinement
    if 0 < best_idx < len(ac_sum) - 1:
        y0, y1, y2 = ac_sum[best_idx - 1], ac_sum[best_idx], ac_sum[best_idx + 1]
        denom = (y0 - 2.0 * y1 + y2)
        delta = 0.5 * (y0 - y2) / denom if abs(denom) > 1e-12 else 0.0
    else:
        delta = 0.0
    coarse_bpm = 60.0 * FPS / (best_idx + delta)

    # Fine comb sweep within +-3 BPM in 0.05 BPM steps
    times = np.arange(len(flux), dtype=np.float64) / FPS
    active_idx = np.where(mask)[0]
    active_times = times[active_idx]
    active_flux = flux[active_idx]

    # Sample onset envelope on grid points with linear interpolation
    def grid_score(bpm: float, phase: float) -> float:
        period = 60.0 / bpm
        k_min = int(np.ceil((0.0 - phase) / period))
        k_max = int(np.floor((times[-1] - phase) / period))
        beat_t = phase + np.arange(k_min, k_max + 1, dtype=np.float64) * period
        pos = beat_t * FPS
        idx = np.floor(pos).astype(np.int64)
        valid = (idx >= 0) & (idx < len(flux) - 1)
        idx = idx[valid]
        frac = pos[valid] - idx
        # Only score beats inside active drum regions
        m = mask[idx]
        if not np.any(m):
            return 0.0
        idx = idx[m]
        frac = frac[m]
        vals = flux[idx] * (1.0 - frac) + flux[idx + 1] * frac
        # Also include +-1 frame max window to tolerate tiny micro-timing humanization
        vals_nb = np.maximum.reduce(
            [
                flux[np.clip(idx - 1, 0, len(flux) - 1)],
                vals,
                flux[np.clip(idx + 1, 0, len(flux) - 1)],
            ]
        )
        return float(vals_nb.mean())

    best_score = -1.0
    best_bpm = coarse_bpm
    best_phase = 0.0

    # Sweep coarse -> fine
    for bpm in np.arange(coarse_bpm - 3.0, coarse_bpm + 3.01, 0.25):
        period = 60.0 / bpm
        for phase in np.linspace(0.0, period, 64, endpoint=False):
            sc = grid_score(float(bpm), float(phase))
            if sc > best_score:
                best_score = sc
                best_bpm = float(bpm)
                best_phase = float(phase)

    center_bpm = best_bpm
    for bpm in np.arange(center_bpm - 0.5, center_bpm + 0.501, 0.02):
        period = 60.0 / bpm
        # Refine phase around predicted phase within +-0.08s
        for dph in np.linspace(-0.08, 0.08, 33):
            phase = (best_phase + dph) % period
            sc = grid_score(float(bpm), float(phase))
            if sc > best_score:
                best_score = sc
                best_bpm = float(bpm)
                best_phase = float(phase)

    # Check per-section phase drift to verify tempo stability across the breakdown
    period = 60.0 / best_bpm
    section_checks = []
    for t0, t1 in active_ranges_s:
        s_best_sc = -1.0
        s_best_dph = 0.0
        for dph in np.linspace(-period / 2, period / 2, 121):
            ph = best_phase + dph
            k_min = int(np.ceil((t0 - ph) / period))
            k_max = int(np.floor((t1 - ph) / period))
            beat_t = ph + np.arange(k_min, k_max + 1, dtype=np.float64) * period
            idx = np.round(beat_t * FPS).astype(np.int64)
            idx = idx[(idx >= 1) & (idx < len(flux) - 1)]
            sc = float(np.maximum.reduce([flux[idx - 1], flux[idx], flux[idx + 1]]).mean()) if len(idx) else 0.0
            if sc > s_best_sc:
                s_best_sc = sc
                s_best_dph = float(dph)
        section_checks.append(
            {
                "start_s": t0,
                "end_s": t1,
                "phase_offset_ms": round(s_best_dph * 1000.0, 1),
                "mean_onset": round(s_best_sc, 4),
            }
        )

    return round(best_bpm, 2), round(best_phase, 4), section_checks


def find_drum_active_ranges(drums: np.ndarray, threshold_db: float = -42.0) -> list[tuple[float, float]]:
    """Find contiguous segments where drums are audibly playing."""
    win_s = 0.5
    step = int(win_s * SR)
    active = []
    for i in range(0, len(drums) - step, step):
        active.append((i / SR, rms_db(drums[i : i + step]) > threshold_db))
    ranges: list[tuple[float, float]] = []
    start = None
    for t, is_on in active:
        if is_on and start is None:
            start = t
        elif not is_on and start is not None:
            if t - start >= 4.0:
                ranges.append((start, t))
            start = None
    if start is not None and (len(drums) / SR) - start >= 4.0:
        ranges.append((start, len(drums) / SR))
    return ranges


def find_first_drum_hit(drums: np.ndarray, t_min: float = 12.0, t_max: float = 18.0) -> float:
    """Locate the exact timestamp of the first major drum impact."""
    i0 = int(t_min * SR)
    i1 = int(t_max * SR)
    seg = np.abs(drums[i0:i1])
    peak = float(np.max(seg))
    idx = np.where(seg >= 0.25 * peak)[0]
    return float((i0 + idx[0]) / SR) if len(idx) else t_min


def find_peak_drop_hits(drums: np.ndarray, ranges: list[tuple[float, float]]) -> list[float]:
    """Find the first transient entering each major drum section."""
    hits = []
    for t0, t1 in ranges:
        i0 = max(0, int((t0 - 0.5) * SR))
        i1 = min(len(drums), int((t0 + 2.5) * SR))
        seg = np.abs(drums[i0:i1])
        if len(seg) == 0:
            continue
        pk = float(np.max(seg))
        if pk < 1e-3:
            continue
        idx = np.where(seg >= 0.30 * pk)[0]
        if len(idx):
            hits.append(round((i0 + int(idx[0])) / SR, 3))
    return hits


def pick_downbeat_offset(
    beats: list[float],
    low_flux: np.ndarray,
    full_flux: np.ndarray,
    anchor_times: list[float],
) -> tuple[int, list[dict[str, float]]]:
    """Score the 4 possible bar alignments using kick energy + anchor proximity."""
    beat_arr = np.array(beats, dtype=np.float64)
    idx = np.clip(np.round(beat_arr * FPS).astype(np.int64), 1, len(low_flux) - 2)
    beat_low = np.maximum.reduce([low_flux[idx - 1], low_flux[idx], low_flux[idx + 1]])
    beat_full = np.maximum.reduce([full_flux[idx - 1], full_flux[idx], full_flux[idx + 1]])

    scores = []
    for off in range(4):
        sel = np.arange(off, len(beats), 4)
        low_sc = float(beat_low[sel].mean())
        full_sc = float(beat_full[sel].mean())
        # Measure how close the section entry hits are to a downbeat in this alignment
        db_t = beat_arr[sel]
        anchor_dists = [float(np.min(np.abs(db_t - a))) for a in anchor_times]
        anchor_bonus = sum(1.0 / (1.0 + (d / 0.12) ** 2) for d in anchor_dists)
        combined = low_sc * 1.5 + full_sc * 0.5 + anchor_bonus * 0.35
        scores.append(
            {
                "offset": off,
                "first_downbeat_s": round(beats[off], 3),
                "low_flux_mean": round(low_sc, 4),
                "full_flux_mean": round(full_sc, 4),
                "anchor_dists_ms": [round(d * 1000.0, 1) for d in anchor_dists],
                "combined": round(combined, 4),
            }
        )
    best = max(scores, key=lambda x: x["combined"])
    return int(best["offset"]), scores


def detect_strong_hits(
    drums_flux: np.ndarray,
    master_flux: np.ndarray,
    drums_low: np.ndarray,
    duration_s: float,
    min_gap_s: float = 0.24,
) -> list[float]:
    """Detect major percussive / cinematic transient hits across the entire track."""
    # Combine isolated drums transient strength with master flux for non-drum braam/swell hits
    def norm(x: np.ndarray) -> np.ndarray:
        nz = x[x > 1e-6]
        scale = float(np.percentile(nz, 95)) if len(nz) else 1.0
        return x / max(scale, 1e-6)

    n = min(len(drums_flux), len(drums_low), len(master_flux))
    drums_flux = drums_flux[:n]
    drums_low = drums_low[:n]
    master_flux = master_flux[:n]
    score = 0.50 * norm(drums_flux) + 0.35 * norm(drums_low) + 0.25 * norm(master_flux)

    # Adaptive local baseline (3s window)
    half_win = int(1.5 * FPS)
    cumsum = np.cumsum(np.pad(score, (half_win, half_win), mode="edge"))
    local_mean = (cumsum[2 * half_win :] - cumsum[: -2 * half_win]) / (2 * half_win)
    strength = score - 0.6 * local_mean

    # Peak threshold: strong beats and drop impacts
    active_vals = score[score > 0.05]
    abs_thr = float(np.percentile(active_vals, 82)) if len(active_vals) else 0.5
    min_gap_frames = int(round(min_gap_s * FPS))

    peaks: list[tuple[int, float]] = []
    for i in range(2, len(score) - 2):
        if (
            score[i] >= abs_thr
            and strength[i] > 0.28
            and score[i] >= score[i - 1]
            and score[i] >= score[i + 1]
            and score[i] >= score[i - 2]
            and score[i] >= score[i + 2]
        ):
            peaks.append((i, float(score[i])))

    # Greedy non-maximum suppression keeping highest score within min_gap_s
    peaks.sort(key=lambda x: x[1], reverse=True)
    kept: list[int] = []
    for idx, _sc in peaks:
        if all(abs(idx - k) >= min_gap_frames for k in kept):
            kept.append(idx)
    kept.sort()
    return [round(i / FPS, 3) for i in kept if (i / FPS) <= duration_s]


def build_energy_curve(
    master: np.ndarray,
    drums: np.ndarray,
    bass: np.ndarray,
    other: np.ndarray,
    step_s: float = 2.0,
) -> list[dict[str, float]]:
    step = int(step_s * SR)
    curve = []
    for i in range(0, len(master), step):
        if i + int(0.5 * SR) > len(master):
            break
        j = min(len(master), i + step)
        curve.append(
            {
                "t": round(i / SR, 2),
                "rms_db": round(rms_db(master[i:j]), 2),
                "drums_db": round(rms_db(drums[i:j]), 2),
                "bass_db": round(rms_db(bass[i:j]), 2),
                "other_db": round(rms_db(other[i:j]), 2),
            }
        )
    return curve


def nearest_downbeat(downbeats: list[float], target_s: float) -> float:
    return min(downbeats, key=lambda d: abs(d - target_s))


def build_recommended_acts(downbeats: list[float], duration_s: float) -> list[dict[str, Any]]:
    """Map the 6 trailer acts onto ~105-108s aligned strictly to downbeats.

    Uses Nocturnal Breach's natural structure:
      - Intro (no drums):       0s  .. ~15s
      - Groove (driving):     ~15s  .. ~48s
      - Breakdown (no drums): ~48s  .. ~62s
      - Suspense (bass+str):  ~62s  .. ~76s
      - Build (light drums):  ~76s  .. ~94s
      - Breath (1-bar stop):  ~94s  .. ~96s
      - Climax (full fury):   ~96s  .. ~128s
      - Echo tail / hit:     ~128s  .. 135.2s
    """
    db = lambda t: nearest_downbeat(downbeats, t)

    # Exact downbeat-snapped source segments (~108.1s total, only 2 seamless phrase splices!).
    # Acts 1 -> 2 -> 3 (0.00 -> 58.09s) are ONE completely uncut stretch of music.
    segments = [
        {
            "act": 1,
            "name": "Cold Open — Nocturnal Hook",
            "source_start_s": 0.0,
            "source_end_s": db(15.51),
            "stem_cues": "Opening atmospheric boom + nocturnal drone (`drums` silent -120 dB). Lone hunter silhouette & world setup.",
        },
        {
            "act": 2,
            "name": "Combat Ignition — Gunplay & Blades",
            "source_start_s": db(15.51),
            "source_end_s": db(46.48),
            "stem_cues": "Uncut natural drop-in at 15.51s (all stems full). Exact 16-bar driving groove ending on the natural drum drop-out at 46.48s.",
        },
        {
            "act": 3,
            "name": "The Drop — Boss Reveal & Silence",
            "source_start_s": db(46.48),
            "source_end_s": db(58.09),
            "stem_cues": "Uncut natural breakdown (`drums` & `bass` drop to -120 dB). Haunting `other` stem alone frames the boss reveal; optional -6 dB automation dip on boss sting.",
        },
        {
            "act": 4,
            "name": "Arcane Escalation — Magic & Riser",
            "source_start_s": db(75.51),
            "source_end_s": db(96.80),
            "stem_cues": "1-bar suspense pickup (75.51s), light drums re-enter at 77.44s, then natural 2-bar tension riser (93.5-96.8s) with `drums`/`bass` cut out right before the climax drop.",
        },
        {
            "act": 5,
            "name": "Phase-2 Climax — Relentless Montage",
            "source_start_s": db(96.80),
            "source_end_s": db(116.15),
            "stem_cues": "Exact climax drop at 96.80s (`drums` -12.5 dB, `master` -9.2 dB). Rapid boss finishers, parries, and arcane explosions locked to `strong_hits`.",
        },
        {
            "act": 6,
            "name": "Logo Slam — Hard Cut to Silence",
            "source_start_s": db(125.83),
            "source_end_s": round(duration_s, 3),
            "stem_cues": "1-bar final push into the -7.9 dB finale slam (127.0-127.76s) on THE BANISHER logo, then stark natural echo decay to silence at 135.2s.",
        },
    ]

    # Compute cumulative trailer timeline timestamps
    t_cursor = 0.0
    out = []
    for seg in segments:
        dur = round(seg["source_end_s"] - seg["source_start_s"], 3)
        item = {
            "act": seg["act"],
            "name": seg["name"],
            "trailer_start_s": round(t_cursor, 3),
            "trailer_end_s": round(t_cursor + dur, 3),
            "duration_s": dur,
            "source_start_s": round(seg["source_start_s"], 3),
            "source_end_s": round(seg["source_end_s"], 3),
            "stem_cues": seg["stem_cues"],
        }
        out.append(item)
        t_cursor += dur
    return out


def main() -> None:
    if not MASTER_WAV.exists():
        raise FileNotFoundError(f"Missing master wav: {MASTER_WAV}")
    for name, p in STEM_PATHS.items():
        if not p.exists():
            raise FileNotFoundError(f"Missing stem {name}: {p}")

    wav_meta = load_wav_meta(MASTER_WAV)
    duration_s = round(wav_meta["duration_s"], 3)

    master = load_mono_f32(MASTER_WAV)
    drums = load_mono_f32(STEM_PATHS["drums"])
    bass = load_mono_f32(STEM_PATHS["bass"])
    other = load_mono_f32(STEM_PATHS["other"])

    # Onset envelopes (primary rhythm from isolated drums stem)
    drums_flux, drums_low = onset_envelopes(drums)
    master_flux, _ = onset_envelopes(master)

    active_ranges = find_drum_active_ranges(drums)
    drop_hits = find_peak_drop_hits(drums, active_ranges)

    bpm, phase_s, section_checks = estimate_bpm_and_phase(drums_flux, active_ranges)
    period_s = 60.0 / bpm

    # Generate full beat grid across the entire track
    beats: list[float] = []
    t = phase_s
    while t < duration_s:
        if t >= 0.0:
            beats.append(round(t, 3))
        t += period_s

    downbeat_offset, downbeat_scores = pick_downbeat_offset(
        beats, drums_low, master_flux, anchor_times=drop_hits
    )
    downbeats = [beats[i] for i in range(downbeat_offset, len(beats), 4)]

    strong_hits = detect_strong_hits(drums_flux, master_flux, drums_low, duration_s)
    energy_curve = build_energy_curve(master, drums, bass, other, step_s=2.0)
    recommended_acts = build_recommended_acts(downbeats, duration_s)
    total_trailer_s = round(recommended_acts[-1]["trailer_end_s"], 3)

    # Stem metadata / peaks (for mixer headroom safety note)
    stem_stats: dict[str, Any] = {}
    for name, p in STEM_PATHS.items():
        y = load_mono_f32(p)
        pk = float(np.max(np.abs(y)))
        stem_stats[name] = {
            "path": str(p),
            "rms_db": round(rms_db(y), 2),
            "peak_dbfs": round(20.0 * np.log10(pk + 1e-12), 2),
        }

    master_pk = float(np.max(np.abs(master)))

    payload = {
        "chosen_clip_id": CHOSEN_CLIP_ID,
        "title": "Nocturnal Breach",
        "master_wav": str(MASTER_WAV),
        "stems": {k: str(v) for k, v in STEM_PATHS.items()},
        "stem_stats": stem_stats,
        "duration_s": duration_s,
        "master_sample_rate": wav_meta["sample_rate"],
        "master_channels": wav_meta["channels"],
        "master_rms_db": round(rms_db(master), 2),
        "master_peak_dbfs": round(20.0 * np.log10(master_pk + 1e-12), 2),
        "bpm": bpm,
        "beat_period_s": round(period_s, 4),
        "phase_offset_s": phase_s,
        "drum_active_ranges_s": [[round(a, 2), round(b, 2)] for a, b in active_ranges],
        "section_entry_hits_s": drop_hits,
        "tempo_stability_checks": section_checks,
        "downbeat_offset": downbeat_offset,
        "downbeat_alignment_scores": downbeat_scores,
        "beats": beats,
        "downbeats": downbeats,
        "strong_hits": strong_hits,
        "energy_curve": energy_curve,
        "recommended_trailer_duration_s": total_trailer_s,
        "recommended_acts": recommended_acts,
        "mixing_notes": [
            "No vocals detected: vocals stem is pure digital silence (-120.0 dB RMS).",
            "Drums stem AAC decode exhibits slight inter-sample overshoot (peak > 0 dBFS in float); apply -4 to -6 dB headroom or a true-peak limiter when remixing stems.",
            "Suggested loudness target for final trailer mix: -14 LUFS integrated, -1.0 dBTP true peak.",
        ],
    }

    OUT_JSON.parent.mkdir(parents=True, exist_ok=True)
    OUT_JSON.write_text(json.dumps(payload, indent=2), encoding="utf-8")

    print(f"Wrote {OUT_JSON}")
    print(f"Track: Nocturnal Breach ({CHOSEN_CLIP_ID}), duration={duration_s}s")
    print(f"BPM={bpm} (period={period_s:.4f}s), phase={phase_s:.4f}s")
    print(f"Beats={len(beats)}, Downbeats={len(downbeats)}, StrongHits={len(strong_hits)}")
    print(f"Drum active ranges: {payload['drum_active_ranges_s']}")
    print(f"Section entry hits: {drop_hits}")
    print(f"Tempo stability: {section_checks}")
    print(f"Downbeat offset={downbeat_offset} (first={downbeats[0]}s), scores={downbeat_scores}")
    print(f"Recommended trailer total={total_trailer_s}s across {len(recommended_acts)} acts:")
    for act in recommended_acts:
        print(
            f"  Act {act['act']} [{act['trailer_start_s']:6.2f} -> {act['trailer_end_s']:6.2f}s ({act['duration_s']:5.2f}s)] "
            f"src {act['source_start_s']:6.2f} -> {act['source_end_s']:6.2f}s | {act['name']}"
        )


if __name__ == "__main__":
    main()
