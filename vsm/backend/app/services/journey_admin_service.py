"""Serviço de igualdade administrativa de jornadas (T064 — FR-016C, FR-016D, AC35-AC37).

Garante que todos os consultores associados ativamente a uma jornada possuam os
mesmos direitos administrativos, sem privilégio exclusivo do consultor criador e
sem concessão automática de acesso lateral a outras jornadas ou clientes.
"""

from dataclasses import dataclass

from app.security.authorization import (
    AuthorizationContext,
    JourneyAction,
    authorize_journey_action,
    require_journey_authorization,
)


@dataclass(frozen=True)
class JourneyAdminRights:
    can_read: bool
    can_update: bool
    has_exclusive_creator_privilege: bool = False


def evaluate_journey_admin_rights(
    context: AuthorizationContext,
    *,
    journey_id: str,
    creator_identity_id: str | None = None,
) -> JourneyAdminRights:
    """Avalia direitos administrativos de forma idêntica para qualquer consultor da jornada."""
    decision = authorize_journey_action(
        context,
        JourneyAction.ADMINISTER,
        journey_id=journey_id,
        creator_identity_id=creator_identity_id,
    )
    if not decision.allowed:
        return JourneyAdminRights(
            can_read=False,
            can_update=False,
            has_exclusive_creator_privilege=False,
        )

    return JourneyAdminRights(
        can_read=True,
        can_update=True,
        has_exclusive_creator_privilege=False,
    )


def require_equal_journey_administration(
    context: AuthorizationContext,
    *,
    journey_id: str,
    creator_identity_id: str | None = None,
) -> JourneyAdminRights:
    """Impõe a igualdade administrativa sobre uma jornada específica, lançando HTTP 403 se negada."""
    require_journey_authorization(
        context,
        JourneyAction.ADMINISTER,
        journey_id=journey_id,
        creator_identity_id=creator_identity_id,
    )
    return evaluate_journey_admin_rights(
        context,
        journey_id=journey_id,
        creator_identity_id=creator_identity_id,
    )
