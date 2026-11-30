import cv2

def check_image_quality(image_path: str) -> dict:
    image = cv2.imread(image_path)
    if image is None:
        return {"passed": False, "reason": "Invalid or corrupted image file."}

    height, width, _ = image.shape
    if width < 400 or height < 250:
        return {
            "passed": False, 
            "reason": f"Resolution too low ({width}x{height})."
        }

    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    blur_score = cv2.Laplacian(gray, cv2.CV_64F).var()

    if blur_score < 100.0:
        return {
            "passed": False,
            "blur_score": round(blur_score, 2),
            "reason": "Image is too blurry."
        }

    return {
        "passed": True,
        "blur_score": round(blur_score, 2),
        "reason": "Image quality passed."
    }