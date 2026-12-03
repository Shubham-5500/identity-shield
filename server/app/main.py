from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api.routes import router as document_router

app = FastAPI(title="Identity Shield - AI Document Screening API", version="1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(document_router, prefix="/api/v1", tags=["Verification"])

@app.get("/")
def health_check():
    return {"status": "Server is healthy"}
