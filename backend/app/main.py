from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.engines.classic_engine import ClassicEngineError
from app.engines.detective_engine import InvalidSessionStateError, SessionNotFoundError
from app.routes import (
    auth_router,
    casebook_router,
    categories_router,
    classic_router,
    daily_router,
    detective_router,
    hints_router,
    leaderboard_router,
    stats_router,
)
from app.services.auth_service import (
    InvalidCredentialsError,
    InvalidTokenError,
    UsernameAlreadyExistsError,
)
from app.services.catalog_service import CategoryNotFoundError

app = FastAPI(
    title="Ugadaika API",
    description="Backend API for the Ugadaika interactive detective web game.",
    version="0.2.0",
)

ALLOWED_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(CategoryNotFoundError)
@app.exception_handler(SessionNotFoundError)
def not_found_exception_handler(_request: Request, exc: Exception) -> JSONResponse:
    return JSONResponse(status_code=404, content={"detail": str(exc).strip("'")})


@app.exception_handler(ClassicEngineError)
@app.exception_handler(InvalidSessionStateError)
def bad_request_exception_handler(_request: Request, exc: Exception) -> JSONResponse:
    return JSONResponse(status_code=400, content={"detail": str(exc)})


@app.exception_handler(UsernameAlreadyExistsError)
def conflict_exception_handler(_request: Request, exc: Exception) -> JSONResponse:
    return JSONResponse(status_code=409, content={"detail": str(exc)})


@app.exception_handler(InvalidCredentialsError)
@app.exception_handler(InvalidTokenError)
def unauthorized_exception_handler(_request: Request, exc: Exception) -> JSONResponse:
    return JSONResponse(
        status_code=401,
        content={"detail": str(exc)},
        headers={"WWW-Authenticate": "Bearer"},
    )


app.include_router(auth_router)
app.include_router(casebook_router)
app.include_router(categories_router)
app.include_router(classic_router)
app.include_router(daily_router)
app.include_router(detective_router)
app.include_router(hints_router)
app.include_router(leaderboard_router)
app.include_router(stats_router)


@app.get("/api/health", tags=["system"])
def health_check() -> dict[str, str]:
    """Return service health status."""
    return {"status": "ok", "project": "Ugadaika API"}
