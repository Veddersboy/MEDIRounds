"""
API router for uploading medical documents to the RAG service.
Proxies PDF uploads and PMC JSON data to the external /upload endpoint.
"""

import os
from typing import Any

import httpx
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from pydantic import BaseModel, Field

from app.auth import get_current_user
from app.models import AuthUser

router = APIRouter(
    prefix="/api/v1/upload",
    tags=["Upload"],
)

def _require_chatbot_url() -> str:
    url = os.getenv("CHATBOT_API_URL", "").strip().rstrip("/")
    if not url:
        raise HTTPException(
            status_code=503,
            detail="CHATBOT_API_URL is not configured",
        )
    return url


def _require_upload_key() -> str:
    key = os.getenv("DEVELOPER_UPLOAD_API_KEY", "").strip()
    if not key:
        raise HTTPException(
            status_code=503,
            detail="DEVELOPER_UPLOAD_API_KEY is not configured",
        )
    return key


async def _post_upload_medical(
    user_id: str,
    filename: str,
    content: bytes,
    content_type: str,
) -> Any:
    """Forward a file to the RAG service /upload endpoint."""
    base_url = _require_chatbot_url()
    api_key = _require_upload_key()

    try:
        async with httpx.AsyncClient(timeout=120.0) as client:
            response = await client.post(
                f"{base_url}/upload",
                headers={
                    "X-User-ID": user_id,
                    "X-Developer-Key": api_key,
                },
                data={
                    "domain": "medical",
                },
                files={
                    "files": (filename, content, content_type),
                },
            )

            if response.is_error:
                raise HTTPException(
                    status_code=response.status_code,
                    detail=f"RAG upload error: {response.text}",
                )

            return response.json()

    except httpx.RequestError as exc:
        raise HTTPException(
            status_code=503,
            detail="Unable to reach RAG upload service",
        ) from exc


@router.get("/medical")
async def get_upload_info(
    user: AuthUser = Depends(get_current_user),
) -> Any:
    """Proxy GET /upload to the RAG service."""
    base_url = _require_chatbot_url()
    api_key = _require_upload_key()

    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.get(
                f"{base_url}/upload",
                headers={
                    "X-User-ID": str(user.id),
                    "X-Developer-Key": api_key,
                },
                params={
                    "domain": "medical",
                },
            )

            if response.is_error:
                raise HTTPException(
                    status_code=response.status_code,
                    detail=f"RAG upload service error: {response.text}",
                )

            return response.json()

    except httpx.RequestError as exc:
        raise HTTPException(
            status_code=503,
            detail="Unable to reach RAG upload service",
        ) from exc


@router.post("/medical")
async def upload_medical_pdf(
    file: UploadFile = File(...),
    user: AuthUser = Depends(get_current_user),
) -> Any:
    """
    Upload a PDF to the RAG service's /upload endpoint.
    The file is forwarded as multipart/form-data.
    """
    if not file.filename:
        raise HTTPException(status_code=400, detail="No file provided")

    content = await file.read()

    if len(content) == 0:
        raise HTTPException(status_code=400, detail="Empty file")

    if len(content) > 50 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="File too large (max 50 MB)")

    return await _post_upload_medical(
        user_id=str(user.id),
        filename=file.filename,
        content=content,
        content_type=file.content_type or "application/pdf",
    )


class PmcUploadRequest(BaseModel):
    pmcid: str = Field(..., description="PMC article ID")
    title: str = Field(default="", description="Article title")
    content: str = Field(..., min_length=1, description="Article text content to upload")


@router.post("/medical/pmc")
async def upload_pmc_article(
    body: PmcUploadRequest,
    user: AuthUser = Depends(get_current_user),
) -> Any:
    """
    Upload a PMC article's text content to the RAG service.
    Converts the PMC article text into a file and sends it to /upload.
    """
    return await _post_upload_medical(
        user_id=str(user.id),
        filename=f"{body.pmcid}.txt",
        content=body.content.encode("utf-8"),
        content_type="text/plain",
    )
