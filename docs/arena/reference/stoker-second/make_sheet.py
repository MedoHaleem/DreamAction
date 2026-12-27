"""Extract an evenly spaced 4x3 (12-frame) timestamped contact sheet from an MP4 video clip."""
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path
from PIL import Image, ImageDraw


def extract_frames_ffmpeg(video: Path, count: int, out_dir: Path) -> list[tuple[float, Image.Image]]:
    probe = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", str(video)],
        capture_output=True, text=True, check=True,
    )
    dur = float(probe.stdout.strip() or "5.0")
    frames: list[tuple[float, Image.Image]] = []
    for i in range(count):
        t = (dur * i) / max(1, count - 1)
        if i == count - 1:
            t = max(0.0, dur - 0.08)
        png = out_dir / f"f{i:02d}.png"
        subprocess.run(
            ["ffmpeg", "-y", "-v", "error", "-ss", f"{t:.3f}", "-i", str(video), "-frames:v", "1", str(png)],
            check=True,
        )
        frames.append((t, Image.open(png).convert("RGB")))
    return frames


def extract_frames_cv2(video: Path, count: int) -> list[tuple[float, Image.Image]]:
    import cv2  # type: ignore

    cap = cv2.VideoCapture(str(video))
    fps = cap.get(cv2.CAP_PROP_FPS) or 24.0
    total = int(cap.get(cv2.CAP_PROP_FRAME_COUNT)) or 120
    frames: list[tuple[float, Image.Image]] = []
    for i in range(count):
        idx = min(total - 1, round((total - 1) * i / max(1, count - 1)))
        cap.set(cv2.CAP_PROP_POS_FRAMES, idx)
        ok, bgr = cap.read()
        if not ok:
            continue
        rgb = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)
        frames.append((idx / fps, Image.fromarray(rgb)))
    cap.release()
    return frames


def make_sheet(video: Path, out_jpg: Path, cols: int = 4, rows: int = 3, cell_w: int = 400) -> None:
    count = cols * rows
    with tempfile.TemporaryDirectory() as tmp:
        if shutil.which("ffmpeg") and shutil.which("ffprobe"):
            frames = extract_frames_ffmpeg(video, count, Path(tmp))
        else:
            frames = extract_frames_cv2(video, count)
    if not frames:
        raise RuntimeError(f"No frames extracted from {video}")
    w0, h0 = frames[0][1].size
    cell_h = round(cell_w * h0 / w0)
    sheet = Image.new("RGB", (cols * cell_w, rows * cell_h), (24, 26, 34))
    draw = ImageDraw.Draw(sheet)
    for idx, (t, img) in enumerate(frames):
        r, c = divmod(idx, cols)
        x, y = c * cell_w, r * cell_h
        resized = img.resize((cell_w, cell_h), Image.Resampling.LANCZOS)
        sheet.paste(resized, (x, y))
        draw.rectangle([x + 6, y + 6, x + 106, y + 28], fill=(10, 14, 28))
        draw.text((x + 12, y + 10), f"f{idx:02d} {t:.2f}s", fill=(255, 211, 106))
    out_jpg.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(out_jpg, quality=88)
    print(f"Saved {out_jpg} ({sheet.width}x{sheet.height}, {len(frames)} frames)")


if __name__ == "__main__":
    if len(sys.argv) < 3:
        sys.exit("Usage: python make_sheet.py <video.mp4> <out-sheet.jpg>")
    make_sheet(Path(sys.argv[1]), Path(sys.argv[2]))
