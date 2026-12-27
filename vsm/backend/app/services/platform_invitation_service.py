"""Serviço de convites individuais de plataforma para novos consultores (T057 — Entrega 4.1).

Opera exclusivamente com o token Bearer do usuário autenticado e a chave anon
do Supabase (sem uso de service_role; preview público utiliza apenas anon e
retorna e-mail mascarado). Tokens brutos nunca são persistidos no banco nem
registrados em logs: apenas o hash SHA-256 é enviado ao PostgreSQL.
"""

import hashlib
import re
import secrets
from typing import Any, Literal
from uuid import UUID

import httpx
from fastapi import HTTPException, status
from pydantic import BaseModel, ConfigDict, field_validator

from app.security.authorization import (
    AuthorizationContext,
    PlatformInvitationAction,
    require_platform_invitation_authorization,
)
from app.services.pagination import paginate_items

PlatformInvitationStatus = Literal["pending", "accepted", "expired", "revoked"]
PlatformInvitationPreviewStatus = Literal[
    "pending", "accepted", "expired", "revoked", "invalid"
]

_EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")

_ALLOWED_FORBIDDEN_DETAILS = frozenset(
    {
        "consultant_profile_required",
        "inclusion_permission_required",
        "invitation_issuer_required",
        "invitation_recipient_mismatch",
        "invitation_invalid",
        "identity_unavailable",
        "authentication_required",
        "consultant_registration_unavailable",
    }
)

_ALLOWED_CONFLICT_DETAILS = frozenset(
    {
        "already_active_consultant",
        "deactivated_consultant_requires_reactivation",
        "duplicate_pending_invitation",
        "invitation_already_accepted",
        "invitation_already_revoked",
        "invitation_revoked",
        "invitation_expired",
    }
)

_FORBIDDEN_MESSAGE_ALIASES = {
    "identity is not available": "identity_unavailable",
    "authentication required": "authentication_required",
}


class PlatformInvitationCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    invited_email: str
    expires_in_hours: int = 72

    @field_validator("invited_email")
    @classmethod
    def validate_email(cls, value: str) -> str:
        normalized = value.strip().lower()
        if (
            len(normalized) < 3
            or len(normalized) > 254
            or not _EMAIL_PATTERN.match(normalized)
        ):
            raise ValueError("Invalid invited email address")
        return normalized

    @field_validator("expires_in_hours", mode="before")
    @classmethod
    def validate_expiry(cls, value: Any) -> int:
        if isinstance(value, bool) or not isinstance(value, int):
            raise ValueError("Invitation validity must be an integer between 1 and 720 hours")
        if value < 1 or value > 720:
            raise ValueError("Invitation validity must be between 1 and 720 hours")
        return value


class PlatformInvitationTokenRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    token: str

    @field_validator("token")
    @classmethod
    def validate_token(cls, value: str) -> str:
        trimmed = value.strip()
        if len(trimmed) < 16 or len(trimmed) > 256:
            raise ValueError("Invalid invitation token length")
        return trimmed


class PlatformInvitationResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")

    id: UUID
    invited_email: str
    status: PlatformInvitationStatus
    expires_at: str
    created_at: str
    accepted_at: str | None = None
    revoked_at: str | None = None


class PlatformInvitationCreatedResponse(PlatformInvitationResponse):
    invitation_token: str


class PlatformInvitationListResponse(BaseModel):
    items: list[PlatformInvitationResponse]
    page: int | None = None
    page_size: int | None = None
    total: int | None = None
    has_more: bool | None = None


class PlatformInvitationPreviewResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")

    valid: bool
    status: PlatformInvitationPreviewStatus
    invited_email_hint: str | None = None
    expires_at: str | None = None


class PlatformInvitationAcceptResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")

    status: Literal["accepted"]
    invitation_id: UUID
    is_consultant: bool
    can_invite_consultants: bool


def _hash_invitation_token(raw_token: str) -> str:
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()


def _extract_safe_detail(
    raw_message: str, allowed: frozenset[str], fallback: str
) -> str:
    lowered = raw_message.strip().lower()
    if lowered in _FORBIDDEN_MESSAGE_ALIASES and _FORBIDDEN_MESSAGE_ALIASES[lowered] in allowed:
        return _FORBIDDEN_MESSAGE_ALIASES[lowered]
    for phrase, mapped in _FORBIDDEN_MESSAGE_ALIASES.items():
        if phrase in lowered and mapped in allowed:
            return mapped
    if lowered in allowed:
        return lowered
    for token in allowed:
        if token in lowered:
            return token
    return fallback


def _post_rpc(
    function_name: str,
    payload: dict[str, Any],
    *,
    url: str,
    anon_key: str,
    bearer_token: str,
    forbidden_fallback: str = "inclusion_permission_required",
) -> Any:
    try:
        response = httpx.post(
            f"{url}/rest/v1/rpc/{function_name}",
            headers={
                "apikey": anon_key,
                "Authorization": f"Bearer {bearer_token}",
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

        if response.status_code == status.HTTP_401_UNAUTHORIZED:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="invalid_session",
                headers={"WWW-Authenticate": "Bearer"},
            )
        if response.status_code == status.HTTP_403_FORBIDDEN or error_code == "42501":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=_extract_safe_detail(
                    error_message,
                    _ALLOWED_FORBIDDEN_DETAILS,
                    forbidden_fallback,
                ),
            )
        if response.status_code == status.HTTP_409_CONFLICT or error_code == "23505":
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=_extract_safe_detail(
                    error_message,
                    _ALLOWED_CONFLICT_DETAILS,
                    "invitation_state_conflict",
                ),
            )
        if response.status_code == status.HTTP_400_BAD_REQUEST or error_code == "22023":
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="invalid_invitation_data",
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
    session_data = _post_rpc(
        "current_consultant_status",
        {},
        url=url,
        anon_key=anon_key,
        bearer_token=access_token,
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


def _parse_invitation(raw: Any) -> PlatformInvitationResponse:
    if not isinstance(raw, dict):
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="invalid_database_response",
        )
    try:
        return PlatformInvitationResponse.model_validate(raw)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="invalid_database_response",
        ) from None


def list_issued_platform_invitations(
    *,
    url: str,
    anon_key: str,
    access_token: str,
    page: int | None = None,
    page_size: int | None = None,
) -> PlatformInvitationListResponse:
    context = _build_consultant_context(
        url=url, anon_key=anon_key, access_token=access_token
    )
    require_platform_invitation_authorization(context, PlatformInvitationAction.LIST)

    rows = _post_rpc(
        "list_platform_invitations",
        {},
        url=url,
        anon_key=anon_key,
        bearer_token=access_token,
    )
    if not isinstance(rows, list):
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="invalid_database_response",
        )
    parsed = [_parse_invitation(row) for row in rows]
    items, meta = paginate_items(parsed, page=page, page_size=page_size)
    return PlatformInvitationListResponse(items=items, **meta)


def create_individual_platform_invitation(
    request: PlatformInvitationCreateRequest,
    *,
    url: str,
    anon_key: str,
    access_token: str,
) -> PlatformInvitationCreatedResponse:
    context = _build_consultant_context(
        url=url, anon_key=anon_key, access_token=access_token
    )
    require_platform_invitation_authorization(context, PlatformInvitationAction.ISSUE)

    raw_token = secrets.token_urlsafe(32)
    token_hash = _hash_invitation_token(raw_token)

    row = _post_rpc(
        "create_platform_invitation",
        {
            "p_invited_email": request.invited_email,
            "p_token_hash": token_hash,
            "p_expires_in_hours": request.expires_in_hours,
        },
        url=url,
        anon_key=anon_key,
        bearer_token=access_token,
    )
    base = _parse_invitation(row)
    return PlatformInvitationCreatedResponse(
        **base.model_dump(),
        invitation_token=raw_token,
    )


def revoke_issued_platform_invitation(
    invitation_id: UUID,
    *,
    url: str,
    anon_key: str,
    access_token: str,
) -> PlatformInvitationResponse:
    context = _build_consultant_context(
        url=url, anon_key=anon_key, access_token=access_token
    )
    require_platform_invitation_authorization(context, PlatformInvitationAction.REVOKE)

    row = _post_rpc(
        "revoke_platform_invitation",
        {"p_invitation_id": str(invitation_id)},
        url=url,
        anon_key=anon_key,
        bearer_token=access_token,
    )
    return _parse_invitation(row)


def preview_individual_platform_invitation(
    request: PlatformInvitationTokenRequest,
    *,
    url: str,
    anon_key: str,
) -> PlatformInvitationPreviewResponse:
    token_hash = _hash_invitation_token(request.token)
    raw = _post_rpc(
        "preview_platform_invitation",
        {"p_token_hash": token_hash},
        url=url,
        anon_key=anon_key,
        bearer_token=anon_key,
    )
    if not isinstance(raw, dict):
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="invalid_database_response",
        )
    try:
        return PlatformInvitationPreviewResponse.model_validate(raw)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="invalid_database_response",
        ) from None


def accept_individual_platform_invitation(
    request: PlatformInvitationTokenRequest,
    *,
    url: str,
    anon_key: str,
    access_token: str,
) -> PlatformInvitationAcceptResponse:
    token_hash = _hash_invitation_token(request.token)
    raw = _post_rpc(
        "accept_platform_invitation",
        {"p_token_hash": token_hash},
        url=url,
        anon_key=anon_key,
        bearer_token=access_token,
    )
    if not isinstance(raw, dict):
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="invalid_database_response",
        )
    try:
        return PlatformInvitationAcceptResponse.model_validate(raw)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="invalid_database_response",
        ) from None
