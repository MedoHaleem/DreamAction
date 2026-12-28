"""Runs in Colab, inside fish-speech's own environment, against its API server on this machine.

  audition: takes for each character without an approved voice, until three fit in pitch, sex and words
  lines n:  every line with that voice as the reference, each take judged; a line is said again, up to n times, until one is right
  best:     packs the best take of each line, lossless, and the others as MP3 to choose from by ear
Everything is kept in /content/voices, so either step can be stopped and started again.
"""
import difflib, io, json, re, shutil, subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
import ormsgpack, requests, soundfile, torch, torchaudio
from transformers import pipeline

HOME = Path("/content/voices")
DATA = json.loads(Path("/content/lines.json").read_text(encoding="utf8"))
CAST, LINES = DATA["cast"], DATA["lines"]
# Auditions go on until so many takes fit, and at most so long.
FITTING, MOST = 3, 10
GOOD = 0.9
# S2 Pro alone fills 20 GB, so only a larger card has room for the judges too.
DEVICE = "cuda" if torch.cuda.get_device_properties(0).total_memory > 35e9 else "cpu"
ear = pipeline("automatic-speech-recognition", "openai/whisper-small.en", device=DEVICE)


def say(text, seed, reference=None):
    body = {"text": text, "format": "wav", "seed": seed, "references": [reference] if reference else [],
            "use_memory_cache": "on", "normalize": True, "streaming": False, "chunk_length": 500}
    answer = requests.post("http://127.0.0.1:8765/v1/tts", data=ormsgpack.packb(body), headers={"content-type": "application/msgpack"}, timeout=300)
    answer.raise_for_status()
    sound, rate = soundfile.read(io.BytesIO(answer.content), dtype="float32")
    return (sound if sound.ndim == 1 else sound.mean(1)), rate


def plain(text):
    # Numbers and spellings alike: Whisper writes "40" where the script has "forty".
    return re.sub(r"[^a-z0-9 ]", "", ear.tokenizer.normalize(text.replace("-", " "))).split()


def likeness(sound, rate, text):
    at16 = torchaudio.functional.resample(torch.from_numpy(sound), rate, 16000).numpy()
    heard = ear({"raw": at16, "sampling_rate": 16000})["text"].strip()
    return difflib.SequenceMatcher(None, "".join(plain(heard)), "".join(plain(text)), autojunk=False).ratio(), heard


def pitch(sound, rate):
    frames = torchaudio.functional.detect_pitch_frequency(torch.from_numpy(sound)[None], rate, freq_low=60, freq_high=400)[0].numpy()
    hop = len(sound) / len(frames)
    loud = np.array([np.sqrt(np.mean(sound[int(i * hop):int((i + 1) * hop)] ** 2)) for i in range(len(frames))])
    return float(np.median(frames[loud > loud.max() * 0.2]))


def audition():
    (HOME / "auditions").mkdir(parents=True, exist_ok=True)
    book = HOME / "chosen.json"
    chosen = json.loads(book.read_text()) if book.exists() else {}
    judge = pipeline("audio-classification", "alefiury/wav2vec2-large-xlsr-53-gender-recognition-librispeech", device="cpu")
    for who, part in CAST.items():
        if "take" in part and (HOME / "auditions" / f"{who}-{part['take']}.wav").exists():
            chosen[who] = {**chosen.get(who, {"takes": []}), "take": part["take"]}
            continue
        takes = []
        start = part.get("take", part.get("from", 0))
        for n in [start] if "take" in part else range(start, start + MOST):
            sound, rate = say(f"[{part['voice']}] {part['audition']}", 1000 + n)
            score, heard = likeness(sound, rate, part["audition"])
            hz = pitch(sound, rate)
            low, high = part["pitch"]
            at16 = torchaudio.functional.resample(torch.from_numpy(sound), rate, 16000).numpy()
            sounds = {r["label"].lower(): r["score"] for r in judge({"raw": at16, "sampling_rate": 16000})}
            right = sounds[part["sex"]] if "sex" in part else 1
            take = {"take": n, "hz": round(hz), "off": round(max(low - hz, hz - high, 0) / low, 3), "right": round(right, 3), "likeness": round(score, 3), "seconds": round(len(sound) / rate, 1)}
            soundfile.write(HOME / "auditions" / f"{who}-{n}.wav", sound, rate)
            takes.append(take)
            print(who, take, flush=True)
            if sum(fits(t) for t in takes) >= FITTING:
                break
        best = min(takes, key=lambda t: (not fits(t), t["right"] < 0.9, t["off"], -t["likeness"]))
        chosen[who] = {"take": best["take"], "takes": [t for t in takes if t["right"] >= 0.9] or takes}
        print(who, "->", best, flush=True)
        book.write_text(json.dumps(chosen, indent=1))
    book.write_text(json.dumps(chosen, indent=1))


def fits(take):
    return take["right"] >= 0.9 and take["off"] <= 0.1 and take["likeness"] >= GOOD


def lines():
    """Take by take through the whole script, so that a run that breaks off still leaves every line with a voice."""
    from transformers import AutoFeatureExtractor, AutoModelForAudioXVector
    chosen = json.loads((HOME / "chosen.json").read_text())
    (HOME / "takes").mkdir(parents=True, exist_ok=True)
    log = HOME / "takes.json"
    report = json.loads(log.read_text()) if log.exists() else {}
    judge = pipeline("audio-classification", "alefiury/wav2vec2-large-xlsr-53-gender-recognition-librispeech", device=DEVICE)
    prepare = AutoFeatureExtractor.from_pretrained("microsoft/wavlm-base-plus-sv")
    speaker = AutoModelForAudioXVector.from_pretrained("microsoft/wavlm-base-plus-sv").to(DEVICE).eval()

    def ears(sound, rate):
        at16 = torchaudio.functional.resample(torch.from_numpy(sound), rate, 16000).numpy()
        with torch.no_grad():
            print_ = speaker(**prepare(at16, sampling_rate=16000, return_tensors="pt").to(DEVICE)).embeddings[0]
        return torch.nn.functional.normalize(print_, dim=0), {r["label"].lower(): r["score"] for r in judge({"raw": at16, "sampling_rate": 16000})}

    voices = {}
    for who, part in CAST.items():
        clip = HOME / "auditions" / f"{who}-{chosen[who]['take']}.wav"
        sound, rate = soundfile.read(clip, dtype="float32")
        voice, sex = ears(sound if sound.ndim == 1 else sound.mean(1), rate)
        voices[who] = {"voice": voice, "sex": max(sex, key=sex.get), "reference": {"audio": clip.read_bytes(), "text": part["audition"]}}

    def weigh(key, n, sound, rate):
        line = LINES[key]
        words, heard = likeness(sound, rate, line["text"])
        voice, sex = ears(sound, rate)
        frame = rate // 50
        loud = np.sqrt(np.mean(sound[:len(sound) // frame * frame].reshape(-1, frame) ** 2, axis=1))
        on = np.flatnonzero(loud > loud.max() * 0.03)
        if on.size < 2:
            return
        faults = []
        if (np.diff(on).max(initial=1) - 1) / 50 > 2: faults.append("gap")
        if loud[-2:].max() > loud.max() * 0.25: faults.append("cut off")
        if np.mean(np.abs(sound) > 0.99) > 1e-4: faults.append("clipped")
        pace = len(line["text"]) / ((on[-1] - on[0] + 1) / 50)
        if pace > 30 or (pace < 5 and len(line["text"]) > 25) or on[-1] - on[0] > 50 * (3 + len(line["text"]) / 5): faults.append("pace")
        if sex[voices[line["who"]]["sex"]] < 0.5: faults.append("sex")
        same = float(voice @ voices[line["who"]]["voice"])
        soundfile.write(HOME / "takes" / f"{key}.{n}.wav", sound, rate)
        report.setdefault(key, {})[str(n)] = {"words": round(words, 3), "same": round(same, 3), "faults": faults, "heard": heard, "seconds": round(len(sound) / rate, 2),
                                              "score": round(words + 0.3 * same - 0.3 * len(faults), 3)}

    began, done = time.time(), 0
    with ThreadPoolExecutor(1) as judging:
        for n in range(1, int(sys.argv[2]) + 1):
            waiting = []
            for key, line in LINES.items():
                takes = report.get(key, {})
                if str(n) in takes or any(right(t) for t in takes.values()):
                    continue
                try:
                    sound, rate = say(line["say"], n, voices[line["who"]]["reference"])
                except Exception as error:
                    print("no take", key, n, error, flush=True)
                    continue
                waiting.append(judging.submit(weigh, key, n, sound, rate))
                done += 1
                if done % 40 == 0:
                    [w.result() for w in waiting]
                    log.write_text(json.dumps(report, indent=1))
                    print(f"take {n}: {done}, {(time.time() - began) / done:.1f} s each", flush=True)
            [w.result() for w in waiting]
            log.write_text(json.dumps(report, indent=1))
    weak = {k: max(t.values(), key=lambda x: x["score"]) for k, t in report.items() if not any(x["words"] >= GOOD and not x["faults"] for x in t.values())}
    print(f"done: {len(report)} of {len(LINES)} lines, {len(weak)} without a good take")
    for key, t in weak.items():
        print(t["words"], t["faults"], key, "|", LINES[key]["text"][:80], "|", t["heard"][:80])


def right(take):
    """Beyond this another take gains nothing that can be measured. Under two seconds, a voice is too short to be compared."""
    return take["words"] >= 0.97 and (take["same"] >= 0.9 or take["seconds"] < 2) and not take["faults"]


def best():
    report = json.loads((HOME / "takes.json").read_text())
    for folder in ("lines", "others"):
        shutil.rmtree(HOME / folder, ignore_errors=True)
        (HOME / folder).mkdir()
    def pack(item):
        key, takes = item
        top = max(takes, key=lambda n: takes[n]["score"])
        for n in takes:
            to = HOME / ("lines" if n == top else "others") / (f"{key}.flac" if n == top else f"{key}.{n}.mp3")
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(HOME / "takes" / f"{key}.{n}.wav"), "-b:a", "64k", str(to)], check=True)
        return key, {**takes[top], "take": top}
    with ThreadPoolExecutor(8) as pool:
        (HOME / "report.json").write_text(json.dumps(dict(pool.map(pack, report.items())), indent=1))
    subprocess.run("rm -f /content/voices.zip /content/takes.zip; zip -q -0 -r /content/voices.zip lines report.json takes.json chosen.json; zip -q -0 -r /content/takes.zip others", shell=True, cwd=HOME, check=True)


{"audition": audition, "lines": lines, "best": best}[sys.argv[1]]()
