#!/bin/bash
# Quick Reference Commands

# ====================================
# STARTING EVERYTHING
# ====================================

# Terminal 1: Python Backend
echo "Starting Python Backend..."
cd src/app/backend
python server.py
# Runs on http://localhost:8000

# Terminal 2: Next.js Frontend  
echo "Starting Next.js Frontend..."
npm run dev
# Runs on http://localhost:3000

# ====================================
# TESTING VIA CURL
# ====================================

# 1. Initialize Python backend
curl -X POST http://localhost:8000/init \
  -H "Content-Type: application/json" \
  -d '{
    "api_key": "sk_your_key_here",
    "gemini_api_key": ""
  }'

# 2. Create a world (via Next.js API bridge)
curl -X POST http://localhost:3000/api/worlds \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "A dark castle on a misty mountain at midnight",
    "genre": "gothic",
    "visualStyle": "realistic",
    "worldSize": "castle"
  }'

# Response will include worldId like: "world-1739532000000"

# 3. Get world package (3D data)
curl -X GET http://localhost:3000/api/worlds/world-1739532000000

# 4. Make a choice (replace choice-index with 0 or 1)
curl -X POST http://localhost:3000/api/worlds/world-1739532000000/choice \
  -H "Content-Type: application/json" \
  -d '{
    "choiceId": "c1",
    "choiceIndex": 0
  }'

# 5. Get status
curl -X GET http://localhost:3000/api/worlds/world-1739532000000/status

# ====================================
# DEBUGGING
# ====================================

# Check if Python backend is running
curl -X GET http://localhost:8000/status

# Check if Next.js is running
curl -X GET http://localhost:3000

# Kill process on port 8000 (Python)
lsof -i :8000
kill -9 <PID>

# Kill process on port 3000 (Node)
lsof -i :3000
kill -9 <PID>

# View Python server logs in real-time
cd src/app/backend && python server.py 2>&1 | tail -f

# View Next.js logs
npm run dev 2>&1 | tail -f

# ====================================
# ENVIRONMENT SETUP
# ====================================

# Create .env.local in root directory
cat > .env.local << 'EOF'
PYTHON_BACKEND_URL=http://localhost:8000
OPENAI_API_KEY=sk_your_openai_key
GEMINI_API_KEY=your_gemini_key
EOF

# Install Python dependencies
cd src/app/backend
pip install fastapi uvicorn langchain openai google-generativeai pydantic

# Install Node dependencies
cd ../../..
npm install

# ====================================
# BUILD FOR PRODUCTION
# ====================================

# Build Next.js
npm run build

# Run production build
npm run start

# ====================================
# FILE LOCATIONS
# ====================================

# API Routes (Frontend ↔ Backend Bridge)
# src/app/api/worlds/route.ts                  - Create world
# src/app/api/worlds/[worldId]/choice/route.ts - Make choice
# src/app/api/worlds/[worldId]/status/route.ts - Check status
# src/app/api/worlds/[worldId]/package/route.ts - Get 3D data

# Python Backend
# src/app/backend/server.py                    - Main API server

# Documentation
# INTEGRATION_GUIDE.md    - Full architecture
# TESTING_GUIDE.md        - Test procedures
# CONNECTION_DIAGRAM.txt  - Visual flow
# SETUP_COMPLETE.md       - This summary

# ====================================
# COMMON ISSUES & FIXES
# ====================================

# Issue: "Cannot find module 'fastapi'"
# Fix: pip install fastapi uvicorn

# Issue: "Address already in use :8000"
# Fix: lsof -i :8000 && kill -9 <PID>

# Issue: "OPENAI_API_KEY not defined"
# Fix: Add to .env.local

# Issue: Frontend can't connect to backend
# Fix: Verify PYTHON_BACKEND_URL in .env.local, check if backend is running

# Issue: Story not generating
# Fix: Check Python server logs, verify API keys, check rate limits

# ====================================
# WORKFLOW
# ====================================

# 1. Start both servers
# 2. Open http://localhost:3000
# 3. Click "Create a world"
# 4. Enter prompt (min 10 chars)
# 5. Click "Create World"
# 6. Wait for generation
# 7. View 3D world
# 8. Click choices to continue story
# 9. Repeat step 8 indefinitely

# ====================================
# API ENDPOINTS REFERENCE
# ====================================

# PYTHON BACKEND (http://localhost:8000)
# POST   /init                 - Initialize LLM
# POST   /start                - Start new story
# POST   /choose               - Make choice, continue story
# GET    /status               - Get story status
# GET    /env                  - Get environment prompt

# NEXT.JS API BRIDGE (http://localhost:3000/api)
# POST   /worlds               - Create world from prompt
# GET    /worlds/[id]          - Get world package
# GET    /worlds/[id]/status   - Get world status
# POST   /worlds/[id]/choice   - Submit choice

# ====================================
# MONITORING
# ====================================

# Watch Python logs
watch -n 1 'curl -s http://localhost:8000/status | jq'

# Watch Next.js requests
# (Check browser DevTools Network tab)

# ====================================
# QUICK START SCRIPT
# ====================================

#!/bin/bash
# Run this in the project root to start everything

# Terminal 1
tmux new-session -d -s backend 'cd src/app/backend && python server.py'

# Terminal 2
tmux new-window -t backend 'npm run dev'

# Open browser
open http://localhost:3000

# ====================================
# NEXT STEPS
# ====================================

# 1. Test the integration works
# 2. Verify story generation is good
# 3. Replace demo-pano.jpg with Skybox AI generated panorama
# 4. Add 3D assets to viewer
# 5. Add database to persist stories
# 6. Deploy to production
