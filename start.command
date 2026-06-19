#!/bin/bash
# MULE CRM — Start Servers
# Double-click this file in Finder to launch

DIR="$(cd "$(dirname "$0")" && pwd)"

echo "🦷 MULE CRM — Starting servers..."
echo ""

# Install backend deps if needed
if [ ! -d "$DIR/backend/node_modules/express" ]; then
  echo "📦 Installing backend dependencies..."
  cd "$DIR/backend" && npm install
fi

# Seed DB if it doesn't exist
if [ ! -f "$DIR/backend/db/mule.db" ]; then
  echo "🌱 Seeding database (50 clinics)..."
  cd "$DIR/backend" && node --experimental-sqlite db/seed.js
fi

# Install frontend deps if needed
if [ ! -d "$DIR/frontend/node_modules/react" ]; then
  echo "📦 Installing frontend dependencies..."
  cd "$DIR/frontend" && npm install
fi

echo ""
echo "🚀 Starting backend on http://localhost:3001"
cd "$DIR/backend"
NODE_OPTIONS=--experimental-sqlite node server.js &
BACKEND_PID=$!

sleep 2

echo "🎨 Starting frontend on http://localhost:5173"
cd "$DIR/frontend"
npm run dev &
FRONTEND_PID=$!

echo ""
echo "✅ Both servers running!"
echo "   App:  http://localhost:5173"
echo "   API:  http://localhost:3001"
echo "   Login: ntegeb@gmail.com / admin123"
echo ""
echo "Press Ctrl+C to stop both servers."

# Open browser
sleep 3
open http://localhost:5173

# Wait and cleanup
trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; echo 'Servers stopped.'" EXIT
wait
