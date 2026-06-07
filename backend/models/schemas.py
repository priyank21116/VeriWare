from pydantic import BaseModel, field_validator
from datetime import date, datetime
from models.db import UserRole
from typing import Optional

# Auth
class LoginRequest(BaseModel):
    username: str
    password: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: str
    username: str

# User Management
class UserCreate(BaseModel):
    username: str
    password: str
    role: UserRole

class UserOut(BaseModel):
    id: int
    username: str
    role: UserRole
    is_active: bool
    created_at: datetime
    model_config = {"from_attributes": True}

# Product
class ProductOut(BaseModel):
    id: int
    wid: str
    ean: str
    manufacturing_date: date
    expiry_date: date
    model_config = {"from_attributes": True}

# Verification
class VerifyRequest(BaseModel):
    wid: str

class VerificationLogOut(BaseModel):
    id: int
    wid_checked: str
    verified_at: datetime
    username: str
    ean: str
    manufacturing_date: date
    expiry_date: date
    image_path: Optional[str]
    model_config = {"from_attributes": True}

# CSV Upload
class UploadResult(BaseModel):
    total_rows: int
    inserted: int
    skipped_duplicates: int
    errors: int
