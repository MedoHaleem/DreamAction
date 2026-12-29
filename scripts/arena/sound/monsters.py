"""Dark-horror monster vocalization, telegraph, death, and cursed-foley plugin for build-effects.py.

Owns 17 effect families (45 files):
  - fall-1..4              (nightmare death screams + rattle + wet carcass collapse)
  - foe-pain-1..4          (short immediate monster pain grunts/gasps/yelps on hit)
  - foe-pain-weak-1..3     (piercing agonized critical weak-spot shrieks + bone crack)
  - boss-pain-1..3         (colossal cavernous boss stagger/pain bellows)
  - foe-bark-alert-1..3    (eerie predator spotting snarl / rasping growl / hiss)
  - foe-bark-answer-1..3   (creepy answering pack-call rasp / croak / choking grunt)
  - foe-bark-flank-1..3    (hushed stalking hiss / wet throat-click / whispered gasp)
  - windup-1..3            (inward wheezing gasp rising into feral snarl/shriek)
  - rise-1..3              (shadow emergence: wheezing groan + rattle + bone crack)
  - slash-1..3             (feral lunging snap/hiss + tearing wet claw rip)
  - pursuer-charge-1..2    (colossal demonic charge bellow + sub-throat weight)
  - teeth-chatter-1..2     (frantic wet jaw-clicking & rabid feral chittering)
  - teeth-bite-1..2        (bone-snapping jaw chomp + rabid lunge screech + crunch)
  - phone-blast            (cursed telephone-filtered phantom shriek + rotary slam)
  - boss-tell-sweep-1..2   (monstrous sweeping snarl + tearing air surge)
  - boss-tell-leap-1..2    (deep crouch-inhale & cavernous threat bellow)
  - boss-tell-cast-1..2    (eerie ghostly tritone-clustered shriek-wail swell)

ALL raw horror slices stay strictly inside ear-verified zero-word, zero-music windows.
Run standalone to rebuild and verify all monster effects:
    python scripts/arena/sound/monsters.py
"""

import importlib.util
import os
import sys
import urllib.request

import numpy as np

# Ear-verified dry horror vocal and gore foley clips already cached in ARENA_SOUND_RAW.
NEW_CLIPS = {
    "horror_screams": (
        "e8d62e82-fa11-41ec-b2eb-4e955d46c063",
        "Inhuman demonic death screams and hollow phantom sigh.",
    ),
    "mon_shrieks": (
        "eaba4fc0-bab3-4c66-b151-0c502f4c64ba",
        "Wordless inhuman death shrieks, agony screams, wails, guttural groans, feral screech.",
    ),
    "mon_agony": (
        "baebb96f-4e79-4c92-b300-b8f62295119f",
        "Sharp pain gasps, choked whimpers, shuddering sighs, deep vibrating monster groan.",
    ),
    "mon_guttural": (
        "1f7a433f-c5af-4cd9-88df-9503a27a18c5",
        "Low guttural grunts, wet choking chuckles, deep sub-bass growls, spitting hiss, snarls.",
    ),
    "horror_pain": (
        "5bf01d09-26b5-461d-b95f-d567dff77813",
        "Visceral pain grunts, harsh wounded monster yelp, piercing agonized screams.",
    ),
    "horror_roars": (
        "9b7f6cc9-6aa3-488b-a093-bb4edb12820b",
        "Colossal dry cavernous demonic roar.",
    ),
    "mon_screams": (
        "975e7563-75ce-43ec-aff1-5d5fc405dea1",
        "Raw torn-throat agonizing death scream.",
    ),
    "mon_grunts": (
        "a9614494-686d-4107-ad8a-33734f2384aa",
        "Creepy dry monster grunts, gasps, and low guttural croaks.",
    ),
    "mon_whispers": (
        "da037f44-2acd-4129-bc5c-34d65feac40c",
        "Sinister wet wheezing groans, rapid clicking bone chitter, cold rasping hisses.",
    ),
    "mon_chitter": (
        "724f7c86-7c0d-4e9a-93b5-0b6eb2d3b8e5",
        "Pure dry frantic wet teeth-clicking and chattering.",
    ),
    "horror_gore": (
        "0bdbb38d-49f7-47ef-ae09-095f0fad07d8",
        "Dry cinematic horror gore, bone-snap, and heavy collapsing carcass impacts.",
    ),
}

# Supporting physical foley clips already owned by impacts.py (only used as fallback if standalone).
_SUPPORT_CLIPS = {
    "imp_flesh": "6b7226c5-1f7a-458d-b7af-48cd1a1e61ae",
    "imp_shatter": "e2d72187-0ac4-476b-9601-9130ddd1380f",
}

# Real CC0 Public Domain horror foley & creature clips from Freesound (auto-cached in ARENA_SOUND_RAW/web_bones).
WEB_CLIPS = {
    "bone_crack_cc0": (
        "cc0_414505.mp3",
        "https://cdn.freesound.org/previews/414/414505_5176501-hq.mp3",
        "CC0 — Bone cracking(sound effect).wav by renspiep (https://freesound.org/people/renspiep/sounds/414505/)",
    ),
    "bone_snap_cc0": (
        "cc0_181107.mp3",
        "https://cdn.freesound.org/previews/181/181107_544580-hq.mp3",
        "CC0 — Carrot Snaps and Crunches.wav by lolamadeus (https://freesound.org/people/lolamadeus/sounds/181107/)",
    ),
    "flesh_rip_cc0": (
        "cc0_30931.mp3",
        "https://cdn.freesound.org/previews/30/30931_15696-hq.mp3",
        "CC0 — rip_tear FLESH!.wav by aust_paul (https://freesound.org/people/aust_paul/sounds/30931/)",
    ),
    "gut_rip_cc0": (
        "cc0_530919.mp3",
        "https://cdn.freesound.org/previews/530/530919_11537497-hq.mp3",
        "CC0 — Gut Rip (Unbladed) by magnuswaker (https://freesound.org/people/magnuswaker/sounds/530919/)",
    ),
    "teeth_chatter_a_cc0": (
        "cc0_641217.mp3",
        "https://cdn.freesound.org/previews/641/641217_11954823-hq.mp3",
        "CC0 — Teeth Chattering.wav by Vanalosswen (https://freesound.org/people/Vanalosswen/sounds/641217/)",
    ),
    "teeth_chatter_b_cc0": (
        "cc0_182867.mp3",
        "https://cdn.freesound.org/previews/182/182867_3409336-hq.mp3",
        "CC0 — Chattering Teeth (foley) by FableVision_Studios (https://freesound.org/people/FableVision_Studios/sounds/182867/)",
    ),
    "monster_hiss_cc0": (
        "cc0_673425.mp3",
        "https://cdn.freesound.org/previews/673/673425_13324371-hq.mp3",
        "CC0 — Monster Hiss by courtneyeck (https://freesound.org/people/courtneyeck/sounds/673425/)",
    ),
    "zombie_growl_cc0": (
        "cc0_555417.mp3",
        "https://cdn.freesound.org/previews/555/555417_8247784-hq.mp3",
        "CC0 — Zombie Growl 5.wav by tonsil5 (https://freesound.org/people/tonsil5/sounds/555417/)",
    ),
    "monster_growls_cc0": (
        "cc0_869056.mp3",
        "https://cdn.freesound.org/previews/869/869056_19205925-hq.mp3",
        "CC0 — Monster_Growls_Grunts_10 by SignatureSoundsOrg (https://freesound.org/people/SignatureSoundsOrg/sounds/869056/)",
    ),
    "beast_grunts_cc0": (
        "cc0_868444.mp3",
        "https://cdn.freesound.org/previews/868/868444_16968183-hq.mp3",
        "CC0 — Various growls & roars for monster or beast enemies (https://freesound.org/people/16968183/sounds/868444/)",
    ),
    "monster_pain_cc0": (
        "cc0_567998.mp3",
        "https://cdn.freesound.org/previews/567/567998_8216881-hq.mp3",
        "CC0 — monster_sound_medium_pain.wav by Leadstarson (https://freesound.org/people/Leadstarson/sounds/567998/)",
    ),
    "shadow_hit_cc0": (
        "cc0_570857.mp3",
        "https://cdn.freesound.org/previews/570/570857_12068810-hq.mp3",
        "CC0 — shadowBoss_hit.wav by rafaelzimrp (https://freesound.org/people/rafaelzimrp/sounds/570857/)",
    ),
}

OWN_PREFIXES = (
    "fall",
    "foe-pain",
    "foe-pain-weak",
    "boss-pain",
    "foe-bark-alert",
    "foe-bark-answer",
    "foe-bark-flank",
    "windup",
    "rise",
    "slash",
    "pursuer-charge",
    "teeth-chatter",
    "teeth-bite",
    "phone-blast",
    "boss-tell-sweep",
    "boss-tell-leap",
    "boss-tell-cast",
)


def register(api):
    for key, (clip_id, _desc) in NEW_CLIPS.items():
        api.CLIPS[key] = clip_id
    for key, clip_id in _SUPPORT_CLIPS.items():
        api.CLIPS.setdefault(key, clip_id)

    SR = api.SR
    T = api.T
    along = api.along
    bp = api.bp
    curve = api.curve
    decay = api.decay
    drop = api.drop
    hp = api.hp
    lp = api.lp
    mix = api.mix
    noise = api.noise
    out_fade = api.out_fade
    sat = api.sat
    small = api.small
    sweep = api.sweep
    unit = api.unit

    # -------------------------------------------------------- safe raw slicing

    def _safe_bounds(name, a, b):
        x = api.raw(name)
        ia = max(0, int(round(a * SR)))
        ib = min(len(x), int(round(b * SR)))
        if ib <= ia + 16:
            raise ValueError(f"Empty safe window for {name}: [{a}, {b}]")
        return x, ia, ib

    def safe_span(name, a, b, dur, pitch=1.0, trim=0.06, pre=0.0006, fade_in=0.0008, fade_out=0.025):
        """Extract strictly inside ear-verified [a, b], never reading past b.

        When `trim > 0`, advances inside [a, b] to the first active sample above
        `trim * peak` (minus `pre` seconds) so attacks stay crisp and onsets hit <= 2 ms.
        """
        x, ia, ib = _safe_bounds(name, a, b)
        seg = x[ia:ib]
        if trim > 0:
            pk = float(np.abs(seg).max())
            if pk > 1e-8:
                lead = int(np.argmax(np.abs(seg) > trim * pk))
                start_idx = max(0, lead - int(pre * SR))
                seg = seg[start_idx:]
        max_out = int(dur * SR)
        if len(seg) < 16:
            return np.zeros(max_out)
        avail_out = int((len(seg) - 2) / max(pitch, 1e-6))
        n_out = min(max_out, max(16, avail_out))
        work = seg.copy()
        if pitch > 1.0:
            work = lp(work, min(19000.0 / pitch, SR * 0.44), 2)
        y = np.interp(np.arange(n_out) * pitch, np.arange(len(work)), work)
        fi = min(len(y), max(2, int(fade_in * SR)))
        y[:fi] *= np.linspace(0.0, 1.0, fi)
        y *= out_fade(len(y), min(fade_out, len(y) / SR * 0.35))
        y = unit(y)
        if len(y) < max_out:
            out = np.zeros(max_out)
            out[: len(y)] = y
            return out
        return y

    def safe_raw_slice(name, a, b, dur, pitch=1.0, fade_in=0.001, fade_out=0.03):
        """Exact untrimmed slice strictly inside [a, b], resampled at `pitch`."""
        return safe_span(name, a, b, dur, pitch=pitch, trim=0.0, fade_in=fade_in, fade_out=fade_out)

    def safe_rev(name, a, b, dur, pitch=1.0, trim=0.05):
        """Reversed breath/wail inside safe window for ghostly suction/inhale swells."""
        y = safe_span(name, a, b, dur, pitch=pitch, trim=trim, fade_in=0.002, fade_out=0.01)
        return unit(y[::-1])

    def _safe_hit(name, a, b, dur, pitch=1.0, thresh=0.14):
        """Transient hit strictly inside [a, b]."""
        return safe_span(name, a, b, dur, pitch=pitch, trim=thresh, pre=0.0004, fade_in=0.0004, fade_out=min(0.18, dur * 0.38))

    def _foley_hit(name, at, dur, pitch=1.0):
        """Existing dry foley hit (imp_flesh / imp_shatter) with safe fallback."""
        return api.hit(name, at, dur, pitch)

    def _cursed_ring_source(dur):
        """Decode effects/phone-ring.mp3 (building it deterministically first if absent)."""
        ring_path = os.path.join(api.OUT, "phone-ring.mp3")
        if not os.path.exists(ring_path):
            if "phone-ring" in api.EFFECTS:
                os.makedirs(api.OUT, exist_ok=True)
                api.write("phone-ring")
            if not os.path.exists(ring_path):
                raise FileNotFoundError(f"Missing required dependency {ring_path} for phone-blast")
        y = api.decode(ring_path, 1)
        need = int(dur * SR)
        if len(y) >= need:
            return unit(y[:need])
        out = np.zeros(need)
        out[: len(y)] = y
        return unit(out)

    # ---------------------------------------------------- dark vocal processing

    def grit(x, drive=1.8, asym=0.14):
        """Asymmetric warm throat/tape saturation for visceral inhuman texture."""
        return sat(x + asym * x * np.abs(x), drive)

    def dark_room(rng, x, wet=0.22, taps=((0.023, 0.48, 2500), (0.049, 0.36, 1850), (0.089, 0.26, 1350), (0.143, 0.17, 980), (0.217, 0.11, 700))):
        """Short dark stone-chamber reflection built from damped delayed taps."""
        n = len(x)
        tail = np.zeros(n)
        for d_s, gain, cutoff in taps:
            off = int(d_s * SR)
            if off < n:
                seg = lp(x[: n - off], cutoff, 1)
                tail[off:] += gain * seg
        # Slight diffused air smear so taps merge like wet stone rather than slapback echoes.
        smear = lp(noise(rng, min(0.18, n / SR)), 1200, 1) * np.exp(-T(min(0.18, n / SR)) / 0.055)
        k = len(smear)
        if k > 8 and n > k:
            env = np.abs(x)
            diff = bp(x, 260, 2200, 1)
            for d_s, g in ((0.031, 0.20), (0.067, 0.15), (0.113, 0.10)):
                off = int(d_s * SR)
                if off < n:
                    tail[off:] += g * lp(diff[: n - off], 1400, 1) * (0.65 + 0.35 * np.minimum(1.0, env[: n - off] * 3.0))
        return unit(x + wet * unit(tail))

    def horror_voice(
        name,
        a,
        b,
        dur,
        pitch=1.0,
        sub_ratio=0.63,
        sub_gain=0.46,
        high_ratio=None,
        high_gain=0.0,
        trim=0.06,
        drive=1.7,
        low_cut=75,
        high_cut=8500,
    ):
        """Dual/triple-voice inhuman throat layering from a single ear-verified vocal window."""
        main = safe_span(name, a, b, dur, pitch=pitch, trim=trim)
        y = main.copy()
        if sub_gain > 0:
            sub = safe_span(name, a, b, dur, pitch=pitch * sub_ratio, trim=trim)
            y = y + sub_gain * lp(sub, 980, 2)
        if high_ratio is not None and high_gain > 0:
            hi = safe_span(name, a, b, dur, pitch=pitch * high_ratio, trim=trim)
            y = y + high_gain * bp(hi, 420, 4200, 1)
        y = bp(y, low_cut, high_cut, 1)
        return unit(grit(unit(y), drive, 0.13))

    def gore_collapse(dur, gore_win, pitch=1.0, flesh_at=10.017, shatter_at=None, sub_hi=125, sub_lo=34):
        """Wet collapsing carcass & bone-snap physical anchor."""
        a, b = gore_win
        g_raw = _safe_hit("horror_gore", a, b, dur, pitch=pitch, thresh=0.14)
        g_low = unit(lp(g_raw, 340, 2)) * decay(dur, min(0.28, dur * 0.36), 0.001)
        g_mid = unit(bp(g_raw, 280, 3200, 2)) * decay(dur, min(0.22, dur * 0.30), 0.001)
        f_raw = _foley_hit("imp_flesh", flesh_at, min(dur, 0.36), 0.92 * pitch)
        f_wet = unit(bp(f_raw, 180, 2600, 2)) * decay(min(dur, 0.36), 0.10, 0.0008)
        sub = drop(min(dur, 0.55), sub_hi * pitch, sub_lo * pitch, 0.22) * decay(min(dur, 0.55), 0.16, 0.0015)
        layers = [
            (0.90, g_low),
            (0.76, along(sub, g_low)),
            (0.72, g_mid),
            (0.62, f_wet),
            (0.54, small(g_low, 4.5, 175, 1100) * decay(dur, min(0.20, dur * 0.28))),
        ]
        if shatter_at is not None:
            bone = _foley_hit("imp_shatter", shatter_at, min(dur, 0.30), 0.78 * pitch)
            layers.append((0.62, unit(bp(bone, 520, 5200, 2)) * decay(min(dur, 0.30), 0.068, 0.0004), 0.006))
        return unit(grit(unit(mix(dur, *layers)), 1.9, 0.15))

    def attack_bite(x, dur, hi=2200, boost=0.32, tau=0.045):
        """Reinforce early mid-range presence so screams and barks read clearly through gunfire."""
        return unit(x + boost * hp(x, hi, 1) * decay(dur, tau, 0.0004))

    def presence(x, cutoff=420, gain=1.15, hi_cap=6800):
        """Lift raspy upper-mid throat formants so deep monsters cut through gunfire and small speakers."""
        return unit(x + gain * bp(x, cutoff, hi_cap, 1))

    def _web_raw(name):
        cache = getattr(api, "_web_raw_cache", None)
        if cache is None:
            cache = {}
            api._web_raw_cache = cache
        if name not in cache:
            filename, url, _credit = WEB_CLIPS[name]
            folder = os.path.join(api.RAW, "web_bones")
            path = os.path.join(folder, filename)
            if not os.path.exists(path):
                os.makedirs(folder, exist_ok=True)
                req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
                with urllib.request.urlopen(req, timeout=30) as resp, open(path, "wb") as dst:
                    dst.write(resp.read())
            cache[name] = api.decode(path, 2)
        return cache[name]

    def web_snap(name, a, b, dur, pitch=1.0, trim=0.08):
        """Slice a CC0 Freesound clip strictly inside [a, b], aligned to its attack."""
        x = _web_raw(name)[int(a * SR) : int(b * SR)]
        if len(x) < 32:
            return np.zeros(int(dur * SR))
        pk = abs(x).max()
        if trim > 0 and pk > 1e-6:
            hits = np.where(abs(x) > pk * trim)[0]
            if len(hits):
                x = x[max(0, int(hits[0]) - 12) :]
        if pitch > 1.0:
            x = lp(x, 19000 / pitch, 2)
        n_out = int(dur * SR)
        pos = np.arange(n_out) * pitch
        in_range = pos < (len(x) - 1)
        y = np.zeros(n_out)
        if np.any(in_range):
            m = int(in_range.sum())
            y[:m] = np.interp(pos[:m], np.arange(len(x)), x)
            fade_k = min(m, int(0.014 * SR))
            y[m - fade_k : m] *= np.linspace(1.0, 0.0, fade_k)
        rise = min(14, n_out)
        y[:rise] *= np.linspace(0.0, 1.0, rise)
        return unit(y)

    def web_voice(name, a, b, dur, pitch=1.0, sub_ratio=0.68, sub_gain=0.45, trim=0.08, drive=1.9, low_cut=80, high_cut=7600):
        """Layer a CC0 creature vocal with a pitched-down sub-throat and warm horror saturation."""
        main = web_snap(name, a, b, dur, pitch=pitch, trim=trim)
        sub = web_snap(name, a, b, dur, pitch=pitch * sub_ratio, trim=trim)
        y = mix(dur, (1.0, main), (sub_gain, lp(sub, 1600, 1)))
        return unit(grit(unit(bp(y, low_cut, high_cut, 1)), drive, 0.12))

    # ========================================================== 1. fall-1..4

    @api.effect("fall", -14.5, 4, 160, -2.4)
    def fall(i, rng):
        # Nightmare creature death screams + choking death rattle + wet collapsing carcass.
        dur = (1.50, 1.44, 1.38, 1.32)[i]
        if i == 0:
            scream = horror_voice("horror_screams", 1.84, 8.65, dur, pitch=0.98, sub_ratio=0.61, sub_gain=0.58, high_ratio=1.18, high_gain=0.22, trim=0.08, drive=2.0)
            rattle = horror_voice("mon_shrieks", 56.75, 60.85, dur * 0.65, pitch=0.86, sub_ratio=0.66, sub_gain=0.45, trim=0.08, drive=1.8)
            gore = gore_collapse(dur, (12.20, 16.10), pitch=0.92, flesh_at=10.017, shatter_at=5.241)
            body = mix(dur, (1.05, scream), (0.58, rattle, 0.22), (0.85, gore, 0.01))
        elif i == 1:
            scream = horror_voice("mon_shrieks", 41.25, 44.70, dur, pitch=0.96, sub_ratio=0.60, sub_gain=0.62, trim=0.08, drive=2.0)
            rattle = horror_voice("mon_shrieks", 56.75, 60.85, dur * 0.72, pitch=0.78, sub_ratio=0.68, sub_gain=0.48, trim=0.07, drive=1.9)
            gore = gore_collapse(dur, (20.20, 24.10), pitch=0.88, flesh_at=18.019, shatter_at=38.672)
            body = mix(dur, (1.00, scream), (0.76, rattle, 0.14), (0.88, gore, 0.015))
        elif i == 2:
            scream = horror_voice("mon_screams", 1.80, 5.45, dur, pitch=0.94, sub_ratio=0.62, sub_gain=0.64, high_ratio=1.26, high_gain=0.18, trim=0.08, drive=2.1)
            rattle = horror_voice("mon_guttural", 57.02, 59.95, dur * 0.68, pitch=0.82, sub_ratio=0.68, sub_gain=0.45, trim=0.08, drive=1.9)
            gore = gore_collapse(dur, (30.20, 34.10), pitch=0.94, flesh_at=26.017, shatter_at=38.988)
            body = mix(dur, (1.08, scream), (0.56, rattle, 0.26), (0.86, gore, 0.008))
        else:
            scream = horror_voice("mon_shrieks", 46.40, 49.05, dur, pitch=0.90, sub_ratio=0.60, sub_gain=0.62, trim=0.08, drive=2.0)
            bellow = horror_voice("mon_shrieks", 51.95, 55.45, dur * 0.80, pitch=0.76, sub_ratio=0.66, sub_gain=0.52, trim=0.06, drive=1.9)
            gore = gore_collapse(dur, (39.20, 43.10), pitch=0.85, flesh_at=42.017, shatter_at=4.921)
            body = mix(dur, (1.00, scream), (0.74, bellow, 0.10), (0.90, gore, 0.012))

        env = curve(dur, (0, 1.0), (0.55, 0.88), (0.92, 0.42), (dur, 0.0))
        y = dark_room(rng, unit(body) * env, wet=0.28)
        y = attack_bite(y, dur, hi=1900, boost=0.28, tau=0.09)
        return grit(y, 1.65, 0.10) * out_fade(int(dur * SR), 0.36)

    # ======================================================= 2. foe-pain-1..4

    @api.effect("foe-pain", -16.5, 4, 128, -2.4)
    def foe_pain(i, rng):
        # Grotesque inhuman monster pain grunts/recoils from CC0 creature recordings (zero human yells).
        dur = (0.36, 0.40, 0.36, 0.42)[i]
        if i == 0:
            v = web_voice("shadow_hit_cc0", 0.01, 1.14, dur, pitch=1.18, sub_ratio=0.70, sub_gain=0.48, trim=0.10, drive=2.0, low_cut=95)
            wet = _foley_hit("imp_flesh", 19.013, 0.16, 1.12)
            core = mix(dur, (1.12, v), (0.36, bp(wet, 280, 3200, 2) * decay(0.16, 0.036)))
        elif i == 1:
            v = web_voice("monster_pain_cc0", 0.06, 0.74, dur, pitch=1.06, sub_ratio=0.66, sub_gain=0.46, trim=0.10, drive=1.95, low_cut=90)
            rip = web_snap("flesh_rip_cc0", 0.00, 0.35, 0.22, pitch=1.22, trim=0.10)
            core = mix(dur, (1.10, v), (0.34, bp(rip, 400, 4200, 1) * decay(0.22, 0.055)))
        elif i == 2:
            v = web_voice("beast_grunts_cc0", 1.22, 1.72, dur, pitch=1.04, sub_ratio=0.68, sub_gain=0.48, trim=0.10, drive=2.0, low_cut=90)
            recoil = web_snap("shadow_hit_cc0", 0.01, 0.65, dur * 0.85, pitch=1.32, trim=0.10)
            wet = _foley_hit("imp_flesh", 21.013, 0.18, 1.04)
            core = mix(dur, (1.06, v), (0.52, bp(recoil, 320, 4600, 1)), (0.34, bp(wet, 300, 3000, 2) * decay(0.18, 0.042)))
        else:
            v = web_voice("beast_grunts_cc0", 2.68, 3.38, dur, pitch=1.10, sub_ratio=0.66, sub_gain=0.46, trim=0.10, drive=2.0, low_cut=90)
            snarl = web_snap("zombie_growl_cc0", 0.05, 0.75, dur * 0.85, pitch=1.18, trim=0.10)
            wet = _foley_hit("imp_flesh", 35.013, 0.18, 0.98)
            core = mix(dur, (1.02, v), (0.58, bp(snarl, 340, 4800, 1), 0.01), (0.34, bp(wet, 280, 2800, 2) * decay(0.18, 0.044)))

        y = presence(unit(core), 480, 0.72, 5800)
        y = dark_room(rng, y, wet=0.15, taps=((0.019, 0.42, 2400), (0.041, 0.25, 1600)))
        env = curve(dur, (0, 1.0), (0.16, 0.95), (dur - 0.10, 0.35), (dur, 0.0))
        return grit(y * env, 1.6, 0.08) * out_fade(int(dur * SR), 0.085)

    # ================================================== 3. foe-pain-weak-1..3

    @api.effect("foe-pain-weak", -14.2, 3, 160, -2.4)
    def foe_pain_weak(i, rng):
        # Hybrid critical weak-spot horror pain: CC0 bone-crack + flesh-rip + creature recoil into inhuman shriek tail.
        dur = (0.62, 0.68, 0.60)[i]
        if i == 0:
            recoil = web_voice("shadow_hit_cc0", 0.01, 1.14, dur * 0.85, pitch=1.08, sub_ratio=0.64, sub_gain=0.52, trim=0.10, drive=2.1)
            crack = web_snap("bone_crack_cc0", 4.76, 5.02, 0.26, pitch=0.92, trim=0.10)
            rip = web_snap("gut_rip_cc0", 0.00, 0.55, 0.34, pitch=1.14, trim=0.08)
            shriek = horror_voice("horror_screams", 1.84, 8.65, dur, pitch=1.10, sub_ratio=0.60, sub_gain=0.45, trim=0.10, drive=2.1)
            body = mix(dur, (0.95, recoil), (0.82, hp(crack, 220, 1)), (0.58, hp(rip, 260, 1), 0.008), (0.92, shriek, 0.025))
        elif i == 1:
            snarl = web_voice("zombie_growl_cc0", 0.05, 1.35, dur, pitch=1.12, sub_ratio=0.64, sub_gain=0.48, trim=0.10, drive=2.1)
            crack = web_snap("bone_crack_cc0", 3.93, 4.10, 0.22, pitch=0.90, trim=0.10)
            rip = web_snap("flesh_rip_cc0", 0.00, 0.55, 0.34, pitch=1.06, trim=0.08)
            wail = horror_voice("mon_shrieks", 41.25, 44.70, dur * 0.92, pitch=1.04, sub_ratio=0.64, sub_gain=0.44, trim=0.10, drive=2.0)
            body = mix(dur, (0.98, snarl), (0.80, hp(crack, 220, 1)), (0.60, hp(rip, 280, 1), 0.006), (0.88, wail, 0.02))
        else:
            hiss = web_voice("monster_hiss_cc0", 1.12, 2.35, dur, pitch=1.06, sub_ratio=0.62, sub_gain=0.48, trim=0.10, drive=2.1)
            crack = web_snap("bone_crack_cc0", 1.48, 1.68, 0.22, pitch=0.94, trim=0.10)
            rip = web_snap("gut_rip_cc0", 0.12, 0.72, 0.34, pitch=1.10, trim=0.08)
            shriek = horror_voice("horror_screams", 1.84, 8.65, dur, pitch=1.16, sub_ratio=0.58, sub_gain=0.46, trim=0.10, drive=2.1)
            body = mix(dur, (1.02, hiss), (0.80, hp(crack, 220, 1)), (0.58, hp(rip, 260, 1), 0.008), (0.84, shriek, 0.02))

        y = dark_room(rng, unit(body), wet=0.22)
        y = attack_bite(y, dur, hi=1800, boost=0.32, tau=0.055)
        env = curve(dur, (0, 1.0), (0.35, 0.90), (dur - 0.18, 0.42), (dur, 0.0))
        return grit(y * env, 1.72, 0.10) * out_fade(int(dur * SR), 0.18)

    # ======================================================= 4. boss-pain-1..3

    @api.effect("boss-pain", -12.8, 3, 160, -2.4)
    def boss_pain(i, rng):
        # Colossal cavernous boss stagger/pain bellows.
        dur = (1.08, 1.18, 0.96)[i]
        if i == 0:
            roar = horror_voice("horror_roars", 2.08, 6.25, dur, pitch=0.76, sub_ratio=0.62, sub_gain=0.72, trim=0.10, drive=2.2, low_cut=48, high_cut=6800)
            bellow = horror_voice("mon_shrieks", 51.95, 55.45, dur, pitch=0.72, sub_ratio=0.68, sub_gain=0.58, trim=0.10, drive=2.0, low_cut=55)
            gore = gore_collapse(dur * 0.72, (47.20, 51.10), pitch=0.72, flesh_at=10.017, sub_hi=96, sub_lo=28)
            body = mix(dur, (1.06, roar), (0.86, bellow, 0.01), (0.72, gore))
        elif i == 1:
            roar = horror_voice("horror_pain", 84.60, 91.20, dur, pitch=0.68, sub_ratio=0.64, sub_gain=0.72, high_ratio=1.16, high_gain=0.16, trim=0.10, drive=2.2, low_cut=48, high_cut=6800)
            rattle = horror_voice("mon_shrieks", 56.75, 60.85, dur * 0.92, pitch=0.72, sub_ratio=0.66, sub_gain=0.56, trim=0.10, drive=2.0, low_cut=55)
            gore = gore_collapse(dur * 0.68, (39.20, 43.10), pitch=0.68, flesh_at=26.017, shatter_at=5.241, sub_hi=92, sub_lo=26)
            body = mix(dur, (1.08, roar), (0.78, rattle, 0.015), (0.68, gore))
        else:
            roar = horror_voice("mon_screams", 1.80, 5.45, dur, pitch=0.70, sub_ratio=0.62, sub_gain=0.70, trim=0.10, drive=2.2, low_cut=48, high_cut=6800)
            growl = horror_voice("horror_roars", 2.08, 6.25, dur, pitch=0.80, sub_ratio=0.65, sub_gain=0.60, trim=0.10, drive=2.1, low_cut=48)
            gore = gore_collapse(dur * 0.72, (12.20, 16.10), pitch=0.74, flesh_at=42.017, sub_hi=98, sub_lo=28)
            body = mix(dur, (1.04, roar), (0.88, growl), (0.68, gore))

        y = dark_room(rng, unit(body), wet=0.34, taps=((0.029, 0.52, 2200), (0.061, 0.40, 1550), (0.107, 0.30, 1150), (0.173, 0.21, 820), (0.257, 0.14, 580)))
        env = curve(dur, (0, 1.0), (0.48, 0.92), (dur - 0.26, 0.46), (dur, 0.0))
        sub_floor = small(y, 4.0, 140, 850) * decay(dur, 0.32)
        return grit(mix(dur, (1.0, y * env), (0.26, sub_floor)), 1.75, 0.12) * out_fade(int(dur * SR), 0.28)

    # ================================================= 5. foe-bark-alert-1..3

    @api.effect("foe-bark-alert", -17.5, 3, 128, -2.2)
    def foe_bark_alert(i, rng):
        # Wet undead snarls and deep predatory threat calls from CC0 monster recordings.
        dur = (0.50, 0.54, 0.48)[i]
        if i == 0:
            snarl = web_voice("zombie_growl_cc0", 0.05, 1.15, dur, pitch=0.96, sub_ratio=0.68, sub_gain=0.50, trim=0.10, drive=2.0)
            body = snarl
        elif i == 1:
            growl = web_voice("monster_growls_cc0", 0.01, 1.15, dur, pitch=1.08, sub_ratio=0.68, sub_gain=0.48, trim=0.10, drive=2.0)
            hiss = web_snap("monster_hiss_cc0", 1.12, 1.95, dur * 0.78, pitch=1.06, trim=0.10)
            body = mix(dur, (1.00, growl), (0.58, hp(hiss, 550, 1), 0.04))
        else:
            grunt = web_voice("beast_grunts_cc0", 2.68, 3.38, dur, pitch=0.90, sub_ratio=0.68, sub_gain=0.52, trim=0.10, drive=2.0)
            snarl = web_snap("zombie_growl_cc0", 0.55, 1.45, dur * 0.85, pitch=1.04, trim=0.08)
            body = mix(dur, (0.98, grunt), (0.64, hp(snarl, 320, 1), 0.02))

        y = dark_room(rng, presence(unit(body), 440, 0.95, 6200), wet=0.20, taps=((0.023, 0.42, 2400), (0.053, 0.28, 1600)))
        env = curve(dur, (0, 0.92), (0.04, 1.0), (dur - 0.14, 0.46), (dur, 0.0))
        return grit(y * env, 1.65, 0.09) * out_fade(int(dur * SR), 0.12)

    # ================================================ 6. foe-bark-answer-1..3

    @api.effect("foe-bark-answer", -18.5, 3, 128, -2.2)
    def foe_bark_answer(i, rng):
        # Creepy low guttural pack grunts & echoing undead croaks from CC0 monster recordings.
        dur = (0.42, 0.46, 0.44)[i]
        if i == 0:
            grunt = web_voice("beast_grunts_cc0", 1.22, 1.72, dur, pitch=0.90, sub_ratio=0.68, sub_gain=0.48, trim=0.10, drive=1.95)
            rasp = safe_span("mon_whispers", 7.40, 8.29, dur * 0.80, pitch=0.96, trim=0.10)
            body = mix(dur, (1.04, grunt), (0.45, hp(rasp, 380, 1), 0.02))
        elif i == 1:
            g1 = web_snap("beast_grunts_cc0", 0.22, 0.42, 0.20, pitch=0.92, trim=0.10)
            g2 = web_voice("beast_grunts_cc0", 2.68, 3.38, dur * 0.85, pitch=0.84, sub_ratio=0.70, sub_gain=0.45, trim=0.10, drive=1.95)
            body = mix(dur, (0.78, g1), (1.02, g2, 0.06))
        else:
            pain = web_voice("monster_pain_cc0", 0.06, 0.74, dur, pitch=0.84, sub_ratio=0.68, sub_gain=0.46, trim=0.10, drive=1.95)
            low = web_snap("monster_growls_cc0", 0.15, 0.95, dur * 0.88, pitch=0.92, trim=0.08)
            body = mix(dur, (0.96, pain), (0.64, hp(low, 220, 1), 0.015))

        y = dark_room(rng, presence(unit(body), 420, 1.05, 5800), wet=0.22, taps=((0.027, 0.45, 2100), (0.061, 0.30, 1400)))
        env = curve(dur, (0, 0.90), (0.05, 1.0), (dur - 0.14, 0.45), (dur, 0.0))
        return grit(y * env, 1.65, 0.09) * out_fade(int(dur * SR), 0.12)

    # ================================================= 7. foe-bark-flank-1..3

    @api.effect("foe-bark-flank", -18.5, 3, 128, -2.2)
    def foe_bark_flank(i, rng):
        # Chilling Alien-style predator hisses + stalking teeth clicks from CC0 recordings.
        dur = (0.38, 0.44, 0.42)[i]
        if i == 0:
            hiss = web_snap("monster_hiss_cc0", 1.12, 1.95, dur, pitch=1.10, trim=0.10)
            cl = web_snap("teeth_chatter_a_cc0", 7.48, 8.10, dur * 0.80, pitch=1.14, trim=0.08)
            body = mix(dur, (1.08, hp(hiss, 380, 1)), (0.52, hp(cl, 650, 1), 0.02))
        elif i == 1:
            hiss = web_snap("monster_hiss_cc0", 1.75, 2.75, dur, pitch=0.94, trim=0.08)
            cold = safe_span("mon_whispers", 4.71, 5.45, dur * 0.85, pitch=1.00, trim=0.10)
            body = mix(dur, (1.06, hp(hiss, 360, 1)), (0.48, hp(cold, 420, 1), 0.015))
        else:
            hiss = web_snap("monster_hiss_cc0", 2.40, 3.45, dur, pitch=1.16, trim=0.08)
            cl = web_snap("teeth_chatter_b_cc0", 1.30, 2.05, dur * 0.82, pitch=1.08, trim=0.08)
            body = mix(dur, (1.02, hp(hiss, 420, 1)), (0.58, sat(hp(cl, 600, 1), 2.0), 0.01))

        y = dark_room(rng, unit(grit(unit(body), 1.75, 0.10)), wet=0.18, taps=((0.021, 0.40, 2900), (0.047, 0.24, 1900)))
        env = curve(dur, (0, 0.88), (0.04, 1.0), (dur - 0.12, 0.42), (dur, 0.0))
        return y * env * out_fade(int(dur * SR), 0.10)

    # ========================================================= 8. windup-1..3

    @api.effect("windup", -16.5, 3, 128, -2.2)
    def windup(i, rng):
        # Predatory attack telegraph: creepy inhale rising into CC0 monster hiss & undead snarl.
        dur = (0.60, 0.64, 0.62)[i]
        grow = curve(dur, (0, 0.34), (0.04, 0.48), (0.36, 0.80), (0.52, 1.0), (dur - 0.02, 0.92), (dur, 0.0))
        if i == 0:
            inhale = safe_span("mon_whispers", 2.04, 2.81, dur * 0.65, pitch=1.04, trim=0.10)
            hiss = web_voice("monster_hiss_cc0", 1.12, 2.35, dur * 0.85, pitch=1.02, sub_ratio=0.66, sub_gain=0.45, trim=0.08, drive=2.0)
            snarl = web_snap("zombie_growl_cc0", 0.05, 0.75, dur * 0.55, pitch=1.08, trim=0.10)
            body = mix(dur, (0.72, inhale), (1.08, hiss, 0.05), (0.72, snarl, dur - dur * 0.55))
        elif i == 1:
            snarl = web_voice("zombie_growl_cc0", 0.05, 1.35, dur, pitch=0.98, sub_ratio=0.66, sub_gain=0.52, trim=0.08, drive=2.05)
            rumble = web_snap("monster_growls_cc0", 0.01, 1.05, dur, pitch=0.92, trim=0.08)
            body = mix(dur, (1.10, snarl), (0.76, rumble))
        else:
            inhale = safe_span("mon_whispers", 12.76, 14.05, dur * 0.68, pitch=1.06, trim=0.10)
            hiss = web_voice("monster_hiss_cc0", 1.45, 2.85, dur * 0.88, pitch=1.14, sub_ratio=0.64, sub_gain=0.48, trim=0.08, drive=2.1)
            body = mix(dur, (0.76, hp(inhale, 360, 1)), (1.14, hiss, 0.06))

        air = unit(sweep(noise(rng, dur), curve(dur, (0, 380), (dur * 0.65, 1850), (dur, 3200)), 1.6))
        y = mix(dur, (1.0, presence(unit(body), 440, 0.78) * grow), (0.20, air * grow))
        y = mix(dur, (1.0, y), (0.24, bp(noise(rng, 0.06), 600, 3200, 2) * decay(0.06, 0.025, 0.0005)))
        return dark_room(rng, grit(unit(y), 1.65, 0.09), wet=0.18) * out_fade(int(dur * SR), 0.06)

    # =========================================================== 9. rise-1..3

    @api.effect("rise", -17.0, 3, 160, -2.2)
    def rise(i, rng):
        # Creepy monster emergence: wet wheezing groan + guttural rattle + flesh/bone crack from shadow.
        dur = (1.08, 1.00, 1.12)[i]
        env = curve(dur, (0, 0.50), (0.04, 0.65), (0.38, 0.92), (0.68, 1.0), (dur - 0.16, 0.42), (dur, 0.0))
        if i == 0:
            groan = horror_voice("mon_agony", 52.05, 55.35, dur, pitch=0.78, sub_ratio=0.64, sub_gain=0.48, trim=0.08, drive=1.9)
            wheeze = safe_span("mon_whispers", 12.76, 14.05, dur * 0.90, pitch=0.92, trim=0.08)
            gore = gore_collapse(dur * 0.72, (47.20, 51.10), pitch=0.80, flesh_at=10.017, shatter_at=5.241, sub_hi=98, sub_lo=30)
            body = mix(dur, (0.90, groan), (0.86, hp(wheeze, 380, 1)), (0.76, gore, 0.04))
        elif i == 1:
            growl = horror_voice("mon_guttural", 21.92, 25.12, dur, pitch=0.82, sub_ratio=0.62, sub_gain=0.48, trim=0.08, drive=2.0)
            wheeze = safe_span("mon_whispers", 12.76, 14.05, dur * 0.85, pitch=1.02, trim=0.08)
            gore = gore_collapse(dur * 0.70, (20.20, 24.10), pitch=0.84, flesh_at=18.019, shatter_at=38.672, sub_hi=102, sub_lo=32)
            body = mix(dur, (0.90, growl), (0.88, hp(wheeze, 420, 1), 0.05), (0.76, gore, 0.02))
        else:
            groan = horror_voice("mon_agony", 52.05, 55.35, dur, pitch=0.72, sub_ratio=0.66, sub_gain=0.46, trim=0.08, drive=1.9)
            rattle = horror_voice("mon_guttural", 21.92, 25.12, dur, pitch=0.76, sub_ratio=0.68, sub_gain=0.44, trim=0.08, drive=2.0)
            wheeze = safe_span("mon_whispers", 18.14, 19.20, dur * 0.92, pitch=0.96, trim=0.08)
            gore = gore_collapse(dur * 0.74, (39.20, 43.10), pitch=0.78, flesh_at=26.017, shatter_at=38.988, sub_hi=94, sub_lo=28)
            body = mix(dur, (0.80, groan), (0.68, rattle, 0.08), (0.82, hp(wheeze, 400, 1), 0.02), (0.76, gore, 0.02))

        earth = unit(lp(noise(rng, dur), 185, 2)) * env
        y = presence(unit(mix(dur, (1.0, unit(body) * env), (0.14, earth))), 420, 1.95, 6200)
        y = dark_room(rng, y, wet=0.28)
        return grit(y, 1.65, 0.10) * out_fade(int(dur * SR), 0.24)

    # ========================================================== 10. slash-1..3

    @api.effect("slash", -16.0, 3, 128, -2.4)
    def slash(i, rng):
        # Visceral wet flesh-tearing claw rip + feral predator hiss from CC0 foley (zero vocal yells).
        dur = (0.34, 0.38, 0.34)[i]
        air_a = unit(sweep(noise(rng, dur), curve(dur, (0, 900 + 200 * i), (0.055, 4600 + 360 * i), (dur, 650)), 1.8))
        air_b = unit(sweep(noise(rng, dur * 0.85), curve(dur * 0.85, (0, 1600), (0.048, 5800), (dur * 0.85, 950)), 2.3))
        swipe = unit(mix(dur, (1.0, air_a), (0.68, air_b, 0.015))) * curve(dur, (0, 0.58), (0.028, 1.0), (0.14, 0.42), (dur, 0.0))

        if i == 0:
            rip = web_snap("flesh_rip_cc0", 0.00, 0.55, dur, pitch=1.16, trim=0.08)
            hiss = web_snap("monster_hiss_cc0", 1.12, 1.75, dur * 0.88, pitch=1.12, trim=0.10)
            body = mix(dur, (1.22, hp(rip, 180, 1)), (0.76, swipe), (0.58, hp(hiss, 550, 1), 0.008))
        elif i == 1:
            gut = web_snap("gut_rip_cc0", 0.00, 0.62, dur, pitch=1.18, trim=0.08)
            rip = web_snap("flesh_rip_cc0", 0.10, 0.62, dur * 0.85, pitch=1.05, trim=0.08)
            hiss = web_snap("monster_hiss_cc0", 1.65, 2.30, dur * 0.85, pitch=1.02, trim=0.10)
            body = mix(dur, (1.16, hp(gut, 160, 1)), (0.76, hp(rip, 260, 1), 0.01), (0.74, swipe), (0.52, hp(hiss, 520, 1), 0.012))
        else:
            rip = web_snap("flesh_rip_cc0", 0.04, 0.62, dur, pitch=0.96, trim=0.08)
            gut = web_snap("gut_rip_cc0", 0.18, 0.80, dur * 0.85, pitch=1.08, trim=0.08)
            snap = web_snap("bone_crack_cc0", 3.18, 3.34, 0.16, pitch=1.06, trim=0.10)
            body = mix(dur, (1.14, hp(rip, 180, 1)), (0.82, hp(gut, 180, 1), 0.012), (0.48, hp(snap, 350, 1), 0.018), (0.80, swipe))

        y = attack_bite(unit(body), dur, hi=2100, boost=0.30, tau=0.045)
        return dark_room(rng, grit(y, 1.72, 0.10), wet=0.14, taps=((0.015, 0.34, 2900), (0.036, 0.20, 1900))) * out_fade(int(dur * SR), 0.08)

    # ================================================= 11. pursuer-charge-1..2

    @api.effect("pursuer-charge", -13.0, 2, 160, -2.4)
    def pursuer_charge(i, rng):
        # Colossal demonic charge bellow: chest-rattling horror roar + sub-throat weight.
        dur = (1.12, 1.06)[i]
        if i == 0:
            roar = horror_voice("horror_roars", 2.08, 6.25, dur, pitch=0.72, sub_ratio=0.60, sub_gain=0.76, trim=0.10, drive=2.3, low_cut=42, high_cut=6500)
            growl = horror_voice("mon_guttural", 21.92, 25.12, dur, pitch=0.74, sub_ratio=0.66, sub_gain=0.66, trim=0.10, drive=2.2, low_cut=45)
            bellow = horror_voice("mon_shrieks", 51.95, 55.45, dur, pitch=0.65, sub_ratio=0.70, sub_gain=0.52, trim=0.10, drive=2.1, low_cut=50)
            body = mix(dur, (1.06, roar), (0.82, growl), (0.72, bellow, 0.04))
        else:
            roar = horror_voice("horror_roars", 2.08, 6.25, dur, pitch=0.68, sub_ratio=0.62, sub_gain=0.74, trim=0.10, drive=2.3, low_cut=42, high_cut=6500)
            growl_a = horror_voice("mon_guttural", 30.76, 34.40, dur, pitch=0.76, sub_ratio=0.64, sub_gain=0.65, trim=0.10, drive=2.2, low_cut=45)
            growl_b = horror_voice("mon_guttural", 39.42, 42.80, dur * 0.90, pitch=0.70, sub_ratio=0.66, sub_gain=0.58, trim=0.10, drive=2.2, low_cut=48)
            body = mix(dur, (1.04, roar), (0.82, growl_a), (0.68, growl_b, 0.06))

        env = curve(dur, (0, 0.85), (0.08, 1.0), (0.72, 0.92), (dur - 0.16, 0.44), (dur, 0.0))
        y = unit(body) * env
        # Add chest-rattling low harmonics so it hits hard on small speakers too.
        chest = small(y, 5.0, 145, 920) * env
        y = dark_room(rng, unit(mix(dur, (1.0, y), (0.42, chest))), wet=0.30, taps=((0.025, 0.48, 2100), (0.059, 0.36, 1500), (0.109, 0.26, 1050), (0.181, 0.16, 720)))
        return grit(y, 1.85, 0.14) * out_fade(int(dur * SR), 0.24)

    # ================================================== 12. teeth-chatter-1..2

    @api.effect("teeth-chatter", -18.5, 2, 128, -2.2)
    def teeth_chatter(i, rng):
        # Real eerie rapid chattering teeth / jaw clacking from CC0 recordings (pairs with bone-snap teeth-bite).
        dur = (0.62, 0.66)[i]
        if i == 0:
            ch_a = web_snap("teeth_chatter_a_cc0", 7.48, 8.65, dur, pitch=1.08, trim=0.08)
            ch_b = web_snap("teeth_chatter_b_cc0", 3.60, 4.65, dur * 0.94, pitch=1.12, trim=0.08)
            hiss = web_snap("monster_hiss_cc0", 1.15, 2.05, dur * 0.80, pitch=1.06, trim=0.10)
            body = mix(dur, (1.12, hp(ch_a, 280, 1)), (0.82, hp(ch_b, 320, 1), 0.015), (0.24, bp(hiss, 650, 4800, 1), 0.04))
        else:
            ch_a = web_snap("teeth_chatter_a_cc0", 0.50, 1.75, dur, pitch=1.14, trim=0.08)
            ch_b = web_snap("teeth_chatter_b_cc0", 1.30, 2.25, dur * 0.92, pitch=1.04, trim=0.08)
            snap = web_snap("bone_crack_cc0", 6.90, 6.98, 0.10, pitch=1.12, trim=0.10)
            hiss = web_snap("monster_hiss_cc0", 1.80, 2.75, dur * 0.80, pitch=0.98, trim=0.10)
            body = mix(dur, (1.10, hp(ch_a, 280, 1)), (0.84, hp(ch_b, 300, 1), 0.01), (0.30, hp(snap, 450, 1), 0.18), (0.24, bp(hiss, 600, 4600, 1), 0.03))

        y = unit(grit(unit(body), 1.65, 0.09))
        env = curve(dur, (0, 0.95), (0.04, 1.0), (dur - 0.14, 0.55), (dur, 0.0))
        return dark_room(rng, y * env, wet=0.14, taps=((0.017, 0.34, 3000), (0.037, 0.20, 2000))) * out_fade(int(dur * SR), 0.09)

    # ===================================================== 13. teeth-bite-1..2

    @api.effect("teeth-bite", -15.0, 2, 128, -2.6)
    def teeth_bite(i, rng):
        # Pure visceral bone-snapping jaw chomp built from real CC0 bone-cracking & snap foley
        # (zero vocal screams or cartoon clacks): crisp initial fracture + secondary splinter crunch + tight jaw thump.
        dur = (0.36, 0.38)[i]
        if i == 0:
            # Primary heavy splintering bone fracture + razor dry snap at t=0.
            crack_a = web_snap("bone_crack_cc0", 4.76, 5.02, dur, pitch=0.92, trim=0.10)
            snap_dry = web_snap("bone_snap_cc0", 7.66, 7.78, 0.16, pitch=0.86, trim=0.12)
            # Secondary bone-break follow-through 34 ms later as jaws finish clamping through.
            crack_b = web_snap("bone_crack_cc0", 1.48, 1.68, 0.24, pitch=0.95, trim=0.10)
            wet_meat = lp(api.hit("imp_flesh", 19.013, 0.18, 1.08), 1600, 2) * decay(0.18, 0.036, 0.0005)
            jaw_thump = drop(0.16, 155, 52, 0.06) * decay(0.16, 0.035, 0.0008)
            body = mix(
                dur,
                (1.25, hp(crack_a, 180, 1)),
                (0.95, hp(snap_dry, 350, 1)),
                (0.90, hp(crack_b, 220, 1), 0.034),
                (0.32, unit(wet_meat)),
                (0.34, jaw_thump),
            )
        else:
            # Primary sharp fracture + razor snap, followed by wet double-splinter crunch.
            crack_a = web_snap("bone_crack_cc0", 3.93, 4.10, 0.22, pitch=0.90, trim=0.10)
            snap_dry = web_snap("bone_snap_cc0", 48.09, 48.24, 0.16, pitch=0.84, trim=0.12)
            crack_b = web_snap("bone_crack_cc0", 0.19, 0.50, 0.32, pitch=1.02, trim=0.10)
            crack_c = web_snap("bone_crack_cc0", 2.41, 2.60, 0.22, pitch=0.86, trim=0.10)
            wet_meat = lp(api.hit("imp_flesh", 21.013, 0.18, 1.02), 1500, 2) * decay(0.18, 0.038, 0.0005)
            jaw_thump = drop(0.16, 142, 48, 0.065) * decay(0.16, 0.038, 0.0008)
            body = mix(
                dur,
                (1.18, hp(crack_a, 180, 1)),
                (0.92, hp(snap_dry, 350, 1)),
                (0.85, hp(crack_b, 200, 1), 0.026),
                (0.72, hp(crack_c, 220, 1), 0.072),
                (0.30, unit(wet_meat)),
                (0.32, jaw_thump),
            )

        y = grit(unit(body), 1.55, 0.08)
        return dark_room(rng, y, wet=0.12, taps=((0.015, 0.30, 3200), (0.033, 0.18, 2100))) * out_fade(int(dur * SR), 0.07)

    # ======================================================= 14. phone-blast

    @api.effect("phone-blast", -13.0, 1, 160, -2.4)
    def phone_blast(i, rng):
        # Haunted cursed shockwave: agonized phantom shriek through a cursed telephone receiver,
        # slammed over phone-ring + horror_gore heavy boom.
        dur = 1.22
        shriek_a = horror_voice("horror_screams", 1.84, 8.65, dur, pitch=0.96, sub_ratio=0.60, sub_gain=0.52, high_ratio=1.24, high_gain=0.22, trim=0.10, drive=2.4)
        shriek_b = horror_voice("mon_shrieks", 41.25, 44.70, dur, pitch=0.90, sub_ratio=0.64, sub_gain=0.48, trim=0.10, drive=2.3)
        # Cursed telephone receiver bandpass + hard overdrive.
        receiver = unit(grit(unit(bp(0.75 * shriek_a + 0.65 * shriek_b, 420, 3100, 2)), 2.8, 0.20))
        # Subtle warped warble like an overloaded haunted wire.
        warble = 0.78 + 0.22 * np.sin(2 * np.pi * 17.5 * T(dur))
        ring_src = _cursed_ring_source(dur)
        ring_cursed = unit(grit(unit(bp(ring_src, 340, 3400, 2)), 2.0, 0.14)) * decay(dur, 0.56, 0.001)
        boom = gore_collapse(dur, (39.20, 43.10), pitch=0.72, flesh_at=10.017, shatter_at=5.241, sub_hi=128, sub_lo=30)
        shock = unit(sweep(noise(rng, dur), curve(dur, (0, 3600), (0.18, 1250), (dur, 240)), 1.3)) * decay(dur, 0.34, 0.001)

        body = mix(
            dur,
            (1.00, receiver * warble),
            (0.62, ring_cursed),
            (0.96, boom),
            (0.45, shock),
            (0.32, shriek_a * decay(dur, 0.65)),
        )
        y = dark_room(rng, unit(body), wet=0.30, taps=((0.025, 0.48, 2200), (0.059, 0.38, 1650), (0.113, 0.28, 1200), (0.191, 0.18, 820)))
        env = curve(dur, (0, 1.0), (0.48, 0.84), (dur - 0.28, 0.38), (dur, 0.0))
        return grit(y * env, 1.85, 0.14) * out_fade(int(dur * SR), 0.30)

    # ================================================== 15. boss-tell-sweep-1..2

    @api.effect("boss-tell-sweep", -14.5, 2, 160, -2.2)
    def boss_tell_sweep(i, rng):
        # Dark monstrous sweeping snarl + heavy tearing air surge.
        dur = (0.62, 0.64)[i]
        surge = unit(sweep(noise(rng, dur), curve(dur, (0, 260), (dur * 0.42, 1650 + 220 * i), (dur, 380)), 1.25))
        surge *= curve(dur, (0, 0.42), (0.18, 0.90), (dur * 0.56, 1.0), (dur, 0.0))
        if i == 0:
            snarl = horror_voice("mon_guttural", 39.42, 42.80, dur, pitch=0.80, sub_ratio=0.62, sub_gain=0.66, trim=0.10, drive=2.1, low_cut=55)
            roar = horror_voice("horror_roars", 2.08, 6.25, dur, pitch=0.86, sub_ratio=0.66, sub_gain=0.55, trim=0.10, drive=2.0, low_cut=55)
            body = mix(dur, (0.98, snarl), (0.76, roar), (0.58, surge))
        else:
            snarl = horror_voice("mon_guttural", 57.02, 59.95, dur, pitch=0.76, sub_ratio=0.62, sub_gain=0.68, trim=0.10, drive=2.1, low_cut=55)
            roar = horror_voice("horror_roars", 2.08, 6.25, dur, pitch=0.78, sub_ratio=0.64, sub_gain=0.60, trim=0.10, drive=2.1, low_cut=52)
            body = mix(dur, (0.98, snarl), (0.78, roar), (0.60, surge))

        env = curve(dur, (0, 0.72), (0.10, 1.0), (dur - 0.14, 0.55), (dur, 0.0))
        y = dark_room(rng, presence(unit(body), 380, 1.15, 5800) * env, wet=0.26)
        return grit(y, 1.75, 0.11) * out_fade(int(dur * SR), 0.14)

    # =================================================== 16. boss-tell-leap-1..2

    @api.effect("boss-tell-leap", -14.0, 2, 160, -2.2)
    def boss_tell_leap(i, rng):
        # Deep monstrous crouch-inhale & cavernous threat bellow.
        dur = (0.64, 0.66)[i]
        inhale = safe_span("mon_whispers", 12.76, 14.05, dur * 0.68, pitch=0.92 + 0.08 * i, trim=0.10)
        bellow = horror_voice("horror_roars", 2.08, 6.25, dur, pitch=0.72 - 0.04 * i, sub_ratio=0.62, sub_gain=0.72, trim=0.10, drive=2.1, low_cut=46)
        groan = horror_voice("mon_agony", 52.05, 55.35, dur, pitch=0.74 + 0.04 * i, sub_ratio=0.66, sub_gain=0.58, trim=0.10, drive=2.0, low_cut=50)
        rise_env = curve(dur, (0, 0.62), (0.18, 0.85), (dur * 0.66, 1.0), (dur - 0.06, 0.78), (dur, 0.0))
        body = mix(dur, (0.86, hp(inhale, 360, 1)), (0.98, bellow, 0.04), (0.74, groan, 0.02))
        y = dark_room(rng, presence(unit(body), 380, 1.15, 5800) * rise_env, wet=0.30, taps=((0.027, 0.48, 2100), (0.061, 0.36, 1500), (0.113, 0.25, 1050)))
        return grit(y, 1.75, 0.12) * out_fade(int(dur * SR), 0.14)

    # =================================================== 17. boss-tell-cast-1..2

    @api.effect("boss-tell-cast", -14.5, 2, 160, -2.2)
    def boss_tell_cast(i, rng):
        # Eerie multi-layered ghostly tormented shriek-wail swell in unsettling minor/tritone cluster.
        dur = (0.78, 0.84)[i]
        p = (1.0, 0.93)[i]
        wail_a = safe_span("mon_shrieks", 46.40, 49.05, dur, pitch=0.92 * p, trim=0.08)
        wail_tri = safe_span("mon_shrieks", 46.40, 49.05, dur, pitch=0.92 * p * 1.414, trim=0.08)
        wail_m2 = safe_span("mon_shrieks", 46.40, 49.05, dur, pitch=0.92 * p * 1.059, trim=0.08)
        # Eerie phantom whistle/sigh (horror_screams B is quiet, so boost cleanly after unit()).
        phantom = safe_span("horror_screams", 46.07, 47.40, dur, pitch=0.98 * p, trim=0.06)
        wheeze = safe_span("mon_whispers", 18.14, 19.20, dur, pitch=0.95 * p, trim=0.08)

        swell = curve(dur, (0, 0.42), (0.14, 0.70), (dur * 0.62, 1.0), (dur - 0.16, 0.62), (dur, 0.0))
        if i == 0:
            body = mix(
                dur,
                (0.95, wail_a),
                (0.58, bp(wail_tri, 380, 4600, 1)),
                (0.46, bp(wail_m2, 320, 4200, 1)),
                (0.68, bp(phantom, 300, 5200, 1)),
                (0.55, wheeze),
            )
        else:
            rev_wail = safe_rev("mon_shrieks", 46.40, 49.05, dur * 0.75, pitch=1.02 * p, trim=0.08)
            body = mix(
                dur,
                (0.90, wail_a),
                (0.62, bp(wail_tri, 380, 4600, 1)),
                (0.50, bp(wail_m2, 320, 4200, 1)),
                (0.68, bp(phantom, 300, 5200, 1)),
                (0.58, wheeze),
                (0.42, rev_wail),
            )

        y = dark_room(rng, unit(body) * swell, wet=0.34, taps=((0.029, 0.50, 2600), (0.067, 0.38, 1850), (0.121, 0.28, 1300), (0.197, 0.20, 920)))
        return grit(y, 1.65, 0.09) * out_fade(int(dur * SR), 0.20)


def _load_build_effects():
    here = os.path.dirname(os.path.abspath(__file__))
    path = os.path.join(here, "build-effects.py")
    spec = importlib.util.spec_from_file_location("build_effects", path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def _owns(name):
    return any(name == p or name.startswith(p + "-") for p in OWN_PREFIXES)


if __name__ == "__main__":
    api = _load_build_effects()
    register(api)
    names = [n for n in api.EFFECTS if _owns(n)]
    os.makedirs(api.OUT, exist_ok=True)
    if "--check" not in sys.argv:
        for name in names:
            api.write(name)
    text, bad = api.table(names)
    print(text)
    print(f"count: {len(names)}")
    print("outside the limits:", ", ".join(bad) or "none")
    sys.exit(1 if bad else 0)
