#!/usr/bin/env bash
# Build script for Render deployment
set -e

echo "=== Installing backend dependencies ==="
cd backend
npm install --production

echo "=== Installing frontend dependencies (including devDeps for build) ==="
cd ../frontend
npm install --include=dev

echo "=== Building frontend ==="
npx vite build

echo "=== Copying frontend build to backend/public ==="
rm -rf ../backend/public
cp -r dist ../backend/public

echo "=== Build complete ==="
