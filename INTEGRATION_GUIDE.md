# 🔗 Frontend-Backend Integration Guide

## Architecture Overview

```
┌─────────────────┐
│   Next.js Frontend
│   (React)       │
└────────┬────────┘
         │
         ├─ User enters prompt in PromptComposer
         │
         ├─ Calls POST /api/worlds
         │
         └─────────────┐
                       │
                   ┌───▼────────────────┐
                   │  Next.js API Routes
                   │  (/app/api/worlds/*)
                   │  Bridge layer
                   └───┬────────────────┘
                       │
                       └─ HTTP calls
                           │
                       ┌───▼──────────────────┐
                       │ Python Backend
                       │ (FastAPI)
                       │ :8000
                       │
                       │ /init - Initialize LLM
                       │ /start - Begin story
                       │ /choose - Make choice
                       │ /status - Get status
                       │ /env - Get environment
                       └──────────────────────┘
```

## How It Works (Simple Flow)

### 1️⃣ User Creates World

```typescript
// Frontend: User types prompt and clicks "Create World"
POST /api/worlds
{
  prompt: "A mysterious tavern in a fantasy world",
  genre: "fantasy",
  visualStyle: "realistic",
  worldSize: "room"
}

// Next.js API Route (src/app/api/worlds/route.ts):
// 1. Initialize Python backend at :8000
// 2. Call POST /start with the premise
// 3. Return world ID + initial story

// Response:
{
  worldId: "world-1739532000000",
  state: "ready",
  initialStory: {
    narrative: "You push open the heavy oak door...",
    choices: [
      { id: "c1", text: "Approach the hooded figure" },
      { id: "c2", text: "Order a drink" }
    ]
  },
  environment: {
    location_name: "The Gilded Flagon Tavern",
    environment_prompt: "A mysterious tavern...",
    since_scene: 0
  }
}
```

### 2️⃣ Frontend Redirects to World Viewer

```typescript
// PromptComposer receives worldId and redirects
router.push(`/world/${worldId}`);

// User sees:
// - 3D Panorama viewer (demo-pano.jpg for now)
// - Story text below
// - Two choice buttons
```

### 3️⃣ User Makes a Choice

```typescript
// Frontend: User clicks a choice button
POST /api/worlds/[worldId]/choice
{
  choiceId: "c1",
  choiceIndex: 0  // 0 or 1
}

// Next.js API Route (src/app/api/worlds/[worldId]/choice/route.ts):
// 1. Call POST /choose with choice index
// 2. Parse Python backend response
// 3. Return next story segment

// Response:
{
  narrativeDelta: [
    { type: "narration", text: "You approach the hooded figure..." }
  ],
  nextChoices: [
    { id: "c5", text: "\"Who are you?\"" },
    { id: "c6", text: "\"What do you mean?\"" }
  ],
  sceneDelta: { ... }
}
```

### 4️⃣ Story Continues

- Frontend updates story text and choices
- User can keep making choices indefinitely
- Python backend generates branching narratives

## API Endpoints Created

### POST /api/worlds

**Create a new world/story**

- Input: `{ prompt, genre, visualStyle, worldSize, images }`
- Output: `{ worldId, state, initialStory, environment }`

### GET /api/worlds/[worldId]

**Get world package (3D scene data)**

- Output: `{ worldId, skybox, sceneSpecUrl, environment3d, initialStory }`

### GET /api/worlds/[worldId]/status

**Get generation status**

- Output: `{ state, steps, logs }`

### POST /api/worlds/[worldId]/choice

**Submit a choice and get continuation**

- Input: `{ choiceId, choiceIndex }`
- Output: `{ narrativeDelta, nextChoices, sceneDelta }`

## Python Backend (server.py) Endpoints

Your server.py already has these endpoints:

| Endpoint  | Method | Purpose                        |
| --------- | ------ | ------------------------------ |
| `/init`   | POST   | Initialize LLM and agents      |
| `/start`  | POST   | Start a new story with premise |
| `/choose` | POST   | Advance story with choice      |
| `/status` | GET    | Get current story state        |
| `/env`    | GET    | Get 3D environment prompt      |

## 🚀 To Run Everything

### Terminal 1: Python Backend

```bash
cd src/app/backend
python -m pip install -r requirements.txt  # if not done yet
python server.py
# Runs at http://localhost:8000
```

### Terminal 2: Next.js Frontend

```bash
npm run dev
# Runs at http://localhost:3000
```

## Environment Variables Needed

In `.env.local`:

```
PYTHON_BACKEND_URL=http://localhost:8000
OPENAI_API_KEY=sk_...
GEMINI_API_KEY=...  # Optional, for RAG
```

## 3D Scene Display

For now:

- **Skybox**: Uses demo-pano.jpg (the equirectangular panorama)
- **Viewer**: SparkViewer component displays it as 360° panorama
- **Next Step**: Replace with actual Skybox AI generated panorama

The environment_prompt from server.py can be used later to generate custom 3D panoramas.

## Testing

1. Go to http://localhost:3000
2. Click "Create a world"
3. Enter a prompt (e.g., "A mystical forest at twilight")
4. Watch it generate!
5. Click choices to continue the story
6. View the 3D world in the viewer

---

**Flow Summary:**

```
User Prompt → Frontend → /api/worlds → Python Backend (/start)
  → Story Generated → Frontend shows at /world/[id]
  → User clicks choice → /api/worlds/[id]/choice
  → Python Backend (/choose) → Story Continues
```
