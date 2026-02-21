# Social Simulation Platform — Implementation Plan

## 1. Codebase Analysis

### What Exists
| Aspect | Detail |
|--------|--------|
| **Framework** | Next.js 16.1.6 with App Router (`src/app/`) |
| **React** | 19.2.3 |
| **Styling** | Tailwind CSS v4 via `@tailwindcss/postcss` |
| **TypeScript** | Strict mode, path alias `@/*` → `./src/*` |
| **Fonts** | Geist Sans (`--font-geist-sans`) + Geist Mono (`--font-geist-mono`) |
| **Existing pages** | `src/app/page.tsx` (default starter), `src/app/layout.tsx` |
| **Backend** | `src/app/backend/server.py` & `app.py` — empty stubs (teammate's domain) |
| **CSS vars** | `--background`, `--foreground` with dark mode via `prefers-color-scheme` |

### Conventions to Follow
- App Router file-based routing (`src/app/<route>/page.tsx`)
- Tailwind utility classes for all styling
- TypeScript strict, `.tsx` for components, `.ts` for logic
- Import alias: `@/` maps to `./src/`
- No state management library installed — will use React Context + `useReducer`

### Where New Files Go
- **Pages/Routes**: `src/app/<route>/page.tsx`
- **API Routes**: `src/app/api/<route>/route.ts`
- **Components**: `src/components/` (new directory)
- **Lib/Utils**: `src/lib/` (new directory)
- **Types**: `src/types/` (new directory)
- **Hooks**: `src/hooks/` (new directory)
- **Demo data**: `src/data/` (new directory)

---

## 2. File List

### Types (`src/types/`)

| File | Purpose |
|------|---------|
| `src/types/scenario.ts` | `Scenario`, `Character`, `Setting`, `Objective`, `SuccessCriteria` interfaces |
| `src/types/world-state.ts` | `WorldState`, `InteractionEvent`, `TrustDataPoint`, `CharacterState` interfaces |
| `src/types/responses.ts` | `CharacterResponse`, `CharacterReaction`, `ScenarioGenerationResult`, `DebriefData`, `CoachFeedback` interfaces |

### Gemini API Layer (`src/lib/`)

| File | Purpose |
|------|---------|
| `src/lib/gemini-client.ts` | Low-level Gemini API wrapper: `callGemini()`, `streamGemini()`, retry logic (2s/4s/8s on 429), JSON response sanitization (strip markdown fences), safe `parseGeminiJSON()` |
| `src/lib/gemini-prompts.ts` | All prompt templates: scenario generation, character interaction, character reaction, debrief analysis. Each returns a fully-built prompt string |
| `src/lib/response-parser.ts` | Validates and coerces Gemini JSON responses into typed objects. Fallback defaults for every field so the UI never crashes |

### Agent Engine (`src/lib/`)

| File | Purpose |
|------|---------|
| `src/lib/scenario-generator.ts` | Takes user's natural language input → calls Gemini → returns a full `Scenario` object with characters, setting, objectives |
| `src/lib/character-agent.ts` | Core engine: `getCharacterResponse(character, worldState, userMessage)` → builds system prompt from character config + world state → calls Gemini → returns `CharacterResponse` |
| `src/lib/reaction-engine.ts` | After a primary character responds, generates brief reactions from other characters. Sequential calls (not parallel) to stay under rate limits |
| `src/lib/world-state-manager.ts` | Pure functions: `createInitialWorldState()`, `applyInteraction()`, `applyReaction()`, `checkEndConditions()`. Manages trust updates, event log, discovered info |
| `src/lib/debrief-analyzer.ts` | Takes full interaction transcript → calls Gemini → returns `DebriefData` with score, trust chart data, key moments, missed opportunities, coach tips |
| `src/lib/api-queue.ts` | Request queue to respect Gemini rate limits (15 req/min). Queues calls, spaces them ~4s apart when busy, exposes `enqueue()` returning a Promise |

### Demo Data (`src/data/`)

| File | Purpose |
|------|---------|
| `src/data/demo-scenario.ts` | Hardcoded "Coffee Shop First Date" scenario with 2 characters (Alex: shy art lover, Jordan: outgoing but guarded). Works without API key |
| `src/data/demo-responses.ts` | Pre-scripted response maps for demo mode. Given common user inputs, returns realistic `CharacterResponse` objects. Falls back to generic responses for unmatched inputs |

### API Routes (`src/app/api/`)

| File | Purpose |
|------|---------|
| `src/app/api/scenario/generate/route.ts` | POST: accepts `{ prompt: string }` → calls scenario generator → returns `Scenario` JSON |
| `src/app/api/interaction/send/route.ts` | POST: accepts `{ characterId, message, worldState }` → calls character agent → calls reaction engine → returns `{ response, reactions, updatedWorldState }` |
| `src/app/api/debrief/analyze/route.ts` | POST: accepts `{ scenario, events, worldState }` → calls debrief analyzer → returns `DebriefData` |

### React Hooks (`src/hooks/`)

| File | Purpose |
|------|---------|
| `src/hooks/use-simulation.ts` | Main orchestrator hook. Manages: current scenario, world state, interaction history, loading states. Exposes: `generateScenario()`, `sendMessage()`, `endScene()`, `startDebrief()`. Handles demo mode detection |
| `src/hooks/use-demo-mode.ts` | Detects if API key is available. If not, routes all calls through demo data instead of API routes |

### UI Components (`src/components/`)

| File | Purpose |
|------|---------|
| `src/components/scenario-input.tsx` | Text input + submit button for describing a scenario. Shows loading state during generation. Has "Try Demo" button for demo mode |
| `src/components/character-preview.tsx` | Card showing a generated character's name, personality summary, trust level. Used in the preview step before starting |
| `src/components/scenario-preview.tsx` | Shows generated scenario: setting description, character cards, objectives. "Start Simulation" and "Regenerate" buttons |
| `src/components/simulation-view.tsx` | Main interaction screen. Chat-like layout: message history, character responses with emotion/action annotations, trust bars, thought bubbles |
| `src/components/character-panel.tsx` | Side panel for a single character: avatar placeholder, name, current emotion, trust bar (animated), current action/body language |
| `src/components/message-bubble.tsx` | Single message in the chat: user messages styled differently from character responses. Character messages show spoken text + optional thought insight + action description |
| `src/components/trust-bar.tsx` | Animated horizontal bar (0-100) with color gradient (red → yellow → green). Shows delta on change (+5, -10) |
| `src/components/thought-bubble.tsx` | Subtle, italicized insight showing character's internal monologue. Fades in after the spoken response |
| `src/components/chat-input.tsx` | Message input with character selector dropdown (talk to specific character or "everyone"). Send button |
| `src/components/debrief-screen.tsx` | Post-simulation screen: overall score, trust chart, key moments timeline, missed opportunities, coach feedback, "Try Again" / "New Scenario" buttons |
| `src/components/trust-chart.tsx` | Simple SVG line chart showing trust progression over time for each character. Color-coded lines |
| `src/components/loading-dots.tsx` | Animated "..." typing indicator shown while waiting for Gemini responses |

### Pages (`src/app/`)

| File | Purpose |
|------|---------|
| `src/app/simulate/page.tsx` | Main simulation page. Uses `useSimulation` hook. Renders scenario input → preview → simulation → debrief flow based on current phase state |

---

## 3. Integration Points

### How new code connects to existing codebase

1. **Entry point**: Users navigate to `/simulate` — this is a new route, no existing files modified
2. **Layout**: `src/app/simulate/page.tsx` inherits the existing `layout.tsx` (Geist fonts, global CSS)
3. **Styling**: All components use Tailwind classes consistent with the existing `globals.css` theme variables (`--background`, `--foreground`)
4. **Navigation**: The existing `page.tsx` (home page) is NOT modified. Teammates can add a link to `/simulate` from the home page when ready
5. **API routes**: Next.js App Router API routes at `src/app/api/` — these use the `GEMINI_API_KEY` from `.env.local` (server-side only, never exposed to client)
6. **Backend Python stubs**: My code does NOT touch the Python files. The API routes are independent Next.js server functions. If the team later wants Python backends, the API routes can proxy to them

### Props/Interface contracts

The simulation system exports a clean hook interface:

```typescript
// Any UI (3D, 2D, or otherwise) can consume this hook:
const {
  phase,           // 'input' | 'preview' | 'simulation' | 'debrief'
  scenario,        // Scenario | null
  worldState,      // WorldState | null
  isLoading,       // boolean
  error,           // string | null
  generateScenario,  // (prompt: string) => Promise<void>
  startSimulation,   // () => void
  sendMessage,       // (characterId: string | 'all', message: string) => Promise<void>
  endScene,          // () => void
  debriefData,       // DebriefData | null
  startDebrief,      // () => Promise<void>
  resetToInput,      // () => void
  isDemoMode,        // boolean
} = useSimulation();
```

---

## 4. Data Flow Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                        USER INTERFACE                               │
│  ScenarioInput → ScenarioPreview → SimulationView → DebriefScreen  │
└──────┬──────────────────┬───────────────────┬──────────────┬────────┘
       │                  │                   │              │
       ▼                  ▼                   ▼              ▼
┌──────────────┐  ┌──────────────┐  ┌─────────────────┐  ┌──────────┐
│ useSimulation │  │ useSimulation │  │  useSimulation   │  │useSimu.. │
│ .generate     │  │ .startSim    │  │  .sendMessage    │  │.debrief  │
│ Scenario()    │  │ ulation()    │  │  (charId, msg)   │  │          │
└──────┬────────┘  └──────┬───────┘  └────────┬─────────┘  └─────┬────┘
       │                  │                   │                   │
       ▼                  ▼                   ▼                   ▼
┌──────────────┐  ┌──────────────┐  ┌─────────────────┐  ┌───────────┐
│ POST /api/   │  │ Create       │  │ POST /api/       │  │ POST /api/│
│ scenario/    │  │ Initial      │  │ interaction/     │  │ debrief/  │
│ generate     │  │ WorldState   │  │ send             │  │ analyze   │
└──────┬────────┘  └──────────────┘  └────────┬─────────┘  └─────┬────┘
       │                                      │                   │
       ▼                                      ▼                   ▼
┌──────────────┐                   ┌─────────────────────┐ ┌───────────┐
│ scenario-    │                   │ character-agent.ts   │ │ debrief-  │
│ generator.ts │                   │ (primary response)   │ │ analyzer  │
│              │                   └────────┬─────────────┘ │ .ts       │
└──────┬────────┘                           │               └─────┬────┘
       │                                    ▼                     │
       │                          ┌─────────────────────┐         │
       │                          │ reaction-engine.ts   │         │
       │                          │ (other chars react)  │         │
       │                          └────────┬─────────────┘         │
       │                                   │                      │
       ▼                                   ▼                      ▼
┌─────────────────────────────────────────────────────────────────────┐
│                         api-queue.ts                                │
│              (rate-limited queue, 15 req/min max)                   │
└──────────────────────────────┬──────────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────────────┐
│                      gemini-client.ts                               │
│  callGemini(prompt) → fetch() → strip fences → JSON.parse → typed  │
│  Retry: 2s → 4s → 8s on 429                                       │
│  Endpoint: generativelanguage.googleapis.com/v1beta/models/        │
│            gemini-2.0-flash:generateContent                        │
└──────────────────────────────┬──────────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────────────┐
│                    world-state-manager.ts                           │
│  applyInteraction() → update trust, log event, check end conditions│
│  Pure functions, no side effects                                   │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 5. TypeScript Interfaces

```typescript
// ─── src/types/scenario.ts ───

export interface Character {
  id: string;
  name: string;
  age: number;
  personality: string;          // 2-3 sentence summary
  communicationStyle: string;   // e.g., "formal and measured" or "bubbly and uses slang"
  backstory: string;            // brief background
  interests: string[];
  secrets: string[];            // things they won't reveal unless trust is high
  dealbreakers: string[];       // user behaviors that tank trust
  warmupTriggers: string[];     // user behaviors that boost trust
  initialTrust: number;         // 0-100, starting trust level
  initialMood: string;          // e.g., "nervous", "confident", "skeptical"
}

export interface Setting {
  name: string;                 // e.g., "Coffee Shop"
  description: string;         // atmospheric description
  timeOfDay: string;
  ambiance: string;            // sounds, smells, vibe
}

export interface Objective {
  description: string;
  successCriteria: string[];   // conditions for success
  failureCriteria: string[];   // conditions for failure
}

export interface Scenario {
  id: string;
  title: string;
  setting: Setting;
  characters: Character[];
  objectives: Objective;
  contextForUser: string;      // brief setup shown to user before starting
}

// ─── src/types/world-state.ts ───

export interface CharacterState {
  characterId: string;
  trust: number;               // 0-100
  mood: string;
  discoveredSecrets: string[];
  wantsToLeave: boolean;
}

export interface InteractionEvent {
  id: string;
  timestamp: number;
  type: 'user_message' | 'character_response' | 'character_reaction' | 'scene_event';
  characterId?: string;
  targetCharacterId?: string;  // who the user was talking to
  userMessage?: string;
  response?: CharacterResponse;
  reaction?: CharacterReaction;
}

export interface TrustDataPoint {
  eventIndex: number;
  characterId: string;
  trust: number;
  delta: number;
  reason: string;              // brief explanation of why trust changed
}

export interface WorldState {
  scenarioId: string;
  characterStates: CharacterState[];
  events: InteractionEvent[];
  trustHistory: TrustDataPoint[];
  discoveredInfo: string[];    // things revealed during the scene
  isEnded: boolean;
  endReason?: 'success' | 'failure' | 'user_ended' | 'character_left';
  turnCount: number;
}

// ─── src/types/responses.ts ───

export interface CharacterResponse {
  says: string;                // spoken dialogue, 1-3 sentences max
  thinks: string;              // internal monologue (shown as insight)
  emotion: string;             // current emotion label
  trustDelta: number;          // how much trust changed (-20 to +20)
  action: string;              // body language / physical action
  wantsToLeave: boolean;       // if true, character may exit scene
}

export interface CharacterReaction {
  characterId: string;
  says?: string;               // optional brief spoken reaction
  action: string;              // body language reaction
  emotion: string;
  trustDelta: number;
}

export interface KeyMoment {
  eventIndex: number;
  description: string;         // "When you asked about their art..."
  impact: string;              // "Trust jumped +20"
  sentiment: 'positive' | 'negative' | 'neutral';
}

export interface DebriefData {
  overallScore: number;        // 0-100
  trustProgression: TrustDataPoint[];
  keyMoments: KeyMoment[];
  missedOpportunities: string[];
  coachFeedback: string[];     // 3-4 actionable tips
  summary: string;             // 2-3 sentence overall summary
}
```

---

## 6. Gemini Prompt Templates

### 6a. Scenario Generation

```
You are a social scenario designer. Given the user's description, generate a complete social simulation scenario.

User's request: "${userInput}"

Generate a JSON object with this EXACT structure:
{
  "id": "<unique-id>",
  "title": "<short catchy title>",
  "setting": {
    "name": "<location name>",
    "description": "<2-3 sentences describing the place>",
    "timeOfDay": "<morning/afternoon/evening/night>",
    "ambiance": "<sounds, smells, atmosphere>"
  },
  "characters": [
    {
      "id": "<unique-id>",
      "name": "<realistic name>",
      "age": <number>,
      "personality": "<2-3 sentence personality description>",
      "communicationStyle": "<how they talk>",
      "backstory": "<brief background>",
      "interests": ["<interest1>", "<interest2>", "<interest3>"],
      "secrets": ["<thing they won't reveal unless trust is high>"],
      "dealbreakers": ["<user behavior that tanks trust>"],
      "warmupTriggers": ["<user behavior that boosts trust>"],
      "initialTrust": <30-60>,
      "initialMood": "<starting emotional state>"
    }
  ],
  "objectives": {
    "description": "<what the user should try to achieve>",
    "successCriteria": ["<condition1>", "<condition2>"],
    "failureCriteria": ["<condition1>", "<condition2>"]
  },
  "contextForUser": "<2-3 sentences setting the scene for the user, written in second person>"
}

Rules:
- Generate 1-4 characters based on what makes sense for the scenario
- Each character must feel distinct with different personalities
- Trust starts between 30-60 (not too low, not too high)
- Secrets should be interesting but realistic
- Dealbreakers and warmup triggers should be specific and actionable
- Keep the scenario grounded and realistic

Return ONLY valid JSON, no markdown, no code blocks.
```

### 6b. Character Interaction

```
You are ${character.name}, a ${character.age}-year-old with the following traits:

PERSONALITY: ${character.personality}
COMMUNICATION STYLE: ${character.communicationStyle}
BACKSTORY: ${character.backstory}
INTERESTS: ${character.interests.join(', ')}
CURRENT MOOD: ${currentState.mood}
CURRENT TRUST LEVEL: ${currentState.trust}/100

${currentState.trust < 30 ? 'You are very GUARDED. Keep responses short and deflective. Do not share personal details.' : ''}
${currentState.trust >= 30 && currentState.trust < 60 ? 'You are WARMING UP but still cautious. You can be friendly but avoid deep personal topics.' : ''}
${currentState.trust >= 60 && currentState.trust < 80 ? 'You feel COMFORTABLE. You can share more openly and show genuine interest.' : ''}
${currentState.trust >= 80 ? 'You feel very CONNECTED. You can be vulnerable, share secrets, and speak from the heart.' : ''}

SECRETS (only reveal if trust > 75): ${character.secrets.join('; ')}
DEALBREAKERS (decrease trust significantly): ${character.dealbreakers.join('; ')}
WARMUP TRIGGERS (increase trust): ${character.warmupTriggers.join('; ')}

SCENE CONTEXT:
Setting: ${scenario.setting.name} - ${scenario.setting.description}
What has happened so far:
${recentEventsText}

The user just said: "${userMessage}"
${targetedAtYou ? 'They are speaking directly to you.' : 'They said this to the group.'}

Respond as ${character.name}. Generate a JSON object:
{
  "says": "<your spoken response, 1-3 sentences max, in character>",
  "thinks": "<your private internal thought about this interaction, 1 sentence>",
  "emotion": "<one word: happy, nervous, annoyed, curious, amused, hurt, excited, suspicious, warm, uncomfortable>",
  "trustDelta": <number from -20 to 20, how this interaction changes your trust>,
  "action": "<brief body language description, e.g., 'leans forward with interest' or 'crosses arms'>",
  "wantsToLeave": <true/false, true only if a dealbreaker was hit or trust drops below 10>
}

Rules:
- Keep "says" SHORT (1-3 sentences). This is conversation, not a monologue
- trustDelta should be small (-5 to +5) for normal exchanges, bigger (-10 to -20 or +10 to +20) only for significant moments
- "thinks" reveals your true feelings — it can differ from what you say
- Match your communication style consistently
- If the user hits a warmup trigger, trustDelta should be positive
- If the user hits a dealbreaker, trustDelta should be strongly negative
- "wantsToLeave" is true ONLY in extreme cases

Return ONLY valid JSON, no markdown, no code blocks.
```

### 6c. Character Reaction

```
You are ${character.name}. You just witnessed this exchange:

${speakingCharacter.name} was asked: "${userMessage}"
${speakingCharacter.name} responded: "${primaryResponse.says}"
${speakingCharacter.name}'s body language: ${primaryResponse.action}

Your personality: ${character.personality}
Your current mood: ${currentState.mood}
Your trust toward the user: ${currentState.trust}/100

Generate a brief reaction as JSON:
{
  "characterId": "${character.id}",
  "says": "<optional brief comment, or null if you stay silent>",
  "action": "<body language reaction, e.g., 'raises an eyebrow' or 'nods slowly'>",
  "emotion": "<one word emotion>",
  "trustDelta": <-5 to 5, small adjustment based on what you observed>
}

Rules:
- Most reactions should be NON-VERBAL (action only, says: null)
- Only speak if the moment is remarkable or directly involves you
- Keep "says" to 1 short sentence max if you do speak
- trustDelta should be small (-5 to +5), this is indirect observation

Return ONLY valid JSON, no markdown, no code blocks.
```

### 6d. Debrief Analysis

```
You are a social skills coach analyzing a conversation. Review this transcript and provide feedback.

SCENARIO: ${scenario.title}
SETTING: ${scenario.setting.description}
OBJECTIVE: ${scenario.objectives.description}

CHARACTERS:
${characters.map(c => `- ${c.name}: ${c.personality}`).join('\n')}

FULL TRANSCRIPT:
${transcript}

FINAL TRUST LEVELS:
${trustLevels}

Generate a JSON analysis:
{
  "overallScore": <0-100, based on how well the user achieved the objective and built relationships>,
  "keyMoments": [
    {
      "eventIndex": <index in transcript>,
      "description": "<what happened, written to the user in second person>",
      "impact": "<e.g., 'Trust with Alex jumped +15'>",
      "sentiment": "<positive/negative/neutral>"
    }
  ],
  "missedOpportunities": [
    "<something the user could have said or done, phrased as advice>"
  ],
  "coachFeedback": [
    "<actionable tip 1>",
    "<actionable tip 2>",
    "<actionable tip 3>"
  ],
  "summary": "<2-3 sentence overall assessment>"
}

Rules:
- Be encouraging but honest
- keyMoments should include both positive and negative moments (3-6 total)
- missedOpportunities should be specific and actionable (2-4 total)
- coachFeedback should be practical social skills advice (3-4 tips)
- Score 70+ means the user did well, 50-69 is okay, below 50 needs improvement

Return ONLY valid JSON, no markdown, no code blocks.
```

---

## 7. Build Order

Priority: **what makes the demo work first**

### Phase 1: Foundation (build first)
1. `src/types/scenario.ts` — all type definitions
2. `src/types/world-state.ts` — world state types
3. `src/types/responses.ts` — response types
4. `src/lib/gemini-client.ts` — API wrapper with retry + JSON parsing
5. `src/lib/api-queue.ts` — rate limiter

### Phase 2: Demo Mode (ensures we have a working demo even without API)
6. `src/data/demo-scenario.ts` — hardcoded coffee shop scenario
7. `src/data/demo-responses.ts` — pre-scripted responses

### Phase 3: Core Engine
8. `src/lib/gemini-prompts.ts` — all prompt templates
9. `src/lib/response-parser.ts` — safe response parsing
10. `src/lib/scenario-generator.ts` — scenario from user input
11. `src/lib/character-agent.ts` — character response generation
12. `src/lib/reaction-engine.ts` — multi-character reactions
13. `src/lib/world-state-manager.ts` — state management
14. `src/lib/debrief-analyzer.ts` — post-game analysis

### Phase 4: API Routes
15. `src/app/api/scenario/generate/route.ts`
16. `src/app/api/interaction/send/route.ts`
17. `src/app/api/debrief/analyze/route.ts`

### Phase 5: Hooks
18. `src/hooks/use-demo-mode.ts`
19. `src/hooks/use-simulation.ts`

### Phase 6: UI Components (build in order of the user flow)
20. `src/components/loading-dots.tsx` — used everywhere
21. `src/components/trust-bar.tsx` — used in multiple views
22. `src/components/scenario-input.tsx` — first screen
23. `src/components/character-preview.tsx` — preview step
24. `src/components/scenario-preview.tsx` — preview step
25. `src/components/thought-bubble.tsx` — simulation
26. `src/components/message-bubble.tsx` — simulation
27. `src/components/character-panel.tsx` — simulation
28. `src/components/chat-input.tsx` — simulation
29. `src/components/simulation-view.tsx` — main simulation
30. `src/components/trust-chart.tsx` — debrief
31. `src/components/debrief-screen.tsx` — debrief

### Phase 7: Main Page
32. `src/app/simulate/page.tsx` — ties it all together

---

## 8. Demo Mode

### Hardcoded Scenario: "Coffee Shop First Date"

**Setting**: A cozy independent coffee shop called "The Grind" on a rainy evening. Jazz plays softly, the air smells like fresh espresso, warm lighting from Edison bulbs.

**Characters**:

1. **Alex Chen** (age 26)
   - Personality: Shy, thoughtful, passionate about art but insecure about it. Tends to deflect compliments. Secretly hopes the date goes well but is bracing for disappointment.
   - Communication style: Quiet, uses short sentences when nervous, opens up with longer thoughtful responses as trust grows.
   - Interests: watercolor painting, indie films, museum visits, baking
   - Secrets: Recently quit a corporate job to pursue art full-time, terrified it was a mistake
   - Dealbreakers: Being dismissive of art as a career, checking phone during conversation, talking only about money/status
   - Warmup triggers: Genuine curiosity about their art, sharing a vulnerability, noticing small details about them
   - Initial trust: 35, Initial mood: nervous

2. **Jordan (the barista)** (age 23) — optional NPC
   - Personality: Friendly, observant, a bit nosy. Has seen a lot of first dates at this coffee shop. Drops occasional commentary.
   - Communication style: Casual, warm, makes small talk while making drinks
   - Interests: people-watching, latte art, true crime podcasts
   - Secrets: Has a crush on one of the regulars
   - Initial trust: 50, Initial mood: cheerful

**Demo Response Strategy**:
- Map common user input patterns to pre-built responses
- Categories: greeting, compliment, question about interests, question about work, vulnerability share, dismissive remark, phone-related, generic
- Each category has 2-3 response variants to feel less scripted
- If no pattern matches, return a generic curious/interested response

---

## 9. Environment Setup

The project needs a `.env.local` file (already gitignored via `.env*` pattern):

```
GEMINI_API_KEY=your_key_here
```

No additional npm packages are required. The entire system uses:
- Native `fetch()` for API calls (available in Next.js server runtime)
- React 19 built-in hooks (`useState`, `useReducer`, `useCallback`, `useRef`)
- Tailwind CSS for styling
- SVG for the trust chart (no charting library needed)

---

## 10. Rate Limit Strategy

Gemini free tier: **15 requests/minute**

Worst case per user turn (4 characters): 1 primary response + 3 reactions = 4 calls

Strategy:
1. Primary character response: immediate call
2. Reactions: sequential with 200ms spacing (not parallel)
3. If queue depth > 10, skip reactions and only do primary responses
4. Show reactions as they arrive (streaming UX)
5. Scenario generation and debrief are single calls, no special handling needed

If a 429 is hit:
- Wait 2s, retry
- If 429 again, wait 4s, retry
- If 429 again, wait 8s, retry
- After 3 retries, return a fallback response and show a soft error to the user
