#!/usr/bin/env bash
# Build script for Render deployment
# This builds the frontend and copies it into the backend's public folder

set -e

echo "=== Installing backend dependencies ==="
cd backend
npm install

echo "=== Installing frontend dependencies ==="
cd ../frontend
npm install

echo "=== Building frontend ==="
npm run build

echo "=== Copying frontend build to backend/public ==="
rm -rf ../backend/public
cp -r dist ../backend/public

echo "=== Build complete ==="
