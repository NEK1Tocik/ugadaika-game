from fastapi import APIRouter

from app.models.catalog import CategoriesResponse, CategoryItemsResponse
from app.services.container import catalog_service

router = APIRouter(prefix="/api/categories", tags=["categories"])


@router.get("", response_model=CategoriesResponse)
def list_categories() -> CategoriesResponse:
    """Return available categories and brief rules for all 3 game modes."""
    return CategoriesResponse(
        categories=catalog_service.list_category_summaries(),
        modes=catalog_service.get_modes_info(),
    )


@router.get("/{category_id}/items", response_model=CategoryItemsResponse)
def list_category_items(category_id: str) -> CategoryItemsResponse:
    """Return ordered list of items (id, name, emoji) for a category."""
    catalog = catalog_service.get_category(category_id)
    return CategoryItemsResponse(
        category_id=catalog.id,
        title=catalog.title,
        items=catalog_service.get_category_items(category_id),
    )
