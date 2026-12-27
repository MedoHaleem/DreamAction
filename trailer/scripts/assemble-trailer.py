#!/usr/bin/env python
"""Assemble beat-locked 1080p60 trailer master + web encode + storyboard QA sheets (v2)."""
import argparse
import json
import shutil
import subprocess
import sys
from pathlib import Path

TRAILER_DIR = Path(__file__).resolve().parent.parent
OUT_DIR = TRAILER_DIR / "out"
SEGS_DIR = OUT_DIR / "_segs"

BT709_SETPARAMS = "setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709:range=tv"


def run(cmd: list[str], quiet: bool = True) -> subprocess.CompletedProcess:
    if quiet:
        res = subprocess.run(cmd, capture_output=True, text=True)
        if res.returncode != 0:
            sys.stderr.write(f"FAILED: {' '.join(cmd)}\n{res.stderr}\n")
            raise SystemExit(res.returncode)
        return res
    return subprocess.run(cmd, check=True)


def probe_clip(path: Path) -> dict:
    out = subprocess.check_output([
        "ffprobe", "-v", "error",
        "-show_entries", "format=duration:stream=codec_type,width,height,r_frame_rate,pix_fmt,color_range,color_space,color_transfer,color_primaries",
        "-of", "json", str(path),
    ])
    d = json.loads(out)
    v = next(s for s in d["streams"] if s["codec_type"] == "video")
    v["duration"] = float(d["format"].get("duration", 0.0))
    return v


def render_segment(shot: dict, target_frames: int, fps: int, out_path: Path) -> None:
    dur = target_frames / fps
    kind = shot["kind"]
    src = TRAILER_DIR / shot["source"]
    enc_args = [
        "-c:v", "libx264",
        "-preset", "veryfast",
        "-crf", "12",
        "-pix_fmt", "yuv420p",
        "-colorspace", "bt709",
        "-color_primaries", "bt709",
        "-color_trc", "bt709",
        "-color_range", "tv",
        "-g", str(fps),
        "-bf", "0",
        "-an",
        str(out_path),
    ]

    if kind == "video":
        info = probe_clip(src)
        src_end = float(shot["src_start"]) + dur
        if info["duration"] > 0 and src_end > info["duration"] + 0.02:
            raise SystemExit(f"OUT OF BOUNDS: {shot['id']} needs up to {src_end:.3f}s but {src.name} is {info['duration']:.3f}s")
        is_full = info.get("pix_fmt") == "yuvj420p" or info.get("color_range") == "pc"
        raw_matrix = info.get("color_space") or ("bt470bg" if is_full else "smpte170m")
        matrix_map = {"bt470bg": "bt601", "bt470m": "bt601", "fcc": "bt601", "smpte170m": "smpte170m", "bt709": "bt709"}
        src_matrix = matrix_map.get(raw_matrix, "bt601" if is_full else "smpte170m")
        in_range = "pc" if is_full else "tv"
        already_bt709_tv = (
            not is_full
            and src_matrix == "bt709"
            and info.get("width") == 1920
            and info.get("height") == 1080
        )

        vf_parts = [f"fps={fps}"] if info.get("r_frame_rate") != f"{fps}/1" else []
        if not already_bt709_tv:
            # Lanczos super-sampling for 4K cold_open_chamber.mp4 and pc/bt601 -> tv/bt709 normalization (skipped for native tv/bt709 1080p clips)
            vf_parts.append(
                f"scale=1920:1080:flags=lanczos:in_range={in_range}:out_range=tv"
                f":in_color_matrix={src_matrix}:out_color_matrix=bt709"
            )
        vf_parts.append("setsar=1")
        if shot.get("fade_in_s", 0.0) > 0:
            vf_parts.append(f"fade=t=in:st=0:d={float(shot['fade_in_s']):.3f}")
        if shot.get("fade_out_s", 0.0) > 0:
            st = max(0.0, dur - float(shot["fade_out_s"]))
            vf_parts.append(f"fade=t=out:st={st:.3f}:d={float(shot['fade_out_s']):.3f}")

        ov_rel = shot.get("overlay")
        if ov_rel:
            ov_path = TRAILER_DIR / ov_rel
            ofi = float(shot.get("overlay_fade_in_s", 0.12))
            ofo = float(shot.get("overlay_fade_out_s", 0.12))
            # Preserve exact source matrix/range when entering RGBA for crisp overlay compositing
            bg_chain = ",".join(
                vf_parts + [f"scale=in_range=tv:in_color_matrix=bt709,format=rgba"]
            )
            fc = (
                f"[0:v]{bg_chain}[bg];"
                f"[1:v]format=rgba,"
                f"fade=t=in:st=0:d={ofi:.3f}:alpha=1,"
                f"fade=t=out:st={max(0.0, dur - ofo):.3f}:d={ofo:.3f}:alpha=1[ov];"
                f"[bg][ov]overlay=0:0:format=auto,"
                f"scale=1920:1080:flags=lanczos:out_range=tv:out_color_matrix=bt709,"
                f"format=yuv420p,{BT709_SETPARAMS}[vout]"
            )
            cmd = [
                "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
                "-ss", f"{float(shot['src_start']):.4f}",
                "-t", f"{dur + 0.15:.4f}",
                "-i", str(src),
                "-loop", "1", "-framerate", str(fps),
                "-t", f"{dur + 0.15:.4f}",
                "-i", str(ov_path),
                "-filter_complex", fc,
                "-map", "[vout]",
                "-frames:v", str(target_frames),
                "-r", str(fps),
                *enc_args,
            ]
        else:
            vf_parts.append("format=yuv420p")
            vf_parts.append(BT709_SETPARAMS)
            cmd = [
                "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
                "-ss", f"{float(shot['src_start']):.4f}",
                "-t", f"{dur + 0.15:.4f}",
                "-i", str(src),
                "-vf", ",".join(vf_parts),
                "-frames:v", str(target_frames),
                "-r", str(fps),
                *enc_args,
            ]
        run(cmd)

    elif kind == "image":
        fi = float(shot.get("fade_in_s", 0.16))
        fo = float(shot.get("fade_out_s", 0.16))
        vf = (
            f"scale=1920:1080:flags=lanczos:out_range=tv:out_color_matrix=bt709,"
            f"setsar=1,format=yuv420p,"
            f"fade=t=in:st=0:d={fi:.3f},"
            f"fade=t=out:st={max(0.0, dur - fo):.3f}:d={fo:.3f},"
            f"{BT709_SETPARAMS}"
        )
        cmd = [
            "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
            "-loop", "1", "-framerate", str(fps),
            "-t", f"{dur + 0.1:.4f}",
            "-i", str(src),
            "-vf", vf,
            "-frames:v", str(target_frames),
            "-r", str(fps),
            *enc_args,
        ]
        run(cmd)

    elif kind == "endcard":
        info = probe_clip(src)
        src_end = float(shot["src_start"]) + dur
        if info["duration"] > 0 and src_end > info["duration"] + 0.02:
            raise SystemExit(f"OUT OF BOUNDS: {shot['id']} needs up to {src_end:.3f}s but {src.name} is {info['duration']:.3f}s")
        raw_matrix = info.get("color_space") or "smpte170m"
        matrix_map = {"bt470bg": "bt601", "bt470m": "bt601", "fcc": "bt601", "smpte170m": "smpte170m", "bt709": "bt709"}
        src_matrix = matrix_map.get(raw_matrix, "smpte170m")
        overlays = shot["overlays"]
        inputs = [
            "-ss", f"{float(shot['src_start']):.4f}",
            "-t", f"{dur + 0.15:.4f}",
            "-i", str(src),
        ]
        for ov in overlays:
            inputs.extend([
                "-loop", "1", "-framerate", str(fps),
                "-t", f"{dur + 0.15:.4f}",
                "-i", str(TRAILER_DIR / ov["file"]),
            ])

        fc = [
            f"[0:v]fps={fps},scale=1920:1080:flags=lanczos:in_range=tv:out_range=tv"
            f":in_color_matrix={src_matrix}:out_color_matrix=bt709,setsar=1,format=rgba[bg]"
        ]
        cur = "bg"
        for idx, ov in enumerate(overlays):
            s0 = float(ov["start_offset"])
            s1 = float(ov["end_offset"])
            fi = float(ov.get("fade_in_s", 0.25))
            fo = float(ov.get("fade_out_s", 0.4))
            ov_lbl = f"ov{idx}"
            next_lbl = f"comp{idx}"
            fc.append(
                f"[{idx + 1}:v]format=rgba,"
                f"fade=t=in:st={s0:.3f}:d={fi:.3f}:alpha=1,"
                f"fade=t=out:st={max(s0, s1 - fo):.3f}:d={fo:.3f}:alpha=1[{ov_lbl}]"
            )
            fc.append(
                f"[{cur}][{ov_lbl}]overlay=0:0:enable='between(t,{s0:.3f},{s1:.3f})':format=auto[{next_lbl}]"
            )
            cur = next_lbl

        flash_in = float(shot.get("flash_in_s", 0.0))
        if flash_in > 0:
            fc.append(
                f"color=c=#ffd884:s=1920x1080:r={fps}:d={flash_in + 0.05:.3f},format=rgba,"
                f"fade=t=out:st=0:d={flash_in:.3f}:alpha=1[fl]"
            )
            fc.append(f"[{cur}][fl]overlay=0:0:enable='lte(t,{flash_in:.3f})':format=auto[flcomp]")
            cur = "flcomp"

        fo_end = float(shot.get("fade_out_s", 0.4))
        fc.append(
            f"[{cur}]scale=1920:1080:flags=lanczos:out_range=tv:out_color_matrix=bt709,"
            f"format=yuv420p,"
            f"fade=t=out:st={max(0.0, dur - fo_end):.3f}:d={fo_end:.3f},"
            f"{BT709_SETPARAMS}[vout]"
        )

        cmd = [
            "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
            *inputs,
            "-filter_complex", ";".join(fc),
            "-map", "[vout]",
            "-frames:v", str(target_frames),
            "-r", str(fps),
            *enc_args,
        ]
        run(cmd)
    else:
        raise ValueError(f"Unknown shot kind: {kind}")


def build_storyboard(mp4_path: Path, total_dur: float) -> None:
    tmp_dir = OUT_DIR / "_sb"
    tmp_dir.mkdir(parents=True, exist_ok=True)
    step = 2.1
    times = []
    t = 0.5
    while t < total_dur - 0.15:
        times.append(round(t, 2))
        t += step
    if times[-1] < total_dur - 2.0:
        times.append(round(total_dur - 1.5, 2))

    cols = 6
    rows = (len(times) + cols - 1) // cols
    tw, th = 480, 270
    for i, ts in enumerate(times):
        fp = tmp_dir / f"f_{i:03d}.jpg"
        mm = int(ts // 60)
        ss = ts - mm * 60
        label = f"{mm:02d}\\:{ss:04.1f}"
        run([
            "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
            "-ss", f"{ts:.2f}", "-i", str(mp4_path),
            "-frames:v", "1",
            "-vf", (
                f"scale={tw}:{th},"
                f"drawbox=x=6:y=6:w=112:h=30:color=black@0.72:t=fill,"
                f"drawtext=text='{label}':x=14:y=12:fontsize=20:fontcolor=0xffe9b0:font=Arial"
            ),
            "-q:v", "3",
            str(fp),
        ])

    sheet_path = OUT_DIR / "final-storyboard.jpg"
    run([
        "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
        "-framerate", "1", "-i", str(tmp_dir / "f_%03d.jpg"),
        "-vf", f"tile={cols}x{rows}:padding=4:margin=4:color=0x0b0d18",
        "-frames:v", "1", "-q:v", "3",
        str(sheet_path),
    ])

    half_h = ((rows + 1) // 2) * (th + 4) + 4
    run([
        "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
        "-i", str(sheet_path),
        "-vf", f"crop=iw:{half_h}:0:0",
        "-q:v", "3", str(OUT_DIR / "final-storyboard-top.jpg"),
    ])
    run([
        "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
        "-i", str(sheet_path),
        "-vf", f"crop=iw:ih-{half_h}:0:{half_h}",
        "-q:v", "3", str(OUT_DIR / "final-storyboard-bot.jpg"),
    ])
    shutil.rmtree(tmp_dir, ignore_errors=True)
    print(f"Built {sheet_path} ({len(times)} frames, {cols}x{rows})")


def run_qa_probe(mp4_path: Path, full_checks: bool = False) -> None:
    print(f"=== ffprobe: {mp4_path.name} ===")
    probe = subprocess.check_output([
        "ffprobe", "-v", "error",
        "-show_entries",
        "format=duration,size,bit_rate:stream=index,codec_type,codec_name,profile,level,width,height,r_frame_rate,pix_fmt,color_range,color_space,color_transfer,color_primaries,sample_rate,channels,nb_frames,duration",
        "-of", "json", str(mp4_path),
    ]).decode()
    print(probe)

    if full_checks:
        print(f"=== ebur128: {mp4_path.name} ===")
        pe = subprocess.run([
            "ffmpeg", "-hide_banner", "-i", str(mp4_path),
            "-af", "ebur128=peak=true", "-f", "null", "-",
        ], capture_output=True, text=True, check=True)
        for ln in [l for l in pe.stderr.splitlines() if l.strip()][-12:]:
            print(" ", ln)

        print(f"=== volumedetect & blackdetect: {mp4_path.name} ===")
        pv = subprocess.run([
            "ffmpeg", "-hide_banner", "-i", str(mp4_path),
            "-vf", "blackdetect=d=0.6:pix_th=0.05",
            "-af", "volumedetect",
            "-f", "null", "-",
        ], capture_output=True, text=True, check=True)
        for ln in pv.stderr.splitlines():
            if any(k in ln for k in ("black_start", "mean_volume", "max_volume", "n_samples")):
                print(" ", ln)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--keep-segs", action="store_true")
    ap.add_argument("--skip-qa", action="store_true")
    args = ap.parse_args()

    timeline = json.loads((TRAILER_DIR / "timeline.json").read_text(encoding="utf-8"))
    fps = int(timeline["fps"])
    audio_wav = OUT_DIR / "trailer-audio.wav"
    if not audio_wav.exists():
        raise SystemExit(f"Missing {audio_wav}; run mix-audio.py first.")

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    SEGS_DIR.mkdir(parents=True, exist_ok=True)

    concat_list = SEGS_DIR / "concat.txt"
    lines = []
    cum_frames = 0
    for shot in timeline["shots"]:
        end_frame = int(round(float(shot["end"]) * fps))
        n_frames = end_frame - cum_frames
        cum_frames = end_frame
        seg_path = SEGS_DIR / f"{shot['id']}.mp4"
        print(f"Rendering {shot['id']} ({shot['kind']}, {n_frames}f = {n_frames/fps:.3f}s) <- {shot['source']}")
        render_segment(shot, n_frames, fps, seg_path)
        lines.append(f"file '{seg_path.as_posix()}'")

    concat_list.write_text("\n".join(lines) + "\n", encoding="utf-8")
    total_dur = cum_frames / fps
    print(f"Total video frames: {cum_frames} ({total_dur:.3f}s @ {fps}fps)")

    final_mp4 = OUT_DIR / "the-banisher-trailer.mp4"
    print(f"Muxing archival master (CRF 17) -> {final_mp4}...")
    run([
        "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
        "-f", "concat", "-safe", "0", "-i", str(concat_list),
        "-i", str(audio_wav),
        "-map", "0:v:0", "-map", "1:a:0",
        "-vf", BT709_SETPARAMS,
        "-c:v", "libx264",
        "-profile:v", "high",
        "-level", "4.2",
        "-crf", "17",
        "-preset", "medium",
        "-pix_fmt", "yuv420p",
        "-colorspace", "bt709",
        "-color_primaries", "bt709",
        "-color_trc", "bt709",
        "-color_range", "tv",
        "-c:a", "aac",
        "-b:a", "320k",
        "-ar", "48000",
        "-ac", "2",
        "-shortest",
        "-movflags", "+faststart",
        str(final_mp4),
    ])

    web_mp4 = OUT_DIR / "the-banisher-trailer-web.mp4"
    print(f"Muxing web-share encode (CRF 24, maxrate 14M) -> {web_mp4}...")
    run([
        "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
        "-f", "concat", "-safe", "0", "-i", str(concat_list),
        "-i", str(audio_wav),
        "-map", "0:v:0", "-map", "1:a:0",
        "-vf", BT709_SETPARAMS,
        "-c:v", "libx264",
        "-profile:v", "high",
        "-level", "4.2",
        "-crf", "24",
        "-maxrate", "14M",
        "-bufsize", "28M",
        "-preset", "medium",
        "-pix_fmt", "yuv420p",
        "-colorspace", "bt709",
        "-color_primaries", "bt709",
        "-color_trc", "bt709",
        "-color_range", "tv",
        "-c:a", "aac",
        "-b:a", "320k",
        "-ar", "48000",
        "-ac", "2",
        "-shortest",
        "-movflags", "+faststart",
        str(web_mp4),
    ])

    build_storyboard(final_mp4, total_dur)

    if not args.keep_segs:
        shutil.rmtree(SEGS_DIR, ignore_errors=True)

    if not args.skip_qa:
        run_qa_probe(final_mp4, full_checks=True)
        run_qa_probe(web_mp4, full_checks=True)


if __name__ == "__main__":
    main()
