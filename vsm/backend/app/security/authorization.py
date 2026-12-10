"""Matriz de autorização do backend — T030 (Parcela A: Clientes).

Avalia decisões de acesso com base em identidade, cadastro de consultor ativo
e vínculos explícitos de cliente. A permissão adicional para incluir consultores
(`can_invite_consultants`) nunca concede acesso a clientes administrados por
outros consultores (FR-014, FR-025, FR-028, NFR-011, NFR-012).
"""

from dataclasses import dataclass
from enum import StrEnum

from fastapi import HTTPException, status


class ClientAction(StrEnum):
    LIST = "client:list"
    CREATE = "client:create"
    READ = "client:read"
    UPDATE = "client:update"


@dataclass(frozen=True)
class AuthorizationContext:
    identity_id: str
    is_active_consultant: bool
    can_invite_consultants: bool = False
    authorized_client_ids: frozenset[str] = frozenset()


@dataclass(frozen=True)
class AuthorizationDecision:
    allowed: bool
    reason: str | None = None


def authorize_client_action(
    context: AuthorizationContext,
    action: ClientAction,
    *,
    client_id: str | None = None,
) -> AuthorizationDecision:
    """Decide se o contexto autenticado pode executar uma ação sobre clientes."""
    if not context.identity_id or not context.is_active_consultant:
        return AuthorizationDecision(allowed=False, reason="consultant_profile_required")

    if action in (ClientAction.LIST, ClientAction.CREATE):
        return AuthorizationDecision(allowed=True)

    # Permissão adicional de incluir consultores não concede acesso cruzado a clientes.
    if not client_id or client_id not in context.authorized_client_ids:
        return AuthorizationDecision(allowed=False, reason="client_access_denied")

    return AuthorizationDecision(allowed=True)


def require_client_authorization(
    context: AuthorizationContext,
    action: ClientAction,
    *,
    client_id: str | None = None,
) -> None:
    """Impõe a decisão de autorização de cliente, lançando HTTP 403 quando negada."""
    decision = authorize_client_action(context, action, client_id=client_id)
    if not decision.allowed:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=decision.reason or "client_access_denied",
        )
