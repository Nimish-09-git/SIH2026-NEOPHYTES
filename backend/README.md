# ProcureAI Backend

Functional local backend for SIH 2026 Problem Statement 100.

## Current capabilities

- `GET /api/health` — health check
- `POST /api/documents/analyze` — PDF/image/text upload, text extraction, optional OCR, document classification and field extraction
- `POST /api/verification/bidder` — deterministic compliance/risk verification over extracted document data, tender requirements and supplied authoritative records
- `POST /api/assistant/chat` — grounded procurement assistant compatible with the existing frontend client
- `GET /docs` — interactive Swagger API documentation

## Run on Windows

```powershell
cd backend
py -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
py run.py
```

Open http://127.0.0.1:8000/docs.

### OCR note

Text-based PDFs work without installing Tesseract. For scanned PDFs/images, install Tesseract OCR and set `TESSERACT_CMD` in `.env` if Windows cannot find it automatically.

The verification engine deliberately does not pretend that a local database is an official government source. Authoritative integrations can be plugged into the `governmentRecords` input through approved APIs/connectors later.
