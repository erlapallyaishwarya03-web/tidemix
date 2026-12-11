from fastapi import FastAPI, UploadFile, File, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, HttpUrl
from pathlib import Path
from uuid import uuid4
import shutil, os, time, urllib.request, urllib.error
from .jobs import create_job, update_job, JOBS
from .audio import analyze_audio, separate_stems

BASE = Path(__file__).resolve().parent.parent
DATA = BASE / "data"
DATA.mkdir(exist_ok=True)
app = FastAPI(title="TideMix API", version="0.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "https://tidemix.vercel.app"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)
ALLOWED = {".mp3", ".wav", ".flac", ".m4a", ".aac", ".ogg"}
class URLRequest(BaseModel):
    url: HttpUrl

@app.get("/health")
def health(): return {"ok": True, "service": "TideMix API"}
@app.post("/api/tracks")
async def upload_track(file: UploadFile = File(...)):
    suffix = Path(file.filename or "").suffix.lower()
    if suffix not in ALLOWED: raise HTTPException(400, "Unsupported audio format.")
    track_id = str(uuid4()); dest = DATA / f"{track_id}{suffix}"
    size = 0
    with dest.open("wb") as out:
        while chunk := await file.read(1024 * 1024):
            size += len(chunk)
            if size > 150 * 1024 * 1024:
                dest.unlink(missing_ok=True); raise HTTPException(413, "Audio file exceeds 150 MB limit.")
            out.write(chunk)
    return {"track_id": track_id, "title": file.filename, "size": size, "status": "uploaded"}
@app.post("/api/tracks/from-url")
def import_url(body: URLRequest):
    # Production deployments must add a strict host allowlist and DNS/IP checks to prevent SSRF.
    url = str(body.url)
    if not url.lower().split("?")[0].endswith(tuple(ALLOWED)):
        raise HTTPException(400, "URL must point directly to a supported audio file.")
    track_id = str(uuid4()); dest = DATA / f"{track_id}{Path(url.split('?')[0]).suffix.lower()}"
    try:
        req = urllib.request.Request(url, headers={"User-Agent":"TideMix/0.1"})
        with urllib.request.urlopen(req, timeout=20) as response, dest.open("wb") as out:
            ctype = response.headers.get("Content-Type", "")
            if not ctype.startswith("audio/"): raise HTTPException(400, "Remote resource is not served as audio.")
            shutil.copyfileobj(response, out, length=1024*1024)
    except HTTPException: raise
    except Exception as exc: raise HTTPException(400, f"Could not fetch direct audio URL: {exc}")
    return {"track_id": track_id, "path": str(dest), "status": "uploaded"}
def run_analysis(job_id, path):
    try:
        update_job(job_id, status="running", progress=15, step="Analyzing audio")
        result = analyze_audio(path)
        update_job(job_id, status="completed", progress=100, step="Analysis complete", result=result)
    except Exception as exc: update_job(job_id, status="failed", step="Analysis failed", error=str(exc))
@app.post("/api/tracks/{track_id}/analyze")
def analyze(track_id: str, background: BackgroundTasks):
    matches = list(DATA.glob(track_id + ".*"))
    if not matches: raise HTTPException(404, "Track not found.")
    job = create_job("analysis"); background.add_task(run_analysis, job["id"], str(matches[0]))
    return job
def run_separation(job_id, path, track_id):
    try:
        update_job(job_id, status="running", progress=10, step="Separating stems with Demucs")
        result = separate_stems(path, str(DATA / "stems" / track_id))
        update_job(job_id, status="completed", progress=100, step="Stem separation complete", result={"output_dir":result})
    except Exception as exc: update_job(job_id, status="failed", step="Separation failed", error=str(exc))
@app.post("/api/tracks/{track_id}/separate")
def separate(track_id: str, background: BackgroundTasks):
    matches = list(DATA.glob(track_id + ".*"))
    if not matches: raise HTTPException(404, "Track not found.")
    job = create_job("separation"); background.add_task(run_separation, job["id"], str(matches[0]), track_id)
    return job
@app.get("/api/jobs/{job_id}")
def job_status(job_id: str):
    if job_id not in JOBS: raise HTTPException(404, "Job not found.")
    return JOBS[job_id]
@app.post("/api/mix/render")
def render_mix():
    raise HTTPException(501, "Server-side rendering is not enabled in this starter. Use browser WAV export or add an FFmpeg render worker.")
# Local-dev TTL cleanup; run periodically in production via a scheduled worker.
def cleanup_expired():
    cutoff = time.time() - 24 * 3600
    for path in DATA.rglob("*"):
        if path.is_file() and path.stat().st_mtime < cutoff: path.unlink(missing_ok=True)
