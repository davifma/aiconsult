"""Serviço de projeção somente leitura do diretório unificado Consultores (T168).

Opera exclusivamente com o token Bearer do usuário autenticado e a chave anon
do Supabase (sem uso de service_role). A autorização definitiva e o escopo dos
dados pertencem ao PostgreSQL (RPCs com `auth.uid()`); o backend reaplica a
autorização, valida entradas e filtra a resposta por modelos com allowlist
explícita de campos (OpenAPI 0.2.6), sem repassar segredos nem campos extras.
"""

import re
from typing import Any, Literal
from uuid import UUID

import httpx
from fastapi import HTTPException, status
from pydantic import BaseModel, ConfigDict, Field, ValidationError, model_validator

from app.security.authorization import (
    AuthorizationContext,
    ConsultantDirectoryAction,
    require_consultant_directory_authorization,
)

ConsultantDirectoryStatus = Literal[
    "consultant_active",
    "consultant_deactivated",
    "invite_pending",
    "invite_revoked",
    "invite_expired",
]

ENTRY_KEY_PATTERN = (
    r"^(consultant|invite):"
    r"[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$"
)
_ENTRY_KEY_RE = re.compile(ENTRY_KEY_PATTERN)

MAX_PAGE_SIZE = 100

_ALLOWED_FORBIDDEN_DETAILS = frozenset(
    {
        "consultant_profile_required",
        "inclusion_permission_required",
        "invitation_access_denied",
        "authentication_required",
    }
)


class ConsultantSummaryResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")

    entry_key: str = Field(pattern=ENTRY_KEY_PATTERN)
    entry_kind: Literal["consultant", "invited_person"]
    identity_id: UUID | None = None
    display_name: str | None = None
    email: str | None = None
    current_status: ConsultantDirectoryStatus
    latest_invitation_id: UUID | None = None
    latest_invitation_expires_at: str | None = None
    authorized_invitation_count: int | None = Field(default=None, ge=0)
    can_invite_consultants: bool | None = None
    can_deactivate_consultants: bool | None = None


class ConsultantInvitationEventResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")

    id: UUID
    event_type: Literal["issued", "link_regenerated", "accepted", "revoked", "expired"]
    reason: (
        Literal[
            "manual",
            "superseded_by_reissue",
            "issuer_permission_revoked",
            "issuer_deactivated",
        ]
        | None
    ) = None
    link_generation: int = Field(ge=1)
    occurred_at: str


class ConsultantInvitationHistoryItem(BaseModel):
    """Convite emitido pelo próprio operador, sem token bruto nem hash."""

    model_config = ConfigDict(extra="ignore")

    id: UUID
    invited_email: str
    status: Literal["pending", "accepted", "expired", "revoked"]
    expires_at: str
    created_at: str
    accepted_at: str | None = None
    revoked_at: str | None = None
    link_generation: int = Field(default=1, ge=1)
    last_link_generated_at: str
    events: list[ConsultantInvitationEventResponse] = Field(default_factory=list)

    @model_validator(mode="before")
    @classmethod
    def _default_single_generation(cls, data: Any) -> Any:
        # Na Entrega 4.1A existe uma única geração de link, criada com o convite.
        if isinstance(data, dict) and data.get("last_link_generated_at") is None:
            return {**data, "last_link_generated_at": data.get("created_at")}
        return data


class ConsultantStatusCounts(BaseModel):
    model_config = ConfigDict(extra="ignore")

    consultant_active: int = Field(ge=0)
    consultant_deactivated: int = Field(ge=0)
    invite_pending: int = Field(ge=0)
    invite_revoked: int = Field(ge=0)
    invite_expired: int = Field(ge=0)


class ConsultantListResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")

    items: list[ConsultantSummaryResponse]
    page: int = Field(ge=1)
    page_size: int = Field(ge=1)
    total: int = Field(ge=0)
    has_more: bool
    status_counts: ConsultantStatusCounts


class ConsultantDirectoryDetailResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")

    summary: ConsultantSummaryResponse
    invitation_history: list[ConsultantInvitationHistoryItem] | None = None
    lifecycle_history: list[dict[str, Any]] | None = None
    permission_history: list[dict[str, Any]] | None = None


def _invalid_database_response() -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_502_BAD_GATEWAY,
        detail="invalid_database_response",
    )


def _safe_forbidden_detail(message: str) -> str:
    lowered = message.strip().lower()
    if lowered in _ALLOWED_FORBIDDEN_DETAILS:
        return lowered
    if lowered == "identity is not available":
        return "consultant_profile_required"
    if lowered == "authentication required":
        return "authentication_required"
    return "consultant_profile_required"


def _post_user_rpc(
    function_name: str,
    payload: dict[str, Any],
    *,
    supabase_url: str,
    anon_key: str,
    access_token: str,
) -> Any:
    try:
        response = httpx.post(
            f"{supabase_url}/rest/v1/rpc/{function_name}",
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
            pass

        if response.status_code == status.HTTP_401_UNAUTHORIZED:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="invalid_session",
                headers={"WWW-Authenticate": "Bearer"},
            )
        if response.status_code == status.HTTP_403_FORBIDDEN or error_code == "42501":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=_safe_forbidden_detail(error_message),
            )
        if response.status_code == status.HTTP_400_BAD_REQUEST or error_code == "22023":
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="invalid_directory_request",
            )
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="database_service_unavailable",
        )

    try:
        return response.json()
    except ValueError:
        raise _invalid_database_response() from None


def load_consultant_directory_context(
    *,
    supabase_url: str,
    anon_key: str,
    access_token: str,
) -> AuthorizationContext:
    """Carrega o contexto autorizado via `current_consultant_status` com o Bearer do usuário."""
    payload = _post_user_rpc(
        "current_consultant_status",
        {},
        supabase_url=supabase_url,
        anon_key=anon_key,
        access_token=access_token,
    )
    if not isinstance(payload, dict):
        raise _invalid_database_response()
    identity = payload.get("identity")
    is_consultant = payload.get("is_consultant")
    can_invite = payload.get("can_invite_consultants")
    if (
        not isinstance(identity, dict)
        or not isinstance(is_consultant, bool)
        or not isinstance(can_invite, bool)
    ):
        raise _invalid_database_response()
    try:
        identity_id = str(UUID(str(identity.get("id"))))
    except ValueError:
        raise _invalid_database_response() from None
    return AuthorizationContext(
        identity_id=identity_id,
        is_active_consultant=is_consultant,
        can_invite_consultants=can_invite,
    )


def _enforce_summary_scope(
    summary: ConsultantSummaryResponse, context: AuthorizationContext
) -> ConsultantSummaryResponse:
    """Defesa em profundidade: reaplica o escopo de campos ao resumo retornado pelo banco."""
    updates: dict[str, Any] = {
        # Entregas 4.2A/4.2B fora de escopo: nunca expor flags de permissões adicionais.
        "can_invite_consultants": None,
        "can_deactivate_consultants": None,
    }
    if summary.entry_kind == "consultant":
        # E-mail de cadastro nunca é exposto.
        updates["email"] = None
    if not context.can_invite_consultants:
        if summary.entry_kind == "invited_person":
            raise _invalid_database_response()
        updates.update(
            {
                "latest_invitation_id": None,
                "latest_invitation_expires_at": None,
                "authorized_invitation_count": None,
            }
        )
    return summary.model_copy(update=updates)


def list_consultant_directory(
    *,
    supabase_url: str,
    anon_key: str,
    access_token: str,
    context: AuthorizationContext,
    status_filter: ConsultantDirectoryStatus | None = None,
    page: int = 1,
    page_size: int = 20,
) -> ConsultantListResponse:
    """Lista entradas consolidadas do diretório Consultores no escopo autorizado."""
    require_consultant_directory_authorization(context, ConsultantDirectoryAction.LIST)
    if page < 1 or page_size < 1 or page_size > MAX_PAGE_SIZE:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="invalid_pagination",
        )

    data = _post_user_rpc(
        "list_authorized_consultant_directory",
        {"p_status": status_filter, "p_page": page, "p_page_size": page_size},
        supabase_url=supabase_url,
        anon_key=anon_key,
        access_token=access_token,
    )
    try:
        parsed = ConsultantListResponse.model_validate(data)
    except ValidationError:
        raise _invalid_database_response() from None

    if not context.can_invite_consultants and (
        parsed.status_counts.invite_pending != 0
        or parsed.status_counts.invite_revoked != 0
        or parsed.status_counts.invite_expired != 0
    ):
        raise _invalid_database_response()

    return parsed.model_copy(
        update={
            "items": [_enforce_summary_scope(item, context) for item in parsed.items]
        }
    )


def get_consultant_directory_detail(
    *,
    supabase_url: str,
    anon_key: str,
    access_token: str,
    context: AuthorizationContext,
    entry_key: str,
) -> ConsultantDirectoryDetailResponse:
    """Consulta detalhes e histórico autorizado de uma entrada do diretório Consultores."""
    match = _ENTRY_KEY_RE.match(entry_key)
    if match is None:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="invalid_entry_key",
        )
    entry_kind, raw_uuid = entry_key.split(":", 1)
    try:
        UUID(raw_uuid)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="invalid_entry_key",
        ) from None

    require_consultant_directory_authorization(
        context,
        ConsultantDirectoryAction.READ_DETAIL,
        entry_kind=entry_kind,
    )

    data = _post_user_rpc(
        "get_authorized_consultant_directory_detail",
        {"p_entry_key": entry_key},
        supabase_url=supabase_url,
        anon_key=anon_key,
        access_token=access_token,
    )
    if data is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="consultant_directory_entry_not_found",
        )
    try:
        parsed = ConsultantDirectoryDetailResponse.model_validate(data)
    except ValidationError:
        raise _invalid_database_response() from None

    history = parsed.invitation_history if context.can_invite_consultants else None
    return ConsultantDirectoryDetailResponse(
        summary=_enforce_summary_scope(parsed.summary, context),
        invitation_history=history,
        # Históricos de ciclo de vida e permissões pertencem às Entregas 4.2A/4.2B/4.2C.
        lifecycle_history=None,
        permission_history=None,
    )
