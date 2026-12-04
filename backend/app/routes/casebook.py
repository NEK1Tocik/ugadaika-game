from fastapi import APIRouter, Depends

from app.models.progression import CasebookResponse
from app.routes.deps import OwnerIdentity, get_owner_identity
from app.services.container import storage_service

router = APIRouter(prefix="/api/casebook", tags=["casebook"])


@router.get("", response_model=CasebookResponse)
def get_casebook(
    owner: OwnerIdentity = Depends(get_owner_identity),
) -> CasebookResponse:
    """Return all categories and items with discovered/classified state for the owner."""
    return storage_service.get_casebook(
        user_id=owner.user_id, guest_id=owner.guest_id
    )
