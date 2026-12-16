"""Serviço de gerenciamento de clientes (T062 — FR-013, FR-014).

Opera exclusivamente com o token Bearer do usuário autenticado e a chave anon
do Supabase (menor privilégio, sem uso de service_role), combinando avaliação
explícita de autorização no backend (T030 Parcela A) com RLS no PostgreSQL
(T024 Parcela A).
"""

from typing import Any, Literal
from uuid import UUID

import httpx
from fastapi import HTTPException, status
from pydantic import BaseModel, ConfigDict, field_validator, model_validator

from app.security.authorization import (
    AuthorizationContext,
    ClientAction,
    require_client_authorization,
)
from app.services.pagination import paginate_items

ClientStatus = Literal["active", "inactive"]


class ClientCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str) -> str:
        trimmed = value.strip()
        if not trimmed or len(trimmed) > 160:
            raise ValueError("Client name must contain between 1 and 160 non-blank characters")
        return trimmed


class ClientUpdateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str | None = None
    status: ClientStatus | None = None

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str | None) -> str | None:
        if value is None:
            return None
        trimmed = value.strip()
        if not trimmed or len(trimmed) > 160:
            raise ValueError("Client name must contain between 1 and 160 non-blank characters")
        return trimmed

    @model_validator(mode="after")
    def validate_non_empty_patch(self) -> "ClientUpdateRequest":
        if self.name is None and self.status is None:
            raise ValueError("At least one field must be provided")
        return self


class ClientResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")

    id: UUID
    name: str
    status: ClientStatus
    created_at: str
    updated_at: str


class ClientListResponse(BaseModel):
    items: list[ClientResponse]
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
        try:
            body = response.json()
            if isinstance(body, dict):
                error_code = str(body.get("code", ""))
        except ValueError:
            error_code = ""

        if response.status_code == status.HTTP_403_FORBIDDEN or error_code == "42501":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="client_access_denied",
            )
        if response.status_code == status.HTTP_400_BAD_REQUEST or error_code == "22023":
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="invalid_client_data",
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


def _parse_client_record(raw: Any) -> ClientResponse:
    if not isinstance(raw, dict):
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="invalid_database_response",
        )
    try:
        return ClientResponse.model_validate(raw)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="invalid_database_response",
        ) from None


def list_authorized_clients(
    *,
    url: str,
    anon_key: str,
    access_token: str,
    page: int | None = None,
    page_size: int | None = None,
) -> ClientListResponse:
    context = _build_consultant_context(
        url=url,
        anon_key=anon_key,
        access_token=access_token,
    )
    require_client_authorization(context, ClientAction.LIST)

    rows = _post_user_rpc(
        "list_authorized_clients",
        {},
        url=url,
        anon_key=anon_key,
        access_token=access_token,
    )
    if not isinstance(rows, list):
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="invalid_database_response",
        )
    parsed = [_parse_client_record(row) for row in rows]
    items, meta = paginate_items(parsed, page=page, page_size=page_size)
    return ClientListResponse(items=items, **meta)


def create_authorized_client(
    request: ClientCreateRequest,
    *,
    url: str,
    anon_key: str,
    access_token: str,
) -> ClientResponse:
    context = _build_consultant_context(
        url=url,
        anon_key=anon_key,
        access_token=access_token,
    )
    require_client_authorization(context, ClientAction.CREATE)

    created = _post_user_rpc(
        "create_authorized_client",
        {"p_name": request.name},
        url=url,
        anon_key=anon_key,
        access_token=access_token,
    )
    return _parse_client_record(created)


def get_authorized_client(
    client_id: UUID,
    *,
    url: str,
    anon_key: str,
    access_token: str,
) -> ClientResponse:
    context = _build_consultant_context(
        url=url,
        anon_key=anon_key,
        access_token=access_token,
    )
    require_client_authorization(context, ClientAction.LIST)

    record = _post_user_rpc(
        "get_authorized_client",
        {"p_client_id": str(client_id)},
        url=url,
        anon_key=anon_key,
        access_token=access_token,
    )
    return _parse_client_record(record)


def update_authorized_client(
    client_id: UUID,
    request: ClientUpdateRequest,
    *,
    url: str,
    anon_key: str,
    access_token: str,
) -> ClientResponse:
    context = _build_consultant_context(
        url=url,
        anon_key=anon_key,
        access_token=access_token,
    )
    require_client_authorization(context, ClientAction.LIST)

    updated = _post_user_rpc(
        "update_authorized_client",
        {
            "p_client_id": str(client_id),
            "p_name": request.name,
            "p_status": request.status,
        },
        url=url,
        anon_key=anon_key,
        access_token=access_token,
    )
    return _parse_client_record(updated)
