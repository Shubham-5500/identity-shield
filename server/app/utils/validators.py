import re

def validate_id_patterns(extracted_text: str) -> dict:
    clean_text = extracted_text.upper()

    # 1. PAN Card Pattern: 5 Letters + 4 Digits + 1 Letter (e.g., ABCDE1234F)
    pan_match = re.search(r'\b[A-Z]{5}[0-9]{4}[A-Z]{1}\b', clean_text)
    if pan_match:
        return {
            "detected_type": "PAN_CARD",
            "id_number": pan_match.group(0),
            "format_valid": True,
            "reason": "Valid PAN card structure detected."
        }

    # 2. Aadhaar Pattern: 12 digits (never starts with 0 or 1)
    aadhaar_match = re.search(r'\b[2-9]{1}[0-9]{3}\s?[0-9]{4}\s?[0-9]{4}\b', clean_text)
    if aadhaar_match:
        return {
            "detected_type": "AADHAAR_CARD",
            "id_number": aadhaar_match.group(0),
            "format_valid": True,
            "reason": "Valid 12-digit Aadhaar structure detected."
        }

    return {
        "detected_type": "UNKNOWN",
        "id_number": None,
        "format_valid": False,
        "reason": "No valid PAN or Aadhaar number format found on document."
    }