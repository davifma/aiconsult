"""Matriz de autorização do backend — T030 (Parcela A: Clientes; Parcela B: Jornadas).

Avalia decisões de acesso com base em identidade, cadastro de consultor ativo,
vínculos explícitos de cliente e participações explícitas por jornada/perfil.
A permissão adicional para incluir consultores (`can_invite_consultants`) nunca
concede acesso a clientes ou jornadas, e a autoria da criação de uma jornada
nunca concede privilégios administrativos exclusivos (FR-014 a FR-016D, FR-020,
FR-025, FR-028, NFR-011, NFR-012).
"""

from dataclasses import dataclass
from enum import StrEnum

from fastapi import HTTPException, status


class ClientAction(StrEnum):
    LIST = "client:list"
    CREATE = "client:create"
    READ = "client:read"
    UPDATE = "client:update"


class JourneyAction(StrEnum):
    LIST = "journey:list"
    CREATE = "journey:create"
    READ = "journey:read"
    ADMINISTER = "journey:administer"


class PlatformInvitationAction(StrEnum):
    LIST = "platform_invitation:list"
    ISSUE = "platform_invitation:issue"
    REVOKE = "platform_invitation:revoke"


class ConsultantDirectoryAction(StrEnum):
    LIST = "consultant_directory:list"
    READ_DETAIL = "consultant_directory:read_detail"


@dataclass(frozen=True)
class AuthorizationContext:
    identity_id: str
    is_active_consultant: bool
    can_invite_consultants: bool = False
    authorized_client_ids: frozenset[str] = frozenset()
    journey_memberships: frozenset[tuple[str, str]] = frozenset()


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


def authorize_journey_action(
    context: AuthorizationContext,
    action: JourneyAction,
    *,
    client_id: str | None = None,
    journey_id: str | None = None,
    creator_identity_id: str | None = None,
) -> AuthorizationDecision:
    """Decide se o contexto autenticado pode executar uma ação de Consultoria sobre jornadas.

    A autoria (`creator_identity_id`) é recebida apenas para explicitar que nunca
    concede privilégio administrativo exclusivo (FR-016C, AC35, AC36).
    """
    _ = creator_identity_id

    if not context.identity_id or not context.is_active_consultant:
        return AuthorizationDecision(allowed=False, reason="consultant_profile_required")

    if action == JourneyAction.LIST:
        if client_id is not None and client_id not in context.authorized_client_ids:
            return AuthorizationDecision(allowed=False, reason="client_access_denied")
        return AuthorizationDecision(allowed=True)

    if action == JourneyAction.CREATE:
        if not client_id or client_id not in context.authorized_client_ids:
            return AuthorizationDecision(allowed=False, reason="client_access_denied")
        return AuthorizationDecision(allowed=True)

    # Leitura administrativa e administração exigem participação ativa de Consultoria
    # na jornada específica (sem acesso lateral e sem privilégio exclusivo de criador).
    if not journey_id or (journey_id, "consultoria") not in context.journey_memberships:
        return AuthorizationDecision(allowed=False, reason="journey_access_denied")

    return AuthorizationDecision(allowed=True)


def require_journey_authorization(
    context: AuthorizationContext,
    action: JourneyAction,
    *,
    client_id: str | None = None,
    journey_id: str | None = None,
    creator_identity_id: str | None = None,
) -> None:
    """Impõe a decisão de autorização de jornada, lançando HTTP 403 quando negada."""
    decision = authorize_journey_action(
        context,
        action,
        client_id=client_id,
        journey_id=journey_id,
        creator_identity_id=creator_identity_id,
    )
    if not decision.allowed:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=decision.reason or "journey_access_denied",
        )


def authorize_platform_invitation_action(
    context: AuthorizationContext,
    action: PlatformInvitationAction,
    *,
    issuer_identity_id: str | None = None,
) -> AuthorizationDecision:
    """Decide se o contexto autenticado pode listar, emitir ou revogar convites de plataforma.

    Exige perfil de Consultoria ativo e permissão adicional ativa de incluir consultores
    (FR-007-02, FR-009, FR-031, FR-031A, AC5, AC8). Na revogação manual, exige ainda que
    o ator seja o próprio emissor do convite quando conhecido.
    """
    if not context.identity_id or not context.is_active_consultant:
        return AuthorizationDecision(allowed=False, reason="consultant_profile_required")

    if not context.can_invite_consultants:
        return AuthorizationDecision(
            allowed=False, reason="inclusion_permission_required"
        )

    if action == PlatformInvitationAction.REVOKE and issuer_identity_id is not None:
        if issuer_identity_id != context.identity_id:
            return AuthorizationDecision(
                allowed=False, reason="invitation_issuer_required"
            )

    return AuthorizationDecision(allowed=True)


def require_platform_invitation_authorization(
    context: AuthorizationContext,
    action: PlatformInvitationAction,
    *,
    issuer_identity_id: str | None = None,
) -> None:
    """Impõe a decisão de autorização de convite de plataforma, lançando HTTP 403 quando negada."""
    decision = authorize_platform_invitation_action(
        context,
        action,
        issuer_identity_id=issuer_identity_id,
    )
    if not decision.allowed:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=decision.reason or "inclusion_permission_required",
        )


def authorize_consultant_directory_action(
    context: AuthorizationContext,
    action: ConsultantDirectoryAction,
    *,
    entry_kind: str | None = None,
) -> AuthorizationDecision:
    """Decide se o contexto autenticado pode consultar o diretório unificado Consultores.

    Qualquer consultor ativo pode listar e consultar consultores cadastrados
    (apenas nome e situação). Entradas de pessoas convidadas (`invite:`) e seus
    históricos exigem permissão ativa de incluir consultores (AMB-07, AMB-09).
    """
    if not context.identity_id or not context.is_active_consultant:
        return AuthorizationDecision(allowed=False, reason="consultant_profile_required")
    if (
        action == ConsultantDirectoryAction.READ_DETAIL
        and entry_kind == "invite"
        and not context.can_invite_consultants
    ):
        return AuthorizationDecision(
            allowed=False, reason="inclusion_permission_required"
        )
    return AuthorizationDecision(allowed=True)


def require_consultant_directory_authorization(
    context: AuthorizationContext,
    action: ConsultantDirectoryAction,
    *,
    entry_kind: str | None = None,
) -> None:
    """Impõe a decisão de autorização do diretório Consultores, lançando HTTP 403 quando negada."""
    decision = authorize_consultant_directory_action(
        context, action, entry_kind=entry_kind
    )
    if not decision.allowed:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=decision.reason or "consultant_profile_required",
        )
