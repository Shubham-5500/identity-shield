import re
from datetime import datetime, date
from typing import Optional

DATE_PATTERNS = [
    r"\b(\d{2}[/-]\d{2}[/-]\d{4})\b",
    r"\b(\d{4}[/-]\d{2}[/-]\d{2})\b",
    r"\b(\d{2}\s+[A-Za-z]{3,9}\s+\d{4})\b",
]

DATE_FORMATS = [
    "%d/%m/%Y", "%d-%m-%Y", "%m/%d/%Y", "%m-%d-%Y",
    "%Y/%m/%d", "%Y-%m-%d", "%d %b %Y", "%d %B %Y",
]


def _parse_dates(text: str) -> list[date]:
    found: list[date] = []
    for pat in DATE_PATTERNS:
        for match in re.findall(pat, text):
            cleaned = re.sub(r"\s+", " ", match.strip())
            for fmt in DATE_FORMATS:
                try:
                    parsed = datetime.strptime(cleaned, fmt).date()
                    if 1920 <= parsed.year <= 2100 and parsed not in found:
                        found.append(parsed)
                    break
                except ValueError:
                    continue
    return sorted(found)


def check_expiry_status(doc_type: str, full_text: str) -> dict:
    upper = full_text.upper()

    # Documents that generally do not carry an expiry date
    if doc_type in {"AADHAAR_CARD", "PAN_CARD", "MARKSHEET"}:
        return {
            "applicable": False,
            "status": "NOT_APPLICABLE",
            "expiry_date": None,
            "reason": f"Expiry date is not applicable for {doc_type}.",
        }

    dates = _parse_dates(full_text)
    has_expiry_keyword = any(k in upper for k in ["EXP", "EXPIRY", "VALID TILL", "VALID UPTO", "VALID UNTIL"])

    if not dates:
        return {
            "applicable": True,
            "status": "MISSING",
            "expiry_date": None,
            "reason": "No valid date found to verify document validity/expiry.",
        }

    # Pick latest parsed date as candidate expiry if present
    candidate_expiry = dates[-1]
    today = date.today()

    if candidate_expiry < today:
        return {
            "applicable": True,
            "status": "EXPIRED",
            "expiry_date": candidate_expiry.isoformat(),
            "reason": f"Document appears expired ({candidate_expiry.isoformat()}).",
        }

    return {
        "applicable": True,
        "status": "VALID" if has_expiry_keyword else "UNCONFIRMED_DATE",
        "expiry_date": candidate_expiry.isoformat(),
        "reason": (
            f"Valid through {candidate_expiry.isoformat()}."
            if has_expiry_keyword
            else f"Found future date {candidate_expiry.isoformat()}, but no explicit 'Expiry/Valid Till' label."
        ),
    }


def validate_document_data(extracted_text: str) -> dict:
    clean_text = " ".join(extracted_text.split())
    upper_text = clean_text.upper()
    flags: list[str] = []

    doc_type = "UNKNOWN"
    id_number: Optional[str] = None
    format_valid = False

    # 1. PAN Card: 5 letters + 4 digits + 1 letter
    pan_match = re.search(r"\b([A-Z]{5}[0-9]{4}[A-Z])\b", upper_text)
    # 2. Aadhaar Card: 12 digits starting with 2-9
    aadhaar_match = re.search(r"\b([2-9][0-9]{3}\s?[0-9]{4}\s?[0-9]{4})\b", upper_text)
    # 3. Passport (Indian style: 1 letter + 7 digits)
    passport_match = re.search(r"\b([A-Z][0-9]{7})\b", upper_text)
    # 4. Marksheet / Academic record keywords
    has_marksheet_keywords = any(
        k in upper_text for k in ["MARKSHEET", "MARKS", "SEMESTER", "ROLL NO", "CGPA", "GRADE", "BOARD", "UNIVERSITY"]
    )

    if pan_match:
        doc_type = "PAN_CARD"
        id_number = pan_match.group(1)
        format_valid = True
        if "INCOME TAX" not in upper_text and "PERMANENT ACCOUNT" not in upper_text:
            flags.append("Missing standard PAN header keywords.")
    elif aadhaar_match:
        doc_type = "AADHAAR_CARD"
        id_number = re.sub(r"\s+", " ", aadhaar_match.group(1))
        format_valid = True
    elif passport_match and ("PASSPORT" in upper_text or "REPUBLIC OF INDIA" in upper_text):
        doc_type = "PASSPORT"
        id_number = passport_match.group(1)
        format_valid = True
    elif has_marksheet_keywords:
        doc_type = "MARKSHEET"
        format_valid = len(clean_text) >= 25
        if not format_valid:
            flags.append("Very little text extracted from marksheet.")
    else:
        flags.append("Could not match known document type or ID pattern.")

    # Basic name heuristic (avoids echoing raw sensitive IDs; keeps check lightweight)
    name_match = re.search(
        r"(?:NAME|STUDENT NAME|HOLDER)\s*[:\-]?\s*([A-Z][A-Za-z]+(?:\s+[A-Z][A-Za-z]+){1,3})",
        clean_text,
    )
    extracted_name = name_match.group(1).strip() if name_match else None
    if doc_type in {"PAN_CARD", "AADHAAR_CARD", "PASSPORT", "MARKSHEET"} and not extracted_name:
        flags.append("Holder/student name could not be clearly identified.")

    expiry = check_expiry_status(doc_type, clean_text)
    if expiry["status"] == "EXPIRED":
        flags.append(expiry["reason"])
    elif expiry["status"] == "MISSING":
        flags.append(expiry["reason"])

    if format_valid and not flags:
        reason = f"Recognized {doc_type} with valid structure and checks."
    elif format_valid:
        reason = f"Recognized {doc_type}, but found {len(flags)} warning(s)."
    else:
        reason = flags[0] if flags else "Document format validation failed."

    return {
        "detected_type": doc_type,
        "id_detected": bool(id_number),
        "extracted_fields": {
            "name": extracted_name,
            "id_number": id_number,
        },
        "expiry": expiry,
        "flags": flags,
        "format_valid": format_valid,
        "reason": reason,
    }