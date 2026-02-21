# 🧪 Testing the Integration

## Prerequisites

1. **Python backend requirements installed:**

   ```bash
   cd src/app/backend
   pip install -r requirements.txt
   # Should have: fastapi, uvicorn, langchain, etc.
   ```

2. **Environment variables set:**
   Create `.env.local` in the root:
   ```
   PYTHON_BACKEND_URL=http://localhost:8000
   OPENAI_API_KEY=your_openai_key_here
   GEMINI_API_KEY=your_gemini_key_here  # optional
   ```

## Step 1: Start Python Backend

```bash
cd src/app/backend
python server.py
```

Expected output:

```
🚀 Starting API server on http://localhost:8000
INFO:     Uvicorn running on http://0.0.0.0:8000 (Press CTRL+C to quit)
```

Test it works:

```bash
curl -X POST http://localhost:8000/init \
  -H "Content-Type: application/json" \
  -d '{
    "api_key": "sk_...",
    "gemini_api_key": ""
  }'

# Should return:
# {"status": "success", "message": "Agent initialized successfully."}
```

## Step 2: Start Next.js Frontend

In a new terminal:

```bash
npm run dev
```

Expected output:

```
  ▲ Next.js 15.5.12
  - Local:        http://localhost:3000
  ✓ Ready in 1.2s
```

## Step 3: Test the Full Flow

### Option A: Via Browser

1. Open http://localhost:3000
2. Click "Create a world" button
3. Enter a prompt (min 10 characters):
   ```
   "A mysterious enchanted forest where magic flows through ancient trees"
   ```
4. Click "Create World"
5. Wait for generation (should show: "Creating story…" → "Generating your story…")
6. Should redirect to `/world/[worldId]` page
7. See:
   - 3D panorama viewer with demo-pano.jpg
   - Story narrative text
   - Two choice buttons
8. Click a choice button
9. Story should update with new narrative and new choices

### Option B: Via curl (Test API directly)

1. **Test creating a world:**

   ```bash
   curl -X POST http://localhost:3000/api/worlds \
     -H "Content-Type: application/json" \
     -d '{
       "prompt": "A dark castle on a misty mountain",
       "genre": "fantasy",
       "visualStyle": "gothic",
       "worldSize": "castle"
     }'
   ```

   Response should be:

   ```json
   {
     "worldId": "world-1739532000000",
     "state": "ready",
     "initialStory": {
       "narrative": "You approach the dark castle...",
       "choices": [
         { "id": "c1", "text": "Choice 1" },
         { "id": "c2", "text": "Choice 2" }
       ]
     },
     "environment": {
       "location_name": "Dark Castle",
       "environment_prompt": "A dark castle..."
     }
   }
   ```

2. **Get world package:**

   ```bash
   curl -X GET http://localhost:3000/api/worlds/world-1739532000000
   ```

3. **Submit a choice:**
   ```bash
   curl -X POST http://localhost:3000/api/worlds/world-1739532000000/choice \
     -H "Content-Type: application/json" \
     -d '{
       "choiceId": "c1",
       "choiceIndex": 0
     }'
   ```

## Troubleshooting

### Python Backend Not Starting

**Error:** `ModuleNotFoundError: No module named 'fastapi'`

```bash
pip install fastapi uvicorn langchain openai google-generativeai
```

**Error:** `Address already in use`

```bash
# Check if port 8000 is in use:
lsof -i :8000
# Kill the process:
kill -9 <PID>
```

### Frontend Can't Connect to Backend

**Error in browser console:** `Failed to fetch from http://localhost:8000`

1. Make sure Python backend is running
2. Check `PYTHON_BACKEND_URL` in `.env.local`
3. Try accessing directly: http://localhost:8000/status

### Story Generation Stuck

1. Check Python backend logs for errors
2. Verify OpenAI API key is valid
3. Check rate limits haven't been exceeded

### 3D Viewer Not Showing

- Currently uses demo-pano.jpg (included in public/)
- Make sure public folder has the file:
  ```bash
  ls -la public/demo-pano.jpg
  ```

## Expected Behavior

### Creating a World

Timeline:

- **0-2s**: Frontend calls /api/worlds
- **2-5s**: Python backend initializes and calls /start
- **5-10s**: LLM generates story + environment description
- **10s+**: Frontend receives response, redirects to /world/[id]

### Viewing World

- Panorama viewer loads the demo-pano.jpg
- Story text displays generated narrative
- Choice buttons are clickable

### Making Choices

- Click a choice button
- Send POST to /api/worlds/[id]/choice
- Python backend generates continuation
- Frontend updates story + new choices appear
- User can continue indefinitely

## Next Steps (After Testing)

1. **Replace dummy panorama:**
   - Instead of demo-pano.jpg, generate custom panorama from Skybox AI
   - Store URL in database
   - Load dynamic panorama based on story environment

2. **Add 3D assets:**
   - Use environment_prompt to generate 3D models
   - Load into SparkViewer as overlays on panorama

3. **Improve state management:**
   - Store world state in database
   - Track scene history
   - Enable save/load

4. **Add real-time updates:**
   - Use WebSockets for live generation progress
   - Stream story text as it's generated

## Quick Debug Checklist

- [ ] Python backend running on :8000?
- [ ] Next.js running on :3000?
- [ ] .env.local has OPENAI_API_KEY?
- [ ] Can you POST to /api/worlds directly with curl?
- [ ] Can you see logs in Python console?
- [ ] Can you see logs in browser DevTools Network tab?
- [ ] Is demo-pano.jpg in public folder?
- [ ] Any CORS errors in browser console?

Good luck! 🚀
