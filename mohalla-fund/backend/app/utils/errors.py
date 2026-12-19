"""Standardized API error envelope shared with the frontend developer."""

from typing import Any, Dict, Optional
from fastapi import HTTPException


class ApiError(HTTPException):
    """Structured exception rendered as { error: { code, message, details } }."""

    def __init__(
        self,
        status_code: int,
        code: str,
        message: str,
        details: Optional[Dict[str, Any]] = None,
    ) -> None:
        self.code = code
        self.message = message
        self.details = details or {}
        super().__init__(
            status_code=status_code,
            detail={
                "error": {
                    "code": code,
                    "message": message,
                    "details": self.details,
                }
            },
        )
