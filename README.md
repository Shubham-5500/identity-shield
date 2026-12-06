# Identity Shield — AI-Based Fake Identity & Document Screening System

**Identity Shield** is a full-stack document and identity verification system built for screening uploaded identity documents, extracting text via Optical Character Recognition (OCR), analyzing image quality and visual integrity, computing risk/trust scores with clear explanations, and logging screening history in **SQLite**.

Built with a **Next.js** frontend and a **Python FastAPI** backend powered by **EasyOCR**, **OpenCV**, **NumPy**, **Pillow**, **PyMuPDF**, and **SQLite**.

---

## System Overview & Objectives

Manual document screening in onboarding, registration, and verification workflows can be slow, inconsistent, and prone to overlooking visual tampering or low-quality scans. **Identity Shield** automates initial screening and presents structured verification results and historical records through a web interface.

### Key Capabilities

- **Document & PDF Screening:** Accepts uploaded document images and PDFs through `/screening` or `POST /api/v1/verify-document`.
- **Image Quality Assessment:** Evaluates resolution and sharpness/blurriness so low-clarity inputs are flagged rather than silently trusted.
- **OCR Text Extraction & Validation:** Uses **EasyOCR** to extract text from document images or rendered PDF pages and validates extracted data.
- **Visual Integrity & Forensics:** Inspects image characteristics for visual anomalies or potential manipulation clues.
- **Explainable Risk/Trust Scoring:** Combines quality, OCR/validation, and forensic signals into scores, verdicts, and human-readable reasons.
- **Screening Audit History:** Persists screening runs in `screening_history.db` and serves summary metrics and history records via `GET /api/v1/screenings`.

---

## System Architecture

```text
+-----------------------------------------------------------------------+
|                        Client / Browser Layer                         |
|  Next.js Frontend (Port 3000 in Dev / Deployed Web App)               |
|  - Document Upload & Screening UI (/screening)                        |
|  - Risk/Trust Score, Reasons & Extracted Data Display                 |
|  - Screening History Table & Summary View                             |
+-----------------------------------+-----------------------------------+
                                    |
                          HTTP / JSON (REST API)
                      NEXT_PUBLIC_API_URL / Port 8000
                                    v
+-----------------------------------------------------------------------+
|                     FastAPI Backend (Port 8000)                       |
|  +-------------------------+     +-------------------------------+    |
|  | API Routes (/api/v1)    | --> | Screening Orchestration       |    |
|  | - GET /                 |     | - quality_service             |    |
|  | - GET /docs             |     | - ocr_service + validators    |    |
|  | - POST /verify-document |     | - forensics_service           |    |
|  | - GET /screenings       |     | - risk_service                |    |
|  +-------------------------+     +---------------+---------------+    |
|                                                  |                    |
|                                                  v                    |
|                                  +-------------------------------+    |
|                                  | SQLite Database               |    |
|                                  | screening_history.db          |    |
|                                  +-------------------------------+    |
+-----------------------------------------------------------------------+
```

---

## Technology Stack

### Frontend

- **Next.js (App Router)** — Web UI, and client-side API integration.
- **React & Tailwind CSS** — Component structure and responsive styling.

### Backend & Computer Vision / OCR

- **Python & FastAPI** — REST API framework with automatic OpenAPI/Swagger documentation (`/docs`).
- **Uvicorn** — ASGI server running the FastAPI application.
- **EasyOCR (PyTorch)** — Optical Character Recognition for text extraction.
- **OpenCV (`opencv-python-headless`), Pillow & NumPy** — Image loading, preprocessing, quality checks, and array/matrix operations.
- **PyMuPDF (`fitz`)** — PDF handling and rendering pages to images for processing.
- **SQLite** — Embedded relational database stored in `screening_history.db`.

### Environments & Tooling

- **Git & GitHub / Codespaces** — Source control and development workspace (Backend on port `8000`, Frontend on port `3000`).
- **Vercel** — Web frontend hosting.

---

## Project Structure

```text
identity-shield/
├── client/
│   └── web/
│       ├── .env.local                  # Local frontend env (NEXT_PUBLIC_API_URL)
│       ├── package.json
│       └── src/
│           └── app/
│               └── global.css/
│               └── layout.tsx/
│               └── page.tsx/           # Home UI
│               └── screening/
│                   └── page.tsx        # Screening UI & history view
├── server/
│   ├── requirements.txt                # Python dependencies
│   ├── screening_history.db            # SQLite database storing screening runs
│   └── app/
│       ├── __init__.py
│       ├── main.py                     # FastAPI app initialization, CORS & router setup
│       ├── api/
│       │   ├── __init__.py
│       │   └── routes.py               # REST API endpoints (/verify-document, /screenings)
│       ├── services/
│       │   ├── __init__.py
│       │   ├── quality_service.py      # Image clarity & resolution checks
│       │   ├── ocr_service.py          # EasyOCR text extraction wrapper
│       │   ├── forensics_service.py    # Visual anomaly & tampering checks
│       │   └── risk_service.py         # Risk/trust score aggregation & explanations
│       └── utils/
│           ├── __init__.py
│           └── validators.py           # Document field/data validation helpers
└── README.md
```

---

## Local & Codespaces Setup

### Prerequisites

- Python `3.10+` or `3.11+`
- Node.js (`18+` / `20+`) and `npm`

### 1. Start the Backend (Port `8000`)

```bash
cd server
python -m venv .venv
source .venv/bin/activate        # On Windows PowerShell: .venv\Scripts\Activate.ps1
pip install --upgrade pip
pip install -r requirements.txt

uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Verify the backend is up by opening `http://localhost:8000/` and `http://localhost:8000/docs`.

### 2. Start the Frontend (Port `3000`)

In a second terminal:

```bash
cd client/web
npm install
```

Create or update `client/web/.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000
```

Start the Next.js development server:

```bash
npm run dev -- -H 0.0.0.0 -p 3000
```

Open `http://localhost:3000/screening` in your browser.

---

### Future Enhancements

- **Template & Layout Verification:** Add structural layout/template checks for specific document formats.
- **Stricter Tampering & Metadata Forensics:** Expand image tampering detection (compression artifacts, edge/clone analysis, font consistency checks).
- **Database Migration Option:** Support PostgreSQL alongside SQLite for multi-user or production deployments.
- **Role-Based Access & Privacy Controls:** Add authentication, redaction/masking of sensitive fields in logs, and configurable retention policies.
