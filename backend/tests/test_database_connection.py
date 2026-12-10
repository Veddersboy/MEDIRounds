import httpx
import pytest
import pytest_asyncio
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.pool import NullPool

from app import database
from app.database import get_db
from app.main import app


@pytest_asyncio.fixture
async def async_session_factory(tmp_path):
    """Create a temporary SQLite async engine and sessionmaker for connectivity tests."""
    db_path = tmp_path / "connectivity.db"
    async_engine = create_async_engine(
        f"sqlite+aiosqlite:///{db_path.as_posix()}",
        poolclass=NullPool,
    )
    session_factory = async_sessionmaker(
        bind=async_engine,
        class_=AsyncSession,
        expire_on_commit=False,
    )
    yield session_factory
    await async_engine.dispose()


@pytest_asyncio.fixture
async def db(async_session_factory, monkeypatch):
    """Provide an AsyncSession produced by get_db() against the test database."""
    monkeypatch.setattr(database, "AsyncSessionLocal", async_session_factory)
    gen = get_db()
    session = await anext(gen)
    try:
        yield session
    finally:
        await gen.aclose()


@pytest.mark.asyncio
async def test_database_connection(db: AsyncSession):
    """Test to verify that the SQLAlchemy session is connected to the database."""
    try:
        # Execute a simple raw SQL query to test connectivity
        result = (await db.execute(text("SELECT 1"))).scalar()

        # Assert that the database returned the expected result
        assert result == 1
    except Exception as e:
        pytest.fail(f"Database connection failed: {e}")


@pytest.mark.asyncio
async def test_get_db_yields_active_session_and_closes(async_session_factory, monkeypatch):
    """Verify get_db() yields a usable AsyncSession and closes cleanly on exit."""
    monkeypatch.setattr(database, "AsyncSessionLocal", async_session_factory)

    gen = get_db()
    session = await anext(gen)
    assert isinstance(session, AsyncSession)
    assert session.is_active
    assert (await session.execute(text("SELECT 1"))).scalar() == 1

    await gen.aclose()


@pytest_asyncio.fixture
async def db_client(async_session_factory, monkeypatch):
    """Async HTTP client wired to use the temporary async database via get_db()."""
    monkeypatch.setattr(database, "AsyncSessionLocal", async_session_factory)
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        yield client
    app.dependency_overrides.clear()


@pytest.mark.asyncio
async def test_health_db_endpoint_connected(db_client):
    response = await db_client.get("/health/db")

    assert response.status_code == 200
    assert response.json() == {"status": "ok", "database": "connected"}


@pytest.mark.asyncio
async def test_db_test_endpoint_returns_one(db_client):
    response = await db_client.get("/db-test")

    assert response.status_code == 200
    assert response.json() == {"database": 1}


@pytest.mark.asyncio
async def test_health_db_endpoint_fails_when_database_unreachable():
    class FailingSession:
        async def execute(self, *_args, **_kwargs):
            raise SQLAlchemyError("Database connection failed")

    async def failing_db():
        yield FailingSession()

    app.dependency_overrides[get_db] = failing_db
    try:
        transport = httpx.ASGITransport(app=app, raise_app_exceptions=False)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            response = await client.get("/health/db")
        assert response.status_code == 500
    finally:
        app.dependency_overrides.clear()
