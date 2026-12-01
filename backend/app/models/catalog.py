from pydantic import BaseModel, Field, model_validator


class CatalogItem(BaseModel):
    """Single item in a category catalog."""

    id: int = Field(ge=1)
    name: str = Field(min_length=1)
    aliases: list[str] = Field(default_factory=list)
    description: str = Field(min_length=1)
    interesting_fact: str = Field(min_length=1)
    emoji: str = Field(min_length=1)
    image_url: str = ""
    hints: list[str] = Field(min_length=4, max_length=4)
    traits: dict[str, bool]


class CategoryCatalog(BaseModel):
    """Full validated category catalog loaded from JSON."""

    id: str = Field(min_length=1)
    title: str = Field(min_length=1)
    description: str = Field(min_length=1)
    icon: str = Field(min_length=1)
    accent_color: str = Field(min_length=1)
    questions: dict[str, str] = Field(min_length=1)
    items: list[CatalogItem] = Field(min_length=1)

    @model_validator(mode="after")
    def validate_integrity(self) -> "CategoryCatalog":
        item_ids = [item.id for item in self.items]
        if len(item_ids) != len(set(item_ids)):
            raise ValueError(f"Category '{self.id}' contains duplicate item IDs.")

        question_keys = set(self.questions.keys())
        for item in self.items:
            trait_keys = set(item.traits.keys())
            if trait_keys != question_keys:
                missing = sorted(question_keys - trait_keys)
                extra = sorted(trait_keys - question_keys)
                raise ValueError(
                    f"Item '{item.name}' in '{self.id}' has mismatched traits: "
                    f"missing={missing}, extra={extra}"
                )
            if not item.image_url:
                item.image_url = f"/illustrations/{self.id}/{item.id}.svg"
        return self


class CategoryItemSummary(BaseModel):
    """Lightweight item representation for lists and binary cards."""

    id: int
    name: str
    emoji: str


class ModeRuleInfo(BaseModel):
    """Brief rules description for a game mode."""

    id: str
    title: str
    subtitle: str
    description: str
    rules: list[str]


class CategorySummary(BaseModel):
    """Public metadata for a category."""

    id: str
    title: str
    description: str
    icon: str
    accent_color: str
    items_count: int


class CategoriesResponse(BaseModel):
    """Response payload for GET /api/categories."""

    categories: list[CategorySummary]
    modes: list[ModeRuleInfo]


class CategoryItemsResponse(BaseModel):
    """Response payload for GET /api/categories/{category_id}/items."""

    category_id: str
    title: str
    items: list[CategoryItemSummary]
