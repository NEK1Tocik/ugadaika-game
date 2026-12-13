from app.routes.auth import router as auth_router
from app.routes.casebook import router as casebook_router
from app.routes.categories import router as categories_router
from app.routes.classic import router as classic_router
from app.routes.daily import router as daily_router
from app.routes.detective import router as detective_router
from app.routes.hints import router as hints_router
from app.routes.leaderboard import router as leaderboard_router
from app.routes.stats import router as stats_router

__all__ = [
    "auth_router",
    "casebook_router",
    "categories_router",
    "classic_router",
    "daily_router",
    "detective_router",
    "hints_router",
    "leaderboard_router",
    "stats_router",
]
