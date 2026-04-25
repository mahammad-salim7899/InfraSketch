import logging
import os
import time
from pathlib import Path

from dotenv import load_dotenv

# Load .env from the backend directory (override=True so .env wins over system env)
load_dotenv(Path(__file__).resolve().parent.parent / ".env", override=True)

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from .ai_generator import AIGenerationUnavailable, generate_with_ai
from .generator import generate_infra_code
from .models import GenerateRequest, GenerateResponse

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s %(name)s — %(message)s",
)
logger = logging.getLogger("infrasketch")


def _cors_origins() -> list[str]:
    """Return allowed CORS origins from env or sensible defaults."""
    env_origins = os.getenv("ALLOWED_ORIGINS", "").strip()
    if env_origins:
        return [origin.strip() for origin in env_origins.split(",") if origin.strip()]
    return [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost",
        "http://localhost:80",
    ]


app = FastAPI(
    title="InfraSketch API",
    description="Backend API for generating infrastructure configuration files.",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=_cors_origins(),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def log_requests(request: Request, call_next):
    start = time.perf_counter()
    response = await call_next(request)
    duration_ms = round((time.perf_counter() - start) * 1000)
    logger.info(
        "%s %s → %s (%dms)",
        request.method,
        request.url.path,
        response.status_code,
        duration_ms,
    )
    return response


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.exception("Unhandled error on %s %s", request.method, request.url.path)
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal server error"},
    )


@app.get("/health")
def health_check() -> dict[str, str]:
    return {"status": "ok", "service": "infrasketch-api"}


@app.post("/generate", response_model=GenerateResponse)
def generate(request: GenerateRequest) -> GenerateResponse:
    logger.info(
        "Generate request: %d nodes, %d edges, format=%s",
        len(request.nodes),
        len(request.edges),
        request.format,
    )

    try:
        ai_result = generate_with_ai(request.nodes, request.edges, request.format)
        logger.info("Generated via AI (%s)", ai_result.generated_by)
        return GenerateResponse(
            code=ai_result.code,
            format=request.format,
            generated_by=ai_result.generated_by,
        )
    except AIGenerationUnavailable as error:
        logger.info("AI unavailable (%s), using local generator", error)
        code = generate_infra_code(request.nodes, request.edges, request.format)
        return GenerateResponse(
            code=code,
            format=request.format,
            fallback_reason=str(error),
        )
