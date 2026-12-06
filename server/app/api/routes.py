import os
import uuid
import shutil
from fastapi import APIRouter, UploadFile, File, HTTPException
from app.services.quality_service import check_image_quality
from app.services.ocr_service import extract_and_validate_text
from app.services.forensics_service import detect_tampering
from app.services.risk_service import evaluate_risk
from app.services.storage_service import record_screening, get_history_summary
from app.services.pdf_service import render_pdf_to_images

router = APIRouter()

UPLOAD_DIR = "temp_uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".pdf"}
MAX_FILE_BYTES = 10 * 1024 * 1024  # 10 MB


@router.post("/verify-document")
async def verify_document(file: UploadFile = File(...)):
    ext = os.path.splitext(file.filename or "")[1].lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail="Unsupported file type. Please upload a JPG, PNG, WEBP, or PDF file.",
        )

    job_id = str(uuid.uuid4())
    raw_path = os.path.join(UPLOAD_DIR, f"{job_id}{ext}")
    rendered_paths: list[str] = []

    try:
        total_bytes = 0
        with open(raw_path, "wb") as buffer:
            while True:
                chunk = await file.read(1024 * 1024)
                if not chunk:
                    break
                total_bytes += len(chunk)
                if total_bytes > MAX_FILE_BYTES:
                    raise HTTPException(
                        status_code=413,
                        detail="File size exceeds the 10 MB limit.",
                    )
                buffer.write(chunk)

        if ext == ".pdf":
            rendered_paths = render_pdf_to_images(raw_path, UPLOAD_DIR, max_pages=3)
            if not rendered_paths:
                raise HTTPException(status_code=400, detail="Could not render PDF pages.")
            doc_image_path = rendered_paths[0]
        else:
            doc_image_path = raw_path

        # Stage 1: Image Quality
        quality_result = check_image_quality(doc_image_path)
        if not quality_result["passed"]:
            result = evaluate_risk(quality_result, ocr_result=None, forensics_result=None)
            record_screening(result)
            return result

        # Stage 2: OCR & Validation
        ocr_result = extract_and_validate_text(doc_image_path)

        # Stage 3: Tampering & Forensics
        forensics_result = detect_tampering(doc_image_path)

        # Stage 4: Risk Score, Explainability & Report
        result = evaluate_risk(
            quality_result=quality_result,
            ocr_result=ocr_result,
            forensics_result=forensics_result,
        )
        record_screening(result)
        return result
    finally:
        await file.close()
        for p in [raw_path, *rendered_paths]:
            if p and os.path.exists(p):
                os.remove(p)


@router.get("/screenings")
def list_screenings(limit: int = 20):
    return get_history_summary(limit=min(max(limit, 1), 100))