from datetime import datetime, timezone


def evaluate_risk(
    quality_result: dict,
    ocr_result: dict | None = None,
    forensics_result: dict | None = None,
) -> dict:
    risk_score = 0
    reasons: list[str] = []

    if not quality_result.get("passed", False):
        risk_score += 45
        reasons.append(quality_result.get("reason", "Image quality check failed."))

    if ocr_result is not None:
        if not ocr_result.get("passed", False):
            risk_score += 30
            reasons.append(ocr_result.get("reason", "OCR or ID format check failed."))

        validation = ocr_result.get("validation") or {}
        for flag in validation.get("flags", []):
            if flag not in reasons:
                reasons.append(flag)
                risk_score += 10

        expiry = validation.get("expiry") or {}
        if expiry.get("status") == "EXPIRED":
            risk_score += 20

    if forensics_result is not None and not forensics_result.get("passed", False):
        tamper_pts = int(round(float(forensics_result.get("tamper_score", 50)) * 0.5))
        risk_score += max(25, min(50, tamper_pts))
        for ind in forensics_result.get("indicators", [forensics_result.get("reason")]):
            if ind and ind not in reasons:
                reasons.append(ind)

    risk_score = max(0, min(100, int(risk_score)))
    trust_score = 100 - risk_score

    if risk_score <= 20 and quality_result.get("passed", False):
        overall_status = "VERIFIED_GENUINE"
        risk_level = "LOW"
    elif risk_score <= 55:
        overall_status = "FLAGGED_FOR_REVIEW"
        risk_level = "MEDIUM"
    else:
        overall_status = "HIGH_RISK_FAKE"
        risk_level = "HIGH"

    if not reasons:
        reasons.append("All automated quality, format, and forensic checks passed.")

    validation = (ocr_result or {}).get("validation") or {}

    return {
        "overall_status": overall_status,
        "risk_level": risk_level,
        "risk_score": risk_score,
        "trust_score": trust_score,
        "reasons": reasons,
        "report": {
            "generated_at": datetime.now(timezone.utc).isoformat(),
            "document_type": validation.get("detected_type", "UNKNOWN"),
            "extracted_fields": validation.get("extracted_fields", {}),
            "expiry_status": validation.get("expiry", {}),
            "tampering_indicators": (forensics_result or {}).get("indicators", []),
            "disclaimer": "Automated screening assists human reviewers and does not guarantee official authenticity.",
        },
        "checks": {
            "quality": quality_result,
            "ocr": ocr_result,
            "forensics": forensics_result,
        },
    }