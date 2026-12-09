from uuid import uuid4
from datetime import datetime, timezone
JOBS = {}
def create_job(kind: str):
    job_id = str(uuid4())
    JOBS[job_id] = {"id": job_id, "kind": kind, "status": "queued", "progress": 0, "step": "Queued", "created_at": datetime.now(timezone.utc).isoformat(), "result": None, "error": None}
    return JOBS[job_id]
def update_job(job_id: str, **values):
    if job_id in JOBS: JOBS[job_id].update(values)
