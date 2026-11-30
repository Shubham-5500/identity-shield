import os
import uuid
import shutil
from fastapi import APIRouter, UploadFile, File
from app.services.quality_service import check_image_quality
from app.services.ocr_service import extract_and_validate_text
from app.services.forensics_service import detect_tampering

router = APIRouter()

UPLOAD_DIR = "temp_uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

@router.post("/verify-document")
async def verify_document(file: UploadFile = File(...)):
    # Use a unique filename so concurrent uploads never overwrite each other
    ext = os.path.splitext(file.filename)[1] or ".jpg"
    unique_filename = f"{uuid.uuid4()}{ext}"
    file_path = os.path.join(UPLOAD_DIR, unique_filename)

    try:
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        # --- STAGE 1: Image Quality Check ---
        quality_result = check_image_quality(file_path)
        if not quality_result["passed"]:
            return {
                "overall_status": "REJECTED",
                "trust_score": 0,
                "checks": {"quality": quality_result}
            }

        # --- STAGE 2: OCR & Format Validation ---
        ocr_result = extract_and_validate_text(file_path)

        # --- STAGE 3: Digital Tampering & Forensics ---
        forensics_result = detect_tampering(file_path)

        # --- Calculate Final Trust Score (0 to 100) ---
        trust_score = 30
        if ocr_result["passed"]:
            trust_score += 35
        if forensics_result["passed"]:
            trust_score += 35

        if trust_score == 100:
            overall_status = "VERIFIED_GENUINE"
        elif trust_score >= 65:
            overall_status = "FLAGGED_FOR_REVIEW"
        else:
            overall_status = "HIGH_RISK_FAKE"

        return {
            "overall_status": overall_status,
            "trust_score": trust_score,
            "checks": {
                "quality": quality_result,
                "ocr": ocr_result,
                "forensics": forensics_result
            }
        }
    finally:
        # Automatically delete the uploaded image after scanning for privacy & disk safety
        if os.path.exists(file_path):
            os.remove(file_path)