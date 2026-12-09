# TideMix — AI DJ & Mashup Studio

TideMix is a responsive ocean-themed DJ studio prototype. It includes:
- React + TypeScript + Vite frontend with three pages (Import, Mix Editor, Final Mix)
- Drag/drop audio uploads, direct audio URL import, sample demo tracks
- Web Audio playback and live per-stem gain/mute/solo controls
- Waveform-style previews, beat-grid alignment, matching recommendations and transition controls
- FastAPI backend for uploads, job progress, audio analysis, optional Demucs stem separation, and WAV rendering
- Temporary file cleanup

> **Rights notice:** Only upload or process audio that you own or are authorized to use. TideMix does not scrape streaming services. Use direct audio-file URLs only where the host permits downloading and processing.

## Quick start

### 1) Frontend (demo mode works without backend)
```bash
cd frontend
npm install
npm run dev
```
Open http://localhost:5173. Click **Load demo set** to try the interface without uploading audio.

### 2) Backend
Python 3.10–3.12 recommended. FFmpeg must be installed and available on PATH.
```bash
cd backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS/Linux:
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
Set `VITE_API_URL=http://localhost:8000` in `frontend/.env` if needed.

The backend starts in lightweight mode. Install the optional audio stack for real analysis and stem separation:
```bash
pip install -r requirements-audio.txt
```
Demucs is compute-intensive and may require a compatible PyTorch build. If Demucs is unavailable, the API reports that stem separation is not configured rather than pretending stems were generated.

## Project structure
```text
tidemix/
├── frontend/
│   ├── src/
│   │   ├── components/       # ocean background, track cards, stem strips
│   │   ├── pages/            # Import, Mix Editor, Final Mix
│   │   ├── lib/               # API and audio engine
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   └── styles.css
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   └── vite.config.ts
└── backend/
    ├── app/
    │   ├── main.py
    │   ├── audio.py
    │   └── jobs.py
    ├── requirements.txt
    └── requirements-audio.txt
```

## What works now
- The UI and demo tracks work immediately in the browser.
- Local files can be loaded and played; direct audio URLs are validated as direct audio resources.
- Stem controls are live Web Audio gain nodes. Demo stems are illustrative layers; real isolated stem files require the optional Demucs backend.
- The editor provides a beat-grid timeline, suggested overlap regions, transition styles, and per-stem recommendations.
- The final mix page previews the current track set and lets you export a browser-rendered WAV mix.

## Backend API
- `GET /health`
- `POST /api/tracks` — multipart audio upload
- `POST /api/tracks/from-url` — direct audio URL import
- `POST /api/tracks/{track_id}/analyze` — BPM/key/beat/energy analysis (requires audio extras)
- `POST /api/tracks/{track_id}/separate` — Demucs separation (requires audio extras)
- `GET /api/jobs/{job_id}` — progress
- `POST /api/mix/render` — render selected source files to WAV

## Important production notes
This is a runnable starter, not a hosted production service. Before public deployment:
1. Add authentication, per-user quotas, rate limiting, malware scanning, and signed download URLs.
2. Store files in private object storage and enforce TTL deletion.
3. Move CPU/GPU processing into Celery + Redis workers; the included job registry is intentionally lightweight for local development.
4. Add server-side loudness normalization/limiting, robust beat/downbeat detection, chroma-based harmonic matching, and tested time-stretch/pitch-shift workflows.
5. Review URL allowlists/SSRF protections and copyright rules before enabling remote URL ingestion publicly.
6. Add integration tests and browser/device testing.

## Privacy
Local backend uploads are stored under `backend/data` and are automatically eligible for deletion after 24 hours. Do not use this local development server as a public upload service.
