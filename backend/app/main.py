from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import HOST, PORT, CORS_ORIGINS
from .db import init_db
from .routers import health, documents, verification, assistant, tenders, bids


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Lifespan event handler for FastAPI.
    Initializes the SQLite database tables and seeds initial data on startup.
    """
    init_db()
    yield


app = FastAPI(
    title="ProcureAI Backend",
    description="AI-assisted bid compliance verification backend for SIH 2026 PS-100.",
    version="1.0.0",
    lifespan=lifespan,
)

# Compute allowed CORS origins
default_origins = ["http://localhost:5173", "http://127.0.0.1:5173"]
if CORS_ORIGINS:
    parsed_origins = [o.strip() for o in CORS_ORIGINS.split(",") if o.strip()]
    if "*" in parsed_origins:
        cors_allow_origins = ["*"]
        cors_allow_credentials = False
    else:
        cors_allow_origins = list(set(default_origins + parsed_origins))
        cors_allow_credentials = True
else:
    cors_allow_origins = default_origins
    cors_allow_credentials = True

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_allow_origins,
    allow_credentials=cors_allow_credentials,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register API routers
app.include_router(health.router)
app.include_router(tenders.router)
app.include_router(documents.router)
app.include_router(verification.router)
app.include_router(assistant.router)
app.include_router(bids.router)


@app.get("/")
def root():
    return {
        "service": "ProcureAI Backend",
        "status": "running",
        "docs": "/docs",
        "purpose": "SIH 2026 Problem Statement 100",
    }
