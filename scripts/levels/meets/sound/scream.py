"""Cut the Opera's two fmusic performances to the staged reveal, then leave a breath of dead air.

    python scripts/levels/meets/sound/scream.py

Uses the finished loops so rebuilding the scene needs no raw recordings or network access.
"""
from pathlib import Path
import subprocess

scripts = Path(__file__).resolve().parents[3]
music = scripts / "levels/music"
effects = scripts / "arena/sound/effects"

# The returning player starts on the intake at 9.3. Cut both stems before the mouth opens;
# only the pressure front reaching the stage at 12.1 brings the orchestra back.
subprocess.run([
    "ffmpeg", "-loglevel", "error", "-y",
    "-i", music / "opera_calm.mp3", "-i", music / "opera_boss.mp3",
    "-filter_complex",
    "[0:a]atrim=start=0.25:duration=7.45,asetpts=PTS-STARTPTS,afade=in:d=0.4,afade=out:st=5.2:d=2.25[a];"
    "[1:a]asplit[intake][cry];"
    "[intake]atrim=start=4.25:duration=5.75,asetpts=PTS-STARTPTS,areverse,afade=in:d=2.25,"
    "afade=out:st=5.69:d=0.06,adelay=5200:all=1[b];"
    "[cry]atrim=start=0.25:duration=3.5,asetpts=PTS-STARTPTS,afade=out:st=2.5:d=1,adelay=12100:all=1[c];"
    "[a][b][c]amix=inputs=3:normalize=0,alimiter=limit=0.93:latency=1",
    "-ar", "44100", "-b:a", "160k", effects / "meet-scream.mp3",
], check=True)
