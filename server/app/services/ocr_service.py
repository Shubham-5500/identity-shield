import easyocr
from app.utils.validators import validate_document_data

# Initialize EasyOCR once when server boots (gpu=False works reliably on Codespaces CPU)
reader = easyocr.Reader(['en'], gpu=False)

def extract_and_validate_text(image_path: str) -> dict:
    try:
        text_list = reader.readtext(image_path, detail=0)
        full_text = " ".join(text_list)
    except Exception as e:
        return {
            "passed": False,
            "extracted_text": "",
            "validation": None,
            "reason": f"OCR processing error: {str(e)}"
        }

    if not full_text.strip():
        return {
            "passed": False,
            "extracted_text": "",
            "validation": None,
            "reason": "Could not read any text from the image."
        }

    validation_result = validate_document_data(full_text)

    return {
        "passed": validation_result["format_valid"],
        "extracted_text": full_text,
        "validation": validation_result,
        "reason": validation_result["reason"]
    }