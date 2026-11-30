import os
import numpy as np
from PIL import Image, ImageChops, ExifTags

def detect_tampering(image_path: str) -> dict:
    try:
        original = Image.open(image_path).convert("RGB")
    except Exception:
        return {
            "passed": False,
            "tamper_score": 100.0,
            "reason": "Could not analyze image forensics."
        }

    # 1. EXIF Metadata Check (detects Photoshop, Canva, GIMP, etc.)
    exif_data = original.getexif()
    editing_tools = ["photoshop", "canva", "gimp", "illustrator", "picsart", "snapseed"]
    software_flag = None

    if exif_data:
        for tag_id, value in exif_data.items():
            tag_name = ExifTags.TAGS.get(tag_id, tag_id)
            if tag_name == "Software" and any(tool in str(value).lower() for tool in editing_tools):
                software_flag = str(value)

    if software_flag:
        return {
            "passed": False,
            "tamper_score": 95.0,
            "reason": f"Metadata reveals image was edited with {software_flag}."
        }

    # 2. Error Level Analysis (ELA)
    temp_ela_path = image_path + "_ela_temp.jpg"
    try:
        original.save(temp_ela_path, "JPEG", quality=90)
        resaved = Image.open(temp_ela_path)

        ela_image = ImageChops.difference(original, resaved)
        ela_array = np.asarray(ela_image, dtype=np.float32)

        mean_diff = float(np.mean(ela_array))
        max_diff = float(np.max(ela_array))
    finally:
        if os.path.exists(temp_ela_path):
            os.remove(temp_ela_path)

    suspicious_ratio = max_diff / (mean_diff + 1.0)

    if suspicious_ratio > 45.0:
        return {
            "passed": False,
            "ela_ratio": round(suspicious_ratio, 2),
            "reason": "High compression anomaly detected (possible pasted photo or edited text)."
        }

    return {
        "passed": True,
        "ela_ratio": round(suspicious_ratio, 2),
        "reason": "No obvious digital tampering detected."
    }