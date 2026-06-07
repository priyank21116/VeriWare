# VeriWare — Product Verification System

A full-stack warehouse product verification system with role-based access control, bulk CSV ingestion, on-floor product validation, and QA reporting.

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                        Frontend (React + Vite)              │
│  Login → Dashboard → Upload / Verify / Report / Users       │
│  Axios client · react-router-dom · react-hot-toast          │
└───────────────────┬─────────────────────────────────────────┘
                    │ HTTP (JSON + multipart/form-data)
                    ▼
┌─────────────────────────────────────────────────────────────┐
│                   Backend (FastAPI + SQLAlchemy)             │
│  /auth  /products  /verify                                  │
│  JWT Bearer · bcrypt · asyncio · chunked bulk insert        │
└───────────────────┬─────────────────────────────────────────┘
                    │ aiosqlite (async I/O)
                    ▼
┌─────────────────────────────────────────────────────────────┐
│                   SQLite (warehouse.db)                      │
│  users · products · verification_logs                        │
│  Indexed on WID, EAN, verified_at for fast queries          │
└─────────────────────────────────────────────────────────────┘
```

---

## Database Schema

### `users`
| Column | Type | Notes |
|---|---|---|
| id | INTEGER PK | Auto increment |
| username | VARCHAR(64) | Unique, indexed |
| hashed_password | VARCHAR(256) | bcrypt |
| role | ENUM | admin / operator / qa_manager |
| is_active | BOOLEAN | Soft delete |
| created_at | DATETIME | Auto |

### `products`
| Column | Type | Notes |
|---|---|---|
| id | INTEGER PK | Auto increment |
| wid | VARCHAR(64) | Unique, indexed (primary identifier) |
| ean | VARCHAR(32) | Indexed + compound index with expiry_date |
| manufacturing_date | DATE | |
| expiry_date | DATE | |
| created_at | DATETIME | Auto |

### `verification_logs`
| Column | Type | Notes |
|---|---|---|
| id | INTEGER PK | Auto increment |
| user_id | FK → users | Indexed |
| product_id | FK → products | Indexed |
| wid_checked | VARCHAR(64) | Snapshot of what was scanned |
| image_path | VARCHAR(512) | Nullable filename in uploads/ |
| verified_at | DATETIME | Indexed for range queries |

---

## Role-Based Access Control

| Feature | Admin | Operator | QA Manager |
|---|:---:|:---:|:---:|
| Login | ✅ | ✅ | ✅ |
| Dashboard | ✅ | ✅ | ✅ |
| Bulk CSV Upload | ✅ | ❌ | ❌ |
| Verify Product | ✅ | ✅ | ❌ |
| View Reports | ✅ | ❌ | ✅ |
| Export CSV Report | ✅ | ❌ | ✅ |
| User Management | ✅ | ❌ | ❌ |

---

## Quick Start

### Prerequisites
- Python 3.10+
- Node.js 18+

### Backend Setup

```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

The server auto-creates:
- SQLite database (`warehouse.db`)
- Default admin user: `admin` / `admin123`
- `uploads/` directory for product images

### Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

App runs at `http://localhost:5173` — API proxied to `http://localhost:8000`.

---

## Production Deployment

### Backend (with Gunicorn)

```bash
pip install gunicorn
gunicorn main:app -w 4 -k uvicorn.workers.UvicornWorker --bind 0.0.0.0:8000
```

### Frontend (static build)

```bash
npm run build
# Serve dist/ with nginx or any static host
```

### Environment Variables (backend)

Create `backend/.env`:
```
SECRET_KEY=your-very-secret-key-change-this
ACCESS_TOKEN_EXPIRE_MINUTES=480
DATABASE_URL=sqlite+aiosqlite:///./warehouse.db
UPLOAD_DIR=./uploads
MAX_CSV_CHUNK=10000
```

### Nginx (full deployment)

```nginx
server {
    listen 80;
    
    # Serve React frontend
    root /var/www/veriware/dist;
    index index.html;
    try_files $uri $uri/ /index.html;
    
    # Proxy API calls to FastAPI
    location /api/ {
        proxy_pass http://127.0.0.1:8000/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        client_max_body_size 500M;  # Allow large CSV uploads
    }
}
```

---

## CSV Upload Format

```csv
WID,EAN,Manufacturing_Date,Expiry_Date
WH-000001,5901234123457,2024-01-15,2026-01-15
WH-000002,5901234123457,2024-02-01,2026-02-01
WH-000003,4006381333931,2023-11-10,2025-11-10
```

**Supported date formats**: `YYYY-MM-DD`, `DD/MM/YYYY`, `MM/DD/YYYY`, `DD-MM-YYYY`

**Performance**: Uses chunked bulk INSERT with `ON CONFLICT DO NOTHING` — tested to handle millions of rows efficiently without memory exhaustion.

---

## API Reference

### Auth
- `POST /auth/login` — Get JWT token
- `GET /auth/me` — Current user info
- `GET /auth/users` — List all users (admin)
- `POST /auth/users` — Create user (admin)
- `DELETE /auth/users/{id}` — Toggle user active (admin)

### Products
- `POST /products/upload` — Upload CSV (admin, multipart)
- `GET /products/lookup/{wid}` — Lookup product by WID (admin, operator)

### Verification
- `POST /verify/` — Submit verification with optional image (admin, operator)
- `GET /verify/report?start=&end=` — Date-range report (admin, qa_manager)
- `GET /verify/image/{filename}` — Serve captured image (authenticated)

---

## Key Design Decisions

### Performance
- **Chunked CSV insert**: Processes large files in 10,000-row chunks using SQLAlchemy's `insert().on_conflict_do_nothing()` — avoids OOM for million-row imports
- **Async throughout**: FastAPI + aiosqlite + aiofiles — non-blocking I/O for concurrent requests
- **Compound indexes**: `(ean, expiry_date)` index and `verified_at` index ensure fast lookups even at scale

### Security
- JWT tokens (8-hour expiry) via `python-jose`
- bcrypt password hashing via `passlib`
- Role enforcement as FastAPI dependency at route level
- File upload validation (CSV-only, image-only)

### Scalability Path
- Replace SQLite with PostgreSQL by changing `DATABASE_URL` — all queries use SQLAlchemy ORM
- Move image uploads to S3/Azure Blob by changing the save logic in `verify.py`
- Add Redis caching for frequent WID lookups
- Horizontal scaling: stateless API, shared DB

---

## Project Structure

```
app/
├── backend/
│   ├── main.py              # FastAPI app + CORS + lifespan
│   ├── requirements.txt
│   ├── core/
│   │   ├── config.py        # Settings (env vars)
│   │   └── deps.py          # Auth dependencies / role guards
│   ├── models/
│   │   ├── db.py            # SQLAlchemy models + engine
│   │   └── schemas.py       # Pydantic request/response schemas
│   ├── routers/
│   │   ├── auth.py          # Login, user CRUD
│   │   ├── products.py      # CSV upload, WID lookup
│   │   └── verify.py        # Verification submit, reports
│   └── services/
│       └── auth.py          # JWT, bcrypt, user helpers
└── frontend/
    ├── index.html
    ├── vite.config.js        # Proxy /api → :8000
    └── src/
        ├── App.jsx           # Routes + role guards
        ├── main.jsx          # React entry
        ├── index.css         # Design tokens + global styles
        ├── api/index.js      # Axios client + interceptors
        ├── store/auth.jsx    # Auth context + localStorage
        ├── components/
        │   └── Layout.jsx    # Sidebar + nav
        └── pages/
            ├── Login.jsx
            ├── Dashboard.jsx
            ├── Upload.jsx    # Admin: CSV bulk import
            ├── Verify.jsx    # Operator: WID lookup + photo
            ├── Report.jsx    # QA: date-range report + export
            └── Users.jsx     # Admin: user management
```
