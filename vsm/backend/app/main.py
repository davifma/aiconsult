import hmac
import os
from typing import Annotated, Any
from uuid import UUID

import httpx
from fastapi import APIRouter, FastAPI, Header, HTTPException, Path, Query, status
from pydantic import BaseModel, ConfigDict

from app.core.security import apply_security_middlewares
from app.observability.logging import configure_safe_logging

from app.services.consultant_directory_service import (
    ENTRY_KEY_PATTERN,
    ConsultantDirectoryDetailResponse,
    ConsultantDirectoryStatus,
    ConsultantListResponse,
    get_consultant_directory_detail,
    list_consultant_directory,
    load_consultant_directory_context,
)
from app.services.client_service import (
    ClientCreateRequest,
    ClientListResponse,
    ClientResponse,
    ClientUpdateRequest,
    create_authorized_client,
    get_authorized_client,
    list_authorized_clients,
    update_authorized_client,
)
from app.services.journey_service import (
    JourneyCreateRequest,
    JourneyListResponse,
    JourneyResponse,
    JourneyUpdateRequest,
    create_authorized_journey,
    get_authorized_journey,
    list_authorized_journeys,
    update_authorized_journey,
)
from app.services.platform_invitation_service import (
    PlatformInvitationAcceptResponse,
    PlatformInvitationCreatedResponse,
    PlatformInvitationCreateRequest,
    PlatformInvitationListResponse,
    PlatformInvitationPreviewResponse,
    PlatformInvitationResponse,
    PlatformInvitationTokenRequest,
    accept_individual_platform_invitation,
    create_individual_platform_invitation,
    list_issued_platform_invitations,
    preview_individual_platform_invitation,
    revoke_issued_platform_invitation,
)


router = APIRouter()


def create_app() -> FastAPI:
    configure_safe_logging()
    application = FastAPI(title="VSM Backend", version="0.1.0")
    apply_security_middlewares(application)
    application.include_router(router)
    return application


class InitialConsultantRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    bootstrap_code: str


def _supabase_configuration() -> tuple[str, str]:
    url = os.getenv("VSM_SUPABASE_URL", "").rstrip("/")
    anon_key = os.getenv("VSM_SUPABASE_ANON_KEY", "")
    if not url or not anon_key:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="supabase_unavailable",
        )
    return url, anon_key


def _request_access_token(
    authorization: Annotated[str | None, Header()] = None,
) -> str:
    parts = authorization.split(maxsplit=1) if authorization else []
    if len(parts) != 2 or parts[0].lower() != "bearer" or not parts[1]:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="authentication_required",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return parts[1]


def _auth_user(access_token: str, url: str, anon_key: str) -> dict[str, Any]:
    try:
        response = httpx.get(
            f"{url}/auth/v1/user",
            headers={
                "apikey": anon_key,
                "Authorization": f"Bearer {access_token}",
            },
            timeout=5.0,
        )
    except httpx.RequestError:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="authentication_service_unavailable",
        ) from None

    if response.status_code in (
        status.HTTP_401_UNAUTHORIZED,
        status.HTTP_403_FORBIDDEN,
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="invalid_session",
            headers={"WWW-Authenticate": "Bearer"},
        )
    if not response.is_success:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="authentication_service_unavailable",
        )

    try:
        user = response.json()
        user["id"] = str(UUID(user["id"]))
    except (ValueError, KeyError, TypeError):
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="invalid_authentication_response",
        ) from None
    return user


def _rpc(
    function_name: str,
    payload: dict[str, Any],
    *,
    url: str,
    api_key: str,
    bearer_token: str,
) -> Any:
    try:
        response = httpx.post(
            f"{url}/rest/v1/rpc/{function_name}",
            headers={
                "apikey": api_key,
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
        if response.status_code == status.HTTP_409_CONFLICT:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="initial_setup_already_completed",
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


@router.get("/health")
def health() -> dict[str, str]:
    version = (
        os.getenv("VSM_APP_VERSION", "").strip()
        or os.getenv("NF_GIT_SHA", "").strip()
        or "dev"
    )
    environment = os.getenv("VSM_ENV", "").strip() or "development"
    return {
        "status": "ok",
        "version": version,
        "environment": environment,
    }


@router.get("/api/consultant/setup-status")
def setup_status() -> dict[str, bool]:
    url, anon_key = _supabase_configuration()
    available = _rpc(
        "initial_consultant_setup_available",
        {},
        url=url,
        api_key=anon_key,
        bearer_token=anon_key,
    )
    if not isinstance(available, bool):
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="invalid_database_response",
        )
    return {"available": available}


@router.get("/api/session")
def session(authorization: Annotated[str | None, Header()] = None) -> dict[str, Any]:
    token = _request_access_token(authorization)
    url, anon_key = _supabase_configuration()
    _auth_user(token, url, anon_key)
    result = _rpc(
        "current_consultant_status",
        {},
        url=url,
        api_key=anon_key,
        bearer_token=token,
    )
    if not isinstance(result, dict):
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="invalid_database_response",
        )
    return result


@router.post(
    "/api/consultant/initial",
    status_code=status.HTTP_201_CREATED,
)
def configure_initial_consultant(
    request: InitialConsultantRequest,
    authorization: Annotated[str | None, Header()] = None,
) -> dict[str, str]:
    token = _request_access_token(authorization)
    expected_code = os.getenv("VSM_INITIAL_CONSULTANT_CODE", "")
    if not expected_code:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="initial_setup_unavailable",
        )
    if not hmac.compare_digest(request.bootstrap_code, expected_code):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="invalid_bootstrap_code",
        )

    url, anon_key = _supabase_configuration()
    user = _auth_user(token, url, anon_key)
    service_role_key = os.getenv("VSM_SUPABASE_SERVICE_ROLE_KEY", "")
    if not service_role_key:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="initial_setup_unavailable",
        )

    _rpc(
        "bootstrap_first_consultant",
        {"p_auth_subject": user["id"]},
        url=url,
        api_key=service_role_key,
        bearer_token=service_role_key,
    )
    return {"status": "consultant_created"}


@router.get(
    "/api/clients",
    response_model=ClientListResponse,
    response_model_exclude_unset=True,
)
def list_clients(
    page: Annotated[int | None, Query(ge=1)] = None,
    page_size: Annotated[int | None, Query(ge=1, le=100)] = None,
    authorization: Annotated[str | None, Header()] = None,
) -> ClientListResponse:
    token = _request_access_token(authorization)
    url, anon_key = _supabase_configuration()
    _auth_user(token, url, anon_key)
    return list_authorized_clients(
        url=url,
        anon_key=anon_key,
        access_token=token,
        page=page,
        page_size=page_size,
    )


@router.post(
    "/api/clients",
    status_code=status.HTTP_201_CREATED,
    response_model=ClientResponse,
)
def create_client(
    request: ClientCreateRequest,
    authorization: Annotated[str | None, Header()] = None,
) -> ClientResponse:
    token = _request_access_token(authorization)
    url, anon_key = _supabase_configuration()
    _auth_user(token, url, anon_key)
    return create_authorized_client(
        request,
        url=url,
        anon_key=anon_key,
        access_token=token,
    )


@router.get("/api/clients/{client_id}", response_model=ClientResponse)
def get_client(
    client_id: UUID,
    authorization: Annotated[str | None, Header()] = None,
) -> ClientResponse:
    token = _request_access_token(authorization)
    url, anon_key = _supabase_configuration()
    _auth_user(token, url, anon_key)
    return get_authorized_client(
        client_id,
        url=url,
        anon_key=anon_key,
        access_token=token,
    )


@router.patch("/api/clients/{client_id}", response_model=ClientResponse)
def update_client(
    client_id: UUID,
    request: ClientUpdateRequest,
    authorization: Annotated[str | None, Header()] = None,
) -> ClientResponse:
    token = _request_access_token(authorization)
    url, anon_key = _supabase_configuration()
    _auth_user(token, url, anon_key)
    return update_authorized_client(
        client_id,
        request,
        url=url,
        anon_key=anon_key,
        access_token=token,
    )


@router.get(
    "/api/journeys",
    response_model=JourneyListResponse,
    response_model_exclude_unset=True,
)
def list_journeys(
    client_id: UUID | None = None,
    page: Annotated[int | None, Query(ge=1)] = None,
    page_size: Annotated[int | None, Query(ge=1, le=100)] = None,
    authorization: Annotated[str | None, Header()] = None,
) -> JourneyListResponse:
    token = _request_access_token(authorization)
    url, anon_key = _supabase_configuration()
    _auth_user(token, url, anon_key)
    return list_authorized_journeys(
        client_id,
        url=url,
        anon_key=anon_key,
        access_token=token,
        page=page,
        page_size=page_size,
    )


@router.post(
    "/api/journeys",
    status_code=status.HTTP_201_CREATED,
    response_model=JourneyResponse,
)
def create_journey(
    request: JourneyCreateRequest,
    authorization: Annotated[str | None, Header()] = None,
) -> JourneyResponse:
    token = _request_access_token(authorization)
    url, anon_key = _supabase_configuration()
    _auth_user(token, url, anon_key)
    return create_authorized_journey(
        request,
        url=url,
        anon_key=anon_key,
        access_token=token,
    )


@router.get("/api/journeys/{journey_id}", response_model=JourneyResponse)
def get_journey(
    journey_id: UUID,
    authorization: Annotated[str | None, Header()] = None,
) -> JourneyResponse:
    token = _request_access_token(authorization)
    url, anon_key = _supabase_configuration()
    _auth_user(token, url, anon_key)
    return get_authorized_journey(
        journey_id,
        url=url,
        anon_key=anon_key,
        access_token=token,
    )


@router.patch("/api/journeys/{journey_id}", response_model=JourneyResponse)
def update_journey(
    journey_id: UUID,
    request: JourneyUpdateRequest,
    authorization: Annotated[str | None, Header()] = None,
) -> JourneyResponse:
    token = _request_access_token(authorization)
    url, anon_key = _supabase_configuration()
    _auth_user(token, url, anon_key)
    return update_authorized_journey(
        journey_id,
        request,
        url=url,
        anon_key=anon_key,
        access_token=token,
    )


@router.get(
    "/api/invitations/platform",
    response_model=PlatformInvitationListResponse,
    response_model_exclude_unset=True,
)
def list_platform_invitations(
    page: Annotated[int | None, Query(ge=1)] = None,
    page_size: Annotated[int | None, Query(ge=1, le=100)] = None,
    authorization: Annotated[str | None, Header()] = None,
) -> PlatformInvitationListResponse:
    token = _request_access_token(authorization)
    url, anon_key = _supabase_configuration()
    _auth_user(token, url, anon_key)
    return list_issued_platform_invitations(
        url=url,
        anon_key=anon_key,
        access_token=token,
        page=page,
        page_size=page_size,
    )


@router.post(
    "/api/invitations/platform",
    status_code=status.HTTP_201_CREATED,
    response_model=PlatformInvitationCreatedResponse,
)
def create_platform_invitation(
    request: PlatformInvitationCreateRequest,
    authorization: Annotated[str | None, Header()] = None,
) -> PlatformInvitationCreatedResponse:
    token = _request_access_token(authorization)
    url, anon_key = _supabase_configuration()
    _auth_user(token, url, anon_key)
    return create_individual_platform_invitation(
        request,
        url=url,
        anon_key=anon_key,
        access_token=token,
    )


@router.post(
    "/api/invitations/platform/{invitation_id}/revoke",
    response_model=PlatformInvitationResponse,
)
def revoke_platform_invitation(
    invitation_id: UUID,
    authorization: Annotated[str | None, Header()] = None,
) -> PlatformInvitationResponse:
    token = _request_access_token(authorization)
    url, anon_key = _supabase_configuration()
    _auth_user(token, url, anon_key)
    return revoke_issued_platform_invitation(
        invitation_id,
        url=url,
        anon_key=anon_key,
        access_token=token,
    )


@router.post(
    "/api/invitations/platform/preview",
    response_model=PlatformInvitationPreviewResponse,
)
def preview_platform_invitation(
    request: PlatformInvitationTokenRequest,
) -> PlatformInvitationPreviewResponse:
    url, anon_key = _supabase_configuration()
    return preview_individual_platform_invitation(
        request,
        url=url,
        anon_key=anon_key,
    )


@router.get("/api/consultants", response_model=ConsultantListResponse)
def list_consultants(
    status_filter: Annotated[
        ConsultantDirectoryStatus | None, Query(alias="status")
    ] = None,
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(ge=1, le=100)] = 20,
    authorization: Annotated[str | None, Header()] = None,
) -> ConsultantListResponse:
    token = _request_access_token(authorization)
    url, anon_key = _supabase_configuration()
    _auth_user(token, url, anon_key)
    context = load_consultant_directory_context(
        supabase_url=url, anon_key=anon_key, access_token=token
    )
    return list_consultant_directory(
        supabase_url=url,
        anon_key=anon_key,
        access_token=token,
        context=context,
        status_filter=status_filter,
        page=page,
        page_size=page_size,
    )


@router.get(
    "/api/consultants/{entry_key}",
    response_model=ConsultantDirectoryDetailResponse,
)
def get_consultant_detail(
    entry_key: Annotated[str, Path(pattern=ENTRY_KEY_PATTERN, max_length=48)],
    authorization: Annotated[str | None, Header()] = None,
) -> ConsultantDirectoryDetailResponse:
    token = _request_access_token(authorization)
    url, anon_key = _supabase_configuration()
    _auth_user(token, url, anon_key)
    context = load_consultant_directory_context(
        supabase_url=url, anon_key=anon_key, access_token=token
    )
    return get_consultant_directory_detail(
        supabase_url=url,
        anon_key=anon_key,
        access_token=token,
        context=context,
        entry_key=entry_key,
    )


@router.post(
    "/api/invitations/platform/accept",
    response_model=PlatformInvitationAcceptResponse,
)
def accept_platform_invitation(
    request: PlatformInvitationTokenRequest,
    authorization: Annotated[str | None, Header()] = None,
) -> PlatformInvitationAcceptResponse:
    token = _request_access_token(authorization)
    url, anon_key = _supabase_configuration()
    _auth_user(token, url, anon_key)
    return accept_individual_platform_invitation(
        request,
        url=url,
        anon_key=anon_key,
        access_token=token,
    )


app = create_app()
