import cv2
import numpy as np

_FACE_CASCADE = cv2.CascadeClassifier(
    cv2.data.haarcascades + "haarcascade_frontalface_default.xml"
)


def _extract_primary_face(image_path: str) -> np.ndarray | None:
    gray = cv2.imread(image_path, cv2.IMREAD_GRAYSCALE)
    if gray is None:
        return None

    faces = _FACE_CASCADE.detectMultiScale(
        gray, scaleFactor=1.1, minNeighbors=5, minSize=(48, 48)
    )
    if len(faces) == 0:
        return None

    # Pick the largest detected face region
    x, y, w, h = max(faces, key=lambda box: box[2] * box[3])
    face_roi = gray[y : y + h, x : x + w]
    return cv2.resize(face_roi, (128, 128), interpolation=cv2.INTER_AREA)


def compare_document_and_selfie(doc_image_path: str, selfie_image_path: str) -> dict:
    doc_face = _extract_primary_face(doc_image_path)
    selfie_face = _extract_primary_face(selfie_image_path)

    if doc_face is None or selfie_face is None:
        return {
            "performed": False,
            "matched": False,
            "similarity_score": 0.0,
            "reason": "Could not clearly detect a face in one or both images.",
        }

    # Equalize lighting and compare normalized histograms + correlation
    doc_eq = cv2.equalizeHist(doc_face)
    selfie_eq = cv2.equalizeHist(selfie_face)

    hist_doc = cv2.calcHist([doc_eq], [0], None, [64], [0, 256])
    hist_selfie = cv2.calcHist([selfie_eq], [0], None, [64], [0, 256])
    cv2.normalize(hist_doc, hist_doc)
    cv2.normalize(hist_selfie, hist_selfie)

    hist_corr = float(cv2.compareHist(hist_doc, hist_selfie, cv2.HISTCMP_CORREL))
    similarity = max(0.0, min(100.0, round(((hist_corr + 1.0) / 2.0) * 100.0, 1)))
    matched = similarity >= 72.0

    return {
        "performed": True,
        "matched": matched,
        "similarity_score": similarity,
        "reason": (
            f"Face similarity is {similarity}% (meets threshold)."
            if matched
            else f"Low face similarity ({similarity}%); manual review recommended."
        ),
    }