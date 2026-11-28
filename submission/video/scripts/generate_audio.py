from __future__ import annotations

import asyncio
import json
import math
import struct
import subprocess
import wave
from pathlib import Path

import edge_tts

VIDEO_DIR = Path(__file__).resolve().parent.parent
AUDIO_DIR = VIDEO_DIR / "public" / "audio"
MANIFEST_PATH = VIDEO_DIR / "src" / "audioManifest.json"

FPS = 30
WIDTH = 1920
HEIGHT = 1080
TRANSITION_FRAMES = 18
VO_START_OFFSET_FRAMES = 14
POST_VO_PAD_FRAMES = 22
VOICE = "en-US-AndrewNeural"
RATE = "+5%"

ACTS = [
    {
        "id": "act0_welcome",
        "title": "Welcome · Builder Intro",
        "text": (
            "Welcome to MediKiosk 2.0: Let the Agent Review You! I am Soham Paul, "
            "AWS Student Builder Group Leader at Heritage Institute of Technology. "
            "Let's walk through the family crisis behind this offline-first PWA, "
            "its live clinical modules, and our honest one-hundred-fifteen-check review on live AWS."
        ),
    },
    {
        "id": "act1_story",
        "title": "HITK Origin · Vishwakarma Puja",
        "text": (
            "Just one day after my September Builder Group onboarding call—on Vishwakarma Puja—"
            "my father fell seriously ill in our village. Referring him town-to-town into Kolkata "
            "exposed painful gaps: hidden hospital costs, conflicting advice, and scattered paper records. "
            "That crisis sparked MediKiosk 2.0."
        ),
    },
    {
        "id": "act2_kiosk",
        "title": "Patient Kiosk · Community Hub",
        "text": (
            "Here it is live on Amazon CloudFront. In the patient kiosk, families tap an anatomical "
            "body diagram across thirteen Indian languages with AyushSathi guidance and instant NEWS2 "
            "chest-pain vetoes. In our Verified Community Hub, they compare Bengal hospitals on Swasthya Sathi "
            "coverage with anti-bot checks, PII scrubbing, and Gemini synthesis with deterministic fallback—"
            "flowing into CardioVision mock-and-XGBoost scoring, our WebGPU heart, and live Postgres triage."
        ),
    },
    {
        "id": "act3_aws_baseline",
        "title": "Baseline Audit · 2.0 / 5",
        "text": (
            "Before claiming readiness, I deployed ten CDK stacks directly to live AWS Sydney—zero emulators—"
            "and mapped five hundred forty-eight files into Graphify. Auditing all one hundred fifteen live Security and "
            "Reliability checks scored two point zero out of five—catching plaintext secrets, FullAccess IAM, "
            "an unbound WAF, open token minting, and a misleading 200 health endpoint."
        ),
    },
    {
        "id": "act4_hardening",
        "title": "V3 AWS Console Hardening",
        "text": (
            "Here is the V3 transformation verified in the AWS Console. TaskRole IAM was stripped "
            "to zero FullAccess policies, backed by rotating KMS keys, thirty-day Secrets Manager "
            "rotation, and Multi-AZ Postgres sixteen with forced SSL and Performance Insights. Next, HMAC "
            "checks, a Cognito Authorizer, and active WAFv2 rules block probes with verified 401 and 403 receipts. "
            "Finally, eleven plus one stacks run across dual NAT Gateways, two-AZ Fargate, SQS OCR queues, "
            "CloudWatch PII masking, CloudTrail, AWS Backup, and four Compliant Config rules."
        ),
    },
    {
        "id": "act5_delta_finops",
        "title": "Independent 115-BP Score & FinOps",
        "text": (
            "An independent one-hundred-fifteen-check re-review verified every fix: Critical risks fell to zero, "
            "implemented practices quadrupled from six to twenty-four, and maturity reached an honest three point "
            "three out of five—retaining nine disclosed Free Tier High gaps rather than inflating scores. "
            "With healthy CloudWatch alarms, one hundred fifty-eight dollars in credits remaining, and one-click "
            "pause scripts, student spend stays safe."
        ),
    },
    {
        "id": "act6_live_close",
        "title": "Live CloudFront Proof & Vision",
        "text": (
            "Backed by live Sydney CloudFront endpoints and seven hundred thirty-two passing tests, "
            "MediKiosk 2.0 delivers auditable healthcare reliability from day one. "
            "Let the agent review you before production does—thank you for watching!"
        ),
    },
]


def run_cmd(cmd: list[str]) -> str:
    res = subprocess.run(cmd, capture_output=True, text=True, check=True)
    return res.stdout.strip()


def probe_duration(path: Path) -> float:
    out = run_cmd(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            str(path),
        ]
    )
    return float(out)


def write_wav(path: Path, samples: list[float], sample_rate: int = 44100) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        frames = bytearray()
        for s in samples:
            clamped = max(-0.98, min(0.98, s))
            frames.extend(struct.pack("<h", int(clamped * 32767)))
        wf.writeframes(bytes(frames))


def generate_sfx_and_music() -> None:
    sr = 44100

    # Gentle warm ambient corporate studio pad (C major9 chord drift, 48s loopable)
    dur_music = 48.0
    n_music = int(sr * dur_music)
    freqs = (130.81, 196.00, 246.94, 293.66, 329.63)  # C3 G3 B3 D4 E4
    music_samples: list[float] = []
    for i in range(n_music):
        t = i / sr
        env = math.sin(math.pi * (t / dur_music)) ** 0.35
        swell = 0.72 + 0.28 * math.sin(2 * math.pi * t / 8.0)
        val = sum(
            math.sin(2 * math.pi * f * t + idx * 0.6) * (0.14 / (1 + idx * 0.35))
            for idx, f in enumerate(freqs)
        )
        music_samples.append(val * env * swell)
    write_wav(AUDIO_DIR / "bg_music.wav", music_samples, sr)

    # Soft transition whoosh (0.45s filtered harmonic sweep)
    dur_w = 0.45
    whoosh = []
    for i in range(int(sr * dur_w)):
        t = i / sr
        env = math.sin(math.pi * (t / dur_w)) ** 2
        f = 180.0 + 420.0 * (t / dur_w)
        whoosh.append(0.18 * env * math.sin(2 * math.pi * f * t))
    write_wav(AUDIO_DIR / "sfx_whoosh.wav", whoosh, sr)

    # Subtle popup chime (0.22s)
    dur_p = 0.22
    popup = []
    for i in range(int(sr * dur_p)):
        t = i / sr
        env = math.exp(-t * 14.0)
        popup.append(0.20 * env * (math.sin(2 * math.pi * 660.0 * t) + 0.45 * math.sin(2 * math.pi * 990.0 * t)))
    write_wav(AUDIO_DIR / "sfx_popup.wav", popup, sr)

    # Subtle alert chime (0.30s)
    dur_a = 0.30
    alert = []
    for i in range(int(sr * dur_a)):
        t = i / sr
        env = math.exp(-t * 9.0)
        alert.append(0.18 * env * (math.sin(2 * math.pi * 440.0 * t) + 0.4 * math.sin(2 * math.pi * 622.25 * t)))
    write_wav(AUDIO_DIR / "sfx_alert.wav", alert, sr)

    # Success chord chime (0.35s)
    dur_s = 0.35
    success = []
    for i in range(int(sr * dur_s)):
        t = i / sr
        env = math.exp(-t * 8.0)
        success.append(
            0.22
            * env
            * (
                math.sin(2 * math.pi * 523.25 * t)
                + 0.6 * math.sin(2 * math.pi * 659.25 * t)
                + 0.4 * math.sin(2 * math.pi * 783.99 * t)
            )
        )
    write_wav(AUDIO_DIR / "sfx_success.wav", success, sr)

    # Crisp soft UI tick (0.09s) for timeline step pops & progress sweeps
    dur_t = 0.09
    tick = []
    for i in range(int(sr * dur_t)):
        t = i / sr
        env = math.exp(-t * 42.0)
        tick.append(
            0.14
            * env
            * (math.sin(2 * math.pi * 1180.0 * t) + 0.35 * math.sin(2 * math.pi * 1760.0 * t))
        )
    write_wav(AUDIO_DIR / "sfx_tick.wav", tick, sr)


async def synth_all_vo() -> list[dict[str, object]]:
    AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    acts_out: list[dict[str, object]] = []
    cursor_frame = 0

    for idx, act in enumerate(ACTS):
        mp3_tmp = AUDIO_DIR / f"{act['id']}.tmp.mp3"
        wav_out = AUDIO_DIR / f"{act['id']}.wav"

        comm = edge_tts.Communicate(act["text"], voice=VOICE, rate=RATE)
        await comm.save(str(mp3_tmp))

        subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-i",
                str(mp3_tmp),
                "-ar",
                "44100",
                "-ac",
                "1",
                "-af",
                "loudnorm=I=-16:TP=-1.5:LRA=11",
                str(wav_out),
            ],
            capture_output=True,
            check=True,
        )
        mp3_tmp.unlink(missing_ok=True)

        vo_sec = probe_duration(wav_out)
        vo_frames = math.ceil(vo_sec * FPS)
        dur_frames = VO_START_OFFSET_FRAMES + vo_frames + POST_VO_PAD_FRAMES
        dur_sec = round(dur_frames / FPS, 3)

        acts_out.append(
            {
                "id": act["id"],
                "title": act["title"],
                "audioFile": f"audio/{act['id']}.wav",
                "voDurationSec": round(vo_sec, 3),
                "durationSec": dur_sec,
                "durationFrames": dur_frames,
                "voStartOffsetFrames": VO_START_OFFSET_FRAMES,
                "text": act["text"],
                "startFrame": cursor_frame,
            }
        )
        cursor_frame += dur_frames - (TRANSITION_FRAMES if idx < len(ACTS) - 1 else 0)

    return acts_out


def main() -> None:
    generate_sfx_and_music()
    acts = asyncio.run(synth_all_vo())
    last_act = acts[-1]
    total_frames = int(last_act["startFrame"]) + int(last_act["durationFrames"])
    total_sec = round(total_frames / FPS, 3)

    manifest = {
        "fps": FPS,
        "width": WIDTH,
        "height": HEIGHT,
        "transitionFrames": TRANSITION_FRAMES,
        "totalFrames": total_frames,
        "totalDurationSec": total_sec,
        "voice": VOICE,
        "musicFile": "audio/bg_music.wav",
        "sfx": {
            "whoosh": "audio/sfx_whoosh.wav",
            "popup": "audio/sfx_popup.wav",
            "alert": "audio/sfx_alert.wav",
            "success": "audio/sfx_success.wav",
            "tick": "audio/sfx_tick.wav",
        },
        "acts": acts,
    }
    MANIFEST_PATH.parent.mkdir(parents=True, exist_ok=True)
    MANIFEST_PATH.write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print(f"Generated {len(acts)} VO acts + music + SFX. Total duration: {total_sec:.2f}s ({total_frames} frames @ {FPS}fps)")
    for a in acts:
        print(f"  {a['id']}: VO={a['voDurationSec']}s, slide={a['durationSec']}s ({a['durationFrames']}f @ start={a['startFrame']})")
    if total_sec > 179.0:
        raise SystemExit(f"ERROR: Video duration {total_sec:.2f}s exceeds 180s hackathon limit!")


if __name__ == "__main__":
    main()
