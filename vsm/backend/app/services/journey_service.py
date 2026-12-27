"""Serviço de gerenciamento de jornadas (T063 — FR-015 a FR-017).

Opera exclusivamente com o token Bearer do usuário autenticado e a chave anon
do Supabase (menor privilégio, sem uso de service_role), combinando avaliação
de autorização no backend (T030 Parcela B e T064) com RLS e RPCs transacionais
no PostgreSQL (T024 Parcela B).
"""

from typing import Any, Literal
from uuid import UUID

import httpx
from fastapi import HTTPException, status
from pydantic import BaseModel, ConfigDict, field_validator, model_validator

from app.security.authorization import (
    AuthorizationContext,
    JourneyAction,
    require_journey_authorization,
)
from app.services.pagination import paginate_items

JourneyStatus = Literal["active", "inactive"]


class JourneyCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    client_id: UUID
    name: str
    description: str = ""

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str) -> str:
        trimmed = value.strip()
        if not trimmed or len(trimmed) > 160:
            raise ValueError("Journey name must contain between 1 and 160 non-blank characters")
        return trimmed

    @field_validator("description")
    @classmethod
    def validate_description(cls, value: str) -> str:
        trimmed = value.strip()
        if len(trimmed) > 1000:
            raise ValueError("Journey description must contain at most 1000 characters")
        return trimmed


class JourneyUpdateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str | None = None
    description: str | None = None
    status: JourneyStatus | None = None

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str | None) -> str | None:
        if value is None:
            return None
        trimmed = value.strip()
        if not trimmed or len(trimmed) > 160:
            raise ValueError("Journey name must contain between 1 and 160 non-blank characters")
        return trimmed

    @field_validator("description")
    @classmethod
    def validate_description(cls, value: str | None) -> str | None:
        if value is None:
            return None
        trimmed = value.strip()
        if len(trimmed) > 1000:
            raise ValueError("Journey description must contain at most 1000 characters")
        return trimmed

    @model_validator(mode="after")
    def validate_non_empty_patch(self) -> "JourneyUpdateRequest":
        if self.name is None and self.description is None and self.status is None:
            raise ValueError("At least one field must be provided")
        return self


class JourneyResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")

    id: UUID
    client_id: UUID
    client_name: str
    name: str
    description: str
    status: JourneyStatus
    created_at: str
    updated_at: str


class JourneyListResponse(BaseModel):
    items: list[JourneyResponse]
    page: int | None = None
    page_size: int | None = None
    total: int | None = None
    has_more: bool | None = None


def _post_user_rpc(
    function_name: str,
    payload: dict[str, Any],
    *,
    url: str,
    anon_key: str,
    access_token: str,
) -> Any:
    try:
        response = httpx.post(
            f"{url}/rest/v1/rpc/{function_name}",
            headers={
                "apikey": anon_key,
                "Authorization": f"Bearer {access_token}",
                "Content-Type": "application/json",
            },
            json=payload,
            timeout=5.0,
        )
    except httpx.RequestError:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="database_service_unavailable",
        ) from None

    if not response.is_success:
        error_code = ""
        error_message = ""
        try:
            body = response.json()
            if isinstance(body, dict):
                error_code = str(body.get("code", ""))
                error_message = str(body.get("message", ""))
        except ValueError:
            error_code = ""
            error_message = ""

        if response.status_code == status.HTTP_403_FORBIDDEN or error_code == "42501":
            detail = (
                "client_access_denied"
                if "client" in error_message.lower()
                else "journey_access_denied"
            )
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=detail,
            )
        if response.status_code == status.HTTP_400_BAD_REQUEST or error_code == "22023":
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="invalid_journey_data",
            )
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="database_service_unavailable",
        )

    try:
        return response.json()
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="invalid_database_response",
        ) from None


def _build_consultant_context(
    *,
    url: str,
    anon_key: str,
    access_token: str,
) -> AuthorizationContext:
    session_data = _post_user_rpc(
        "current_consultant_status",
        {},
        url=url,
        anon_key=anon_key,
        access_token=access_token,
    )
    if not isinstance(session_data, dict):
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="invalid_database_response",
        )
    identity = session_data.get("identity")
    identity_id = str(identity.get("id", "")) if isinstance(identity, dict) else ""
    return AuthorizationContext(
        identity_id=identity_id,
        is_active_consultant=bool(session_data.get("is_consultant", False)),
        can_invite_consultants=bool(session_data.get("can_invite_consultants", False)),
    )


def _parse_journey_record(raw: Any) -> JourneyResponse:
    if not isinstance(raw, dict):
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="invalid_database_response",
        )
    try:
        return JourneyResponse.model_validate(raw)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="invalid_database_response",
        ) from None


def list_authorized_journeys(
    client_id: UUID | None = None,
    *,
    url: str,
    anon_key: str,
    access_token: str,
    page: int | None = None,
    page_size: int | None = None,
) -> JourneyListResponse:
    context = _build_consultant_context(
        url=url,
        anon_key=anon_key,
        access_token=access_token,
    )
    require_journey_authorization(context, JourneyAction.LIST)

    payload: dict[str, Any] = {}
    if client_id is not None:
        payload["p_client_id"] = str(client_id)

    rows = _post_user_rpc(
        "list_authorized_journeys",
        payload,
        url=url,
        anon_key=anon_key,
        access_token=access_token,
    )
    if not isinstance(rows, list):
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="invalid_database_response",
        )
    parsed = [_parse_journey_record(row) for row in rows]
    items, meta = paginate_items(parsed, page=page, page_size=page_size)
    return JourneyListResponse(items=items, **meta)


def create_authorized_journey(
    request: JourneyCreateRequest,
    *,
    url: str,
    anon_key: str,
    access_token: str,
) -> JourneyResponse:
    context = _build_consultant_context(
        url=url,
        anon_key=anon_key,
        access_token=access_token,
    )
    require_journey_authorization(context, JourneyAction.LIST)

    created = _post_user_rpc(
        "create_authorized_journey",
        {
            "p_client_id": str(request.client_id),
            "p_name": request.name,
            "p_description": request.description,
        },
        url=url,
        anon_key=anon_key,
        access_token=access_token,
    )
    return _parse_journey_record(created)


def get_authorized_journey(
    journey_id: UUID,
    *,
    url: str,
    anon_key: str,
    access_token: str,
) -> JourneyResponse:
    context = _build_consultant_context(
        url=url,
        anon_key=anon_key,
        access_token=access_token,
    )
    require_journey_authorization(context, JourneyAction.LIST)

    record = _post_user_rpc(
        "get_authorized_journey",
        {"p_journey_id": str(journey_id)},
        url=url,
        anon_key=anon_key,
        access_token=access_token,
    )
    return _parse_journey_record(record)


def update_authorized_journey(
    journey_id: UUID,
    request: JourneyUpdateRequest,
    *,
    url: str,
    anon_key: str,
    access_token: str,
) -> JourneyResponse:
    context = _build_consultant_context(
        url=url,
        anon_key=anon_key,
        access_token=access_token,
    )
    require_journey_authorization(context, JourneyAction.LIST)

    updated = _post_user_rpc(
        "update_authorized_journey",
        {
            "p_journey_id": str(journey_id),
            "p_name": request.name,
            "p_description": request.description,
            "p_status": request.status,
        },
        url=url,
        anon_key=anon_key,
        access_token=access_token,
    )
    return _parse_journey_record(updated)
