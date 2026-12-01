from app.engines.classic_engine import ClassicEngine
from app.engines.detective_engine import DetectiveEngine
from app.engines.hints_engine import HintsEngine
from app.services.auth_service import AuthService
from app.services.catalog_service import CatalogService
from app.services.storage import StorageService

catalog_service = CatalogService()
classic_engine = ClassicEngine(catalog_service)
detective_engine = DetectiveEngine(catalog_service)
hints_engine = HintsEngine(catalog_service)
storage_service = StorageService(catalog_service)
auth_service = AuthService(storage_service)
