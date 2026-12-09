import os, subprocess, shutil
from pathlib import Path
def analyze_audio(path: str):
    try:
        import librosa
        import numpy as np
    except ImportError as exc:
        raise RuntimeError("Install backend/requirements-audio.txt to enable audio analysis.") from exc
    y, sr = librosa.load(path, mono=True, duration=180)
    tempo, beat_frames = librosa.beat.beat_track(y=y, sr=sr)
    beats = librosa.frames_to_time(beat_frames, sr=sr).tolist()
    chroma = librosa.feature.chroma_stft(y=y, sr=sr)
    chroma_mean = chroma.mean(axis=1)
    notes = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B']
    key = notes[int(chroma_mean.argmax())]
    rms = librosa.feature.rms(y=y)[0]
    energy = [round(float(v), 4) for v in rms[::max(1, len(rms)//80)]]
    duration = float(librosa.get_duration(y=y, sr=sr))
    return {"duration": duration, "bpm": round(float(tempo), 2), "key_estimate": key, "beat_times": beats[:500], "downbeats": beats[::4][:125], "energy_curve": energy, "sections": [{"label":"structure estimate","time":0.0}]}
def separate_stems(path: str, output_dir: str):
    if not shutil.which("ffmpeg"):
        raise RuntimeError("FFmpeg is required for Demucs stem separation.")
    try:
        import demucs.separate
    except ImportError as exc:
        raise RuntimeError("Install backend/requirements-audio.txt to enable Demucs.") from exc
    os.makedirs(output_dir, exist_ok=True)
    cmd = ["python", "-m", "demucs.separate", "-n", "htdemucs", "--out", output_dir, path]
    proc = subprocess.run(cmd, capture_output=True, text=True, timeout=3600)
    if proc.returncode:
        raise RuntimeError(proc.stderr[-1200:] or "Demucs failed.")
    return str(Path(output_dir))
