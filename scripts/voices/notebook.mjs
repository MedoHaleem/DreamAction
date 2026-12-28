import { readFileSync } from "node:fs";

/** The Colab notebook, cell by cell. It holds the lines and `record.py` itself, so that this one file is all there is to upload. */
export function notebook(cast, lines, clips = {}) {
  const record = readFileSync(new URL("record.py", import.meta.url), "utf8").replaceAll("\r\n", "\n");
  const cells = [
    ["markdown", "# Voices for The Ninth Bed\n\nFish Audio S2 Pro. Needs a GPU with 24 GB: **Runtime > Change runtime type > A100** (or L4). Run the cells from top to bottom.\n\nThe weights are under the Fish Audio Research License: free for research and non-commercial use only. Built with Fish Audio."],
    ["code", `import subprocess\ngpu = subprocess.run(["nvidia-smi", "--query-gpu=name,memory.total", "--format=csv,noheader,nounits"], capture_output=True, text=True).stdout.strip()\nprint(gpu or "no GPU")\nassert gpu and int(gpu.split(",")[1]) > 22000, "Choose L4 or A100 under Runtime > Change runtime type"`],
    ["code", `%%bash\nset -e\napt-get -qq install -y portaudio19-dev libsox-dev ffmpeg > /dev/null\npip -q install uv\ncd /content\n[ -d fish-speech ] || git clone -q --depth 1 https://github.com/fishaudio/fish-speech.git\ncd fish-speech\ngit log -1 --format='fish-speech %H %cs'\nuv sync -q --python 3.12 --extra cu129\nuv run --no-sync python -c "import torch, ormsgpack, soundfile, transformers; print(torch.__version__, torch.cuda.get_device_name(0))"`],
    ["code", `%%bash\nset -e\ncd /content/fish-speech\nuv run --no-sync hf download fishaudio/s2-pro --local-dir checkpoints/s2-pro > /dev/null\ndu -sh checkpoints/s2-pro`],
    ["code", `import json\nfrom pathlib import Path\nPath("/content/lines.json").write_text(json.dumps(json.loads(${JSON.stringify(JSON.stringify({ cast, lines }))})), encoding="utf8")\nPath("/content/record.py").write_text(${JSON.stringify(record)}, encoding="utf8")\nimport base64, subprocess\nhome = Path("/content/voices/auditions"); home.mkdir(parents=True, exist_ok=True)\nfor name, sound in json.loads(${JSON.stringify(JSON.stringify(clips))}).items():\n    (home / f"{name}.flac").write_bytes(base64.b64decode(sound))\n    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(home / f"{name}.flac"), str(home / f"{name}.wav")], check=True)\nprint(len(list(home.glob("*.wav"))), "approved voices")`],
    ["code", `import subprocess, time, urllib.request\nserver = subprocess.Popen("uv run --no-sync python tools/api_server.py --listen 127.0.0.1:8765 --llama-checkpoint-path checkpoints/s2-pro --decoder-checkpoint-path checkpoints/s2-pro/codec.pth --decoder-config-name modded_dac_vq --compile", shell=True, cwd="/content/fish-speech", stdout=open("/content/server.log", "w"), stderr=subprocess.STDOUT)\nfor _ in range(120):\n    try:\n        print(urllib.request.urlopen("http://127.0.0.1:8765/v1/health", timeout=2).read()); break\n    except Exception:\n        assert server.poll() is None, open("/content/server.log").read()[-3000:]\n        time.sleep(5)\nelse:\n    raise RuntimeError(open("/content/server.log").read()[-3000:])\n!nvidia-smi --query-gpu=memory.used,memory.total --format=csv`],
    ["code", `!cd /content/fish-speech && uv run --no-sync python /content/record.py audition`],
    ["code", `# Listen, and put another number into \`take\` where a different voice fits better.\nimport json\nfrom IPython.display import Audio, display\nchosen = json.load(open("/content/voices/chosen.json"))\ntake = {who: c["take"] for who, c in chosen.items()}\n# take["idris"] = 3\nfor who in chosen:\n    chosen[who]["take"] = take[who]\n    for t in chosen[who]["takes"]:\n        print(who, t, "<- chosen" if t["take"] == take[who] else "")\n        display(Audio(f"/content/voices/auditions/{who}-{t['take']}.wav"))\njson.dump(chosen, open("/content/voices/chosen.json", "w"), indent=1)`],
    ["code", `!cd /content/fish-speech && uv run --no-sync python /content/record.py lines 1`],
    ["code", `# Again, only the lines that no take has got right yet\n!cd /content/fish-speech && uv run --no-sync python /content/record.py lines 6`],
    ["code", `!cd /content/fish-speech && uv run --no-sync python /content/record.py best && ls -lh /content/voices.zip /content/takes.zip\nfrom google.colab import files\nfiles.download("/content/voices.zip")`],
  ];
  const split = (text) => text.split("\n").map((line, i, all) => (i < all.length - 1 ? `${line}\n` : line));
  return `${JSON.stringify({
    nbformat: 4, nbformat_minor: 5,
    metadata: { accelerator: "GPU", colab: { gpuType: "A100", provenance: [] }, kernelspec: { name: "python3", display_name: "Python 3" }, language_info: { name: "python" } },
    cells: cells.map(([kind, source], i) => ({ cell_type: kind, id: `cell-${i}`, metadata: {}, source: split(source), ...(kind === "code" && { execution_count: null, outputs: [] }) })),
  }, null, 1)}\n`;
}
