from pathlib import Path
import fitz


def render_pdf_to_images(pdf_path: str, output_dir: str, max_pages: int = 3, dpi: int = 180) -> list[str]:
    """Renders up to `max_pages` of a PDF into PNG files and returns their paths."""
    out_dir = Path(output_dir)
    out_dir.mkdir(parents=True, exist_ok=True)

    doc = fitz.open(pdf_path)
    image_paths: list[str] = []
    zoom = dpi / 72.0
    matrix = fitz.Matrix(zoom, zoom)

    try:
        page_count = min(len(doc), max_pages)
        for idx in range(page_count):
            page = doc.load_page(idx)
            pix = page.get_pixmap(matrix=matrix, alpha=False)
            out_file = out_dir / f"{Path(pdf_path).stem}_page_{idx + 1}.png"
            pix.save(str(out_file))
            image_paths.append(str(out_file))
    finally:
        doc.close()

    return image_paths