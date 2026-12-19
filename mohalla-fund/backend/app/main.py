"""Mohalla Fund — FastAPI Application Entry Point.

Run locally with:
    uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
Interactive Swagger docs:
    http://127.0.0.1:8000/docs
"""

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.config.settings import get_settings
from app.routes import auth, committee, dashboard, issues, projects, vendors_milestones
from app.utils.errors import ApiError

settings = get_settings()

app = FastAPI(
    title=settings.app_name,
    version="0.1.0-demo",
    description=(
        "REST API backend for Mohalla Fund — Model Town (Blocks A–D) fictional demo. "
        "All seeded records and ledger amounts are simulated demo data stored in integer paisa."
    ),
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)


@app.exception_handler(ApiError)
async def api_error_handler(_: Request, exc: ApiError) -> JSONResponse:
    return JSONResponse(status_code=exc.status_code, content=exc.detail)


@app.exception_handler(RequestValidationError)
async def validation_error_handler(_: Request, exc: RequestValidationError) -> JSONResponse:
    return JSONResponse(
        status_code=422,
        content={
            "error": {
                "code": "VALIDATION_ERROR",
                "message": "Request payload failed schema validation.",
                "details": {"errors": exc.errors()},
            }
        },
    )


@app.get("/health", tags=["System"])
def health_check() -> dict:
    return {
        "status": "ok",
        "service": settings.app_name,
        "environment": settings.app_env,
        "demo_data_mode": settings.demo_data_mode,
        "money_unit": "paisa_integer_minor_units",
    }


app.include_router(auth.router)
app.include_router(issues.router)
app.include_router(committee.router)
app.include_router(projects.router)
app.include_router(vendors_milestones.router)
app.include_router(dashboard.router)
