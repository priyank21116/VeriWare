from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship
from sqlalchemy import String, Date, DateTime, Enum, ForeignKey, Index, func
import enum
import datetime
from core.config import settings

engine = create_async_engine(
    settings.DATABASE_URL,
    echo=False,
    connect_args={"check_same_thread": False},
)
AsyncSessionLocal = async_sessionmaker(engine, expire_on_commit=False)

class Base(DeclarativeBase):
    pass

class UserRole(str, enum.Enum):
    admin = "admin"
    operator = "operator"
    qa_manager = "qa_manager"

class User(Base):
    __tablename__ = "users"
    id: Mapped[int] = mapped_column(primary_key=True)
    username: Mapped[str] = mapped_column(String(64), unique=True, nullable=False, index=True)
    hashed_password: Mapped[str] = mapped_column(String(256), nullable=False)
    role: Mapped[UserRole] = mapped_column(Enum(UserRole), nullable=False)
    created_at: Mapped[datetime.datetime] = mapped_column(DateTime, default=func.now())
    is_active: Mapped[bool] = mapped_column(default=True)
    logs: Mapped[list["VerificationLog"]] = relationship(back_populates="user")

class Product(Base):
    __tablename__ = "products"
    id: Mapped[int] = mapped_column(primary_key=True)
    wid: Mapped[str] = mapped_column(String(64), unique=True, nullable=False, index=True)
    ean: Mapped[str] = mapped_column(String(32), nullable=False, index=True)
    manufacturing_date: Mapped[datetime.date] = mapped_column(Date, nullable=False)
    expiry_date: Mapped[datetime.date] = mapped_column(Date, nullable=False)
    created_at: Mapped[datetime.datetime] = mapped_column(DateTime, default=func.now())
    logs: Mapped[list["VerificationLog"]] = relationship(back_populates="product")

    __table_args__ = (
        Index("ix_product_ean_expiry", "ean", "expiry_date"),
    )

class VerificationLog(Base):
    __tablename__ = "verification_logs"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), nullable=False, index=True)
    product_id: Mapped[int] = mapped_column(ForeignKey("products.id"), nullable=False, index=True)
    wid_checked: Mapped[str] = mapped_column(String(64), nullable=False)
    image_path: Mapped[str | None] = mapped_column(String(512), nullable=True)
    verified_at: Mapped[datetime.datetime] = mapped_column(DateTime, default=func.now(), index=True)
    user: Mapped["User"] = relationship(back_populates="logs")
    product: Mapped["Product"] = relationship(back_populates="logs")

    __table_args__ = (
        Index("ix_log_verified_at", "verified_at"),
    )

async def get_db():
    async with AsyncSessionLocal() as session:
        yield session

async def init_db():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
