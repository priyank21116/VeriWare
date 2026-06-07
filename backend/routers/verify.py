from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, Query
from fastapi.responses import FileResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_
from sqlalchemy.orm import selectinload
from models.db import Product, VerificationLog, User, UserRole, get_db
from models.schemas import VerificationLogOut
from core.deps import get_current_user, require_role
from core.config import settings
import datetime, uuid, os, aiofiles

router = APIRouter(prefix="/verify", tags=["verify"])

@router.post("/", response_model=VerificationLogOut)
async def verify_product(
    wid: str = Form(...),
    image: UploadFile | None = File(None),
    db: AsyncSession = Depends(get_db),
    current: User = Depends(require_role(UserRole.admin, UserRole.operator)),
):
    # Lookup product
    result = await db.execute(select(Product).where(Product.wid == wid))
    product = result.scalar_one_or_none()
    if not product:
        raise HTTPException(status_code=404, detail=f"WID '{wid}' not found")

    # Save image if provided
    image_path = None
    if image and image.filename:
        ext = os.path.splitext(image.filename)[-1] or ".jpg"
        fname = f"{uuid.uuid4().hex}{ext}"
        full_path = os.path.join(settings.UPLOAD_DIR, fname)
        content = await image.read()
        async with aiofiles.open(full_path, "wb") as f:
            await f.write(content)
        image_path = fname

    log = VerificationLog(
        user_id=current.id,
        product_id=product.id,
        wid_checked=wid,
        image_path=image_path,
    )
    db.add(log)
    await db.commit()
    await db.refresh(log)

    return VerificationLogOut(
        id=log.id,
        wid_checked=log.wid_checked,
        verified_at=log.verified_at,
        username=current.username,
        ean=product.ean,
        manufacturing_date=product.manufacturing_date,
        expiry_date=product.expiry_date,
        image_path=log.image_path,
    )

@router.get("/report", dependencies=[Depends(require_role(UserRole.admin, UserRole.qa_manager))])
async def get_report(
    start: datetime.date = Query(...),
    end: datetime.date = Query(...),
    db: AsyncSession = Depends(get_db),
):
    if start > end:
        raise HTTPException(status_code=400, detail="start must be <= end")

    start_dt = datetime.datetime.combine(start, datetime.time.min)
    end_dt = datetime.datetime.combine(end, datetime.time.max)

    result = await db.execute(
        select(VerificationLog)
        .options(selectinload(VerificationLog.user), selectinload(VerificationLog.product))
        .where(and_(
            VerificationLog.verified_at >= start_dt,
            VerificationLog.verified_at <= end_dt,
        ))
        .order_by(VerificationLog.verified_at.desc())
    )
    logs = result.scalars().all()

    return [
        VerificationLogOut(
            id=log.id,
            wid_checked=log.wid_checked,
            verified_at=log.verified_at,
            username=log.user.username,
            ean=log.product.ean,
            manufacturing_date=log.product.manufacturing_date,
            expiry_date=log.product.expiry_date,
            image_path=log.image_path,
        )
        for log in logs
    ]

@router.get("/image/{filename}")
async def get_image(filename: str, _: User = Depends(get_current_user)):
    path = os.path.join(settings.UPLOAD_DIR, filename)
    if not os.path.exists(path):
        raise HTTPException(status_code=404, detail="Image not found")
    return FileResponse(path)
