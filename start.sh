#!/bin/bash
# VeriWare — Start both backend and frontend

set -e

echo "🚀 Starting VeriWare..."

# Backend
echo "→ Installing backend dependencies..."
cd backend
pip install -r requirements.txt -q
echo "→ Starting FastAPI on :8000..."
uvicorn main:app --host 0.0.0.0 --port 8000 --reload &
BACKEND_PID=$!
cd ..

# Frontend
echo "→ Installing frontend dependencies..."
cd frontend
npm install --silent
echo "→ Starting Vite dev server on :5173..."
npm run dev &
FRONTEND_PID=$!
cd ..

echo ""
echo "✅ VeriWare is running!"
echo "   Frontend → http://localhost:5173"
echo "   Backend  → http://localhost:8000"
echo "   API Docs → http://localhost:8000/docs"
echo ""
echo "   Default admin: admin / admin123"
echo ""
echo "Press Ctrl+C to stop both servers"

trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; echo 'Stopped.'" EXIT
wait
