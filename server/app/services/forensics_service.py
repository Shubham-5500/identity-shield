import os
import cv2
import numpy as np
from PIL import Image, ImageChops, ExifTags


def _detect_clone_blocks(image_path: str) -> tuple[bool, int]:
    """Checks for repeated 16x16 blocks across non-adjacent regions (copy-move indicator)."""
    gray = cv2.imread(image_path, cv2.IMREAD_GRAYSCALE)
    if gray is None:
        return False, 0

    h, w = gray.shape
    if h < 120 or w < 120:
        return False, 0

    # Resize large images slightly for fast evaluation
    scale = min(1.0, 800.0 / max(h, w))
    if scale < 1.0:
        gray = cv2.resize(gray, (int(w * scale), int(h * scale)), interpolation=cv2.INTER_AREA)

    block = 16
    step = 16
    hashes: dict[tuple, list[tuple[int, int]]] = {}
    matches = 0

    for y in range(0, gray.shape[0] - block + 1, step):
        for x in range(0, gray.shape[1] - block + 1, step):
            patch = gray[y : y + block, x : x + block].astype(np.float32)
            # Skip flat/blank backgrounds where variance is tiny
            if float(np.var(patch)) < 25.0:
                continue
            # Coarse 4x4 downsampled signature
            sig = tuple(cv2.resize(patch, (4, 4), interpolation=cv2.INTER_AREA).round(-1).astype(int).flatten())
            prev_coords = hashes.setdefault(sig, [])
            for py, px in prev_coords:
                if abs(y - py) > block * 2 or abs(x - px) > block * 2:
                    matches += 1
                    break
            prev_coords.append((y, x))

    return matches >= 8, matches


def detect_tampering(image_path: str) -> dict:
    try:
        original = Image.open(image_path).convert("RGB")
    except Exception:
        return {
            "passed": False,
            "tamper_score": 100.0,
            "indicators": ["Could not open or analyze image forensics."],
            "reason": "Could not analyze image forensics.",
        }

    indicators: list[str] = []
    tamper_score = 0.0

    # 1. EXIF Software Metadata Check
    exif_data = original.getexif()
    editing_tools = ["photoshop", "canva", "gimp", "illustrator", "picsart", "snapseed", "pixellab"]
    software_flag = None

    if exif_data:
        for tag_id, value in exif_data.items():
            tag_name = ExifTags.TAGS.get(tag_id, tag_id)
            if tag_name == "Software" and any(tool in str(value).lower() for tool in editing_tools):
                software_flag = str(value)
                break

    if software_flag:
        tamper_score = max(tamper_score, 85.0)
        indicators.append(f"Image metadata indicates editing tool: {software_flag}.")

    # 2. Error Level Analysis (ELA)
    temp_ela_path = image_path + "_ela_temp.jpg"
    suspicious_ratio = 0.0
    try:
        original.save(temp_ela_path, "JPEG", quality=90)
        resaved = Image.open(temp_ela_path).convert("RGB")
        ela_image = ImageChops.difference(original, resaved)
        ela_array = np.asarray(ela_image, dtype=np.float32)

        mean_diff = float(np.mean(ela_array))
        max_diff = float(np.max(ela_array))
        suspicious_ratio = max_diff / (mean_diff + 1.0)

        if suspicious_ratio > 45.0:
            tamper_score = max(tamper_score, 70.0)
            indicators.append(
                f"ELA compression anomaly detected (ratio {suspicious_ratio:.2f} > 45.0)."
            )
    finally:
        if os.path.exists(temp_ela_path):
            os.remove(temp_ela_path)

    # 3. Clone / Block-Copy Check
    clone_suspected, clone_matches = _detect_clone_blocks(image_path)
    if clone_suspected:
        tamper_score = max(tamper_score, 65.0)
        indicators.append(
            f"Repeated block pattern detected ({clone_matches} matching regions)."
        )

    passed = len(indicators) == 0
    return {
        "passed": passed,
        "tamper_score": round(tamper_score, 1),
        "ela_ratio": round(suspicious_ratio, 2),
        "clone_matches": clone_matches,
        "indicators": indicators,
        "reason": indicators[0] if indicators else "No obvious digital tampering indicators detected.",
    }