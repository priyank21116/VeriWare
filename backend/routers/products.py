from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, text
from sqlalchemy.dialects.sqlite import insert as sqlite_insert
from models.db import Product, UserRole, get_db
from models.schemas import ProductOut, UploadResult
from core.deps import require_role
from core.config import settings
import pandas as pd
import io
import asyncio

router = APIRouter(prefix="/products", tags=["products"])

DATE_FORMATS = ["%Y-%m-%d", "%d/%m/%Y", "%m/%d/%Y", "%d-%m-%Y"]

def parse_dates(series: pd.Series) -> pd.Series:
    for fmt in DATE_FORMATS:
        try:
            return pd.to_datetime(series, format=fmt).dt.date
        except Exception:
            continue
    return pd.to_datetime(series, infer_datetime_format=True).dt.date

@router.post("/upload", response_model=UploadResult, dependencies=[Depends(require_role(UserRole.admin))])
async def upload_csv(file: UploadFile = File(...), db: AsyncSession = Depends(get_db)):
    if not file.filename.endswith(".csv"):
        raise HTTPException(status_code=400, detail="Only CSV files accepted")

    content = await file.read()
    try:
        df = pd.read_csv(io.BytesIO(content))
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"CSV parse error: {e}")

    required = {"WID", "EAN", "Manufacturing_Date", "Expiry_Date"}
    missing = required - set(df.columns)
    if missing:
        raise HTTPException(status_code=400, detail=f"Missing columns: {missing}")

    df = df[list(required)].copy()
    df.columns = ["wid", "ean", "manufacturing_date", "expiry_date"]
    df.dropna(subset=["wid", "ean"], inplace=True)
    df["wid"] = df["wid"].astype(str).str.strip()
    df["ean"] = df["ean"].astype(str).str.strip()

    try:
        df["manufacturing_date"] = parse_dates(df["manufacturing_date"])
        df["expiry_date"] = parse_dates(df["expiry_date"])
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Date parse error: {e}")

    total = len(df)
    inserted = 0
    errors = 0

    # Chunked bulk insert with ON CONFLICT IGNORE for performance
    chunk_size = settings.MAX_CSV_CHUNK
    for start in range(0, total, chunk_size):
        chunk = df.iloc[start:start + chunk_size]
        records = chunk.to_dict("records")
        try:
            stmt = sqlite_insert(Product).values(records)
            stmt = stmt.on_conflict_do_nothing(index_elements=["wid"])
            result = await db.execute(stmt)
            inserted += result.rowcount
        except Exception:
            errors += len(records)
        await asyncio.sleep(0)  # yield event loop

    await db.commit()
    return UploadResult(
        total_rows=total,
        inserted=inserted,
        skipped_duplicates=total - inserted - errors,
        errors=errors,
    )

@router.get("/lookup/{wid}", response_model=ProductOut, dependencies=[Depends(require_role(UserRole.admin, UserRole.operator))])
async def lookup_product(wid: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Product).where(Product.wid == wid))
    product = result.scalar_one_or_none()
    if not product:
        raise HTTPException(status_code=404, detail=f"WID '{wid}' not found")
    return product
