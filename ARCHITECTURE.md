# Histocy Architecture Overview

## System Design

Histocy is a full-stack application for AI-powered historical scene recreation and character interaction.

```
┌─────────────────────────────────────────────────────────────┐
│                    Frontend (React)                         │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  Dashboard       HistoricalScene    ParticleEffects  │  │
│  │  (UI)            (Three.js)         (Three.js)       │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
                          ↕ REST API
┌─────────────────────────────────────────────────────────────┐
│                    Backend (Express)                        │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  Routes & Handlers                                   │  │
│  │  ├─ POST /api/scenes/generate                        │  │
│  │  ├─ POST /api/chat                                   │  │
│  │  ├─ POST /api/chat/stream                            │  │
│  │  └─ POST /api/scenes/generate-video                  │  │
│  └──────────────────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────────────────┐  │
│  │ Middleware Layer                                     │  │
│  │ ├─ Validation     ├─ Rate Limiting                   │  │
│  │ ├─ Error Handler  └─ Request Logging                 │  │
│  └──────────────────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────────────────┐  │
│  │ Service Layer                                        │  │
│  │ ├─ SceneGenerator    ├─ VideoGenerator               │  │
│  │ ├─ CharacterChat     └─ SceneCache                   │  │
│  └──────────────────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────────────────┐  │
│  │ Utilities & Configuration                            │  │
│  │ ├─ Logger          ├─ Validators                      │  │
│  │ ├─ Error Handler   └─ Config                          │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
                          ↕ API Calls
┌─────────────────────────────────────────────────────────────┐
│                Anthropic Claude API                         │
│  Scene Generation  │  Character Chat  │  Response Streaming │
└─────────────────────────────────────────────────────────────┘
```

## Service Layer Architecture

### SceneGenerator Service

**Responsibility**: Transform historical documents into vivid scene descriptions using Claude API.

**Key Methods**:
- `generateScene(input)` - Main scene generation from text
- `generateCharacters(context)` - Generate character descriptions
- `generateDialogue(characters, context)` - Create period-appropriate dialogue
- `generateVisuals(context)` - Generate visual elements and aesthetics

**Flow**:
```
Document Text
    ↓
Claude API Prompt
    ↓
Scene Parsing (JSON extraction + fallback)
    ↓
Scene Object {
  characters, plot, dialogue,
  visualElements, setting, tone
}
    ↓
Cache & Return
```

### CharacterChat Service

**Responsibility**: Enable conversations with historical characters while maintaining context.

**Key Methods**:
- `chat(input)` - Single message exchange
- `chatStream(input, callbacks)` - Real-time streaming response
- `getHistory(sceneId, characterName)` - Retrieve conversation
- `clearHistory(sceneId, characterName)` - Reset conversation

**Architecture**:
```
User Message
    ↓
Build System Prompt (character context)
    ↓
Add Conversation History (last 10 msgs)
    ↓
Claude API Call
    ↓
Parse Metadata (emotion, tone)
    ↓
Store in Memory
    ↓
Return Response
```

**Conversation Memory**:
- In-memory Map structure: `key = "${sceneId}:${characterName}"`
- Limit: 50 messages per conversation
- Automatic cleanup when exceeded

### VideoGenerator Service

**Responsibility**: Queue and manage video rendering of scenes using Remotion.

**Key Methods**:
- `generateVideo(request)` - Queue video render
- `getStatus(videoPath)` - Check render progress
- `cancelGeneration(videoPath)` - Cancel render job

**Configuration**:
```typescript
{
  minDuration: 5,        // 5 seconds
  maxDuration: 300,      // 5 minutes
  defaultFps: 30,
  defaultWidth: 1920,
  defaultHeight: 1080
}
```

### SceneCache Service

**Responsibility**: Cache generated scenes with automatic expiration.

**Features**:
- Time-to-live (TTL) expiration: 1 hour default
- Max cache size: 100 scenes
- Automatic cleanup: Every 10 minutes
- LRU eviction when at capacity

**Operations**:
```
get(sceneId)     → Scene | null
set(sceneId, scene, ttl?)  → void
clear(sceneId)   → void
clearAll()       → void
getStats()       → {size, maxSize, entries[]}
```

## Data Flow Examples

### Scene Generation Flow

```
1. User submits historical text
   ↓
2. Request validation (length, encoding)
   ↓
3. Rate limit check
   ↓
4. Sanitize input
   ↓
5. Call SceneGenerator.generateScene()
   ├─ Build Claude prompt
   ├─ Extract characters (regex)
   ├─ Extract dialogue (quoted text)
   ├─ Extract plot structure
   └─ Extract visual elements
   ↓
6. Cache scene (1 hour TTL)
   ↓
7. Return Scene object (201 Created)
```

### Character Chat Flow

```
1. User sends message
   ↓
2. Validate sceneId, characterName, message
   ↓
3. Check conversation history (in-memory)
   ↓
4. Build system prompt with character context
   ↓
5. Call Claude with full history
   ↓
6. Parse response metadata (emotion)
   ↓
7. Store message pair in memory
   ↓
8. Return response + metadata
```

### Streaming Chat Flow

```
1. Request headers set for SSE
   Content-Type: text/event-stream
   ↓
2. Call characterChat.chatStream()
   ↓
3. For each token from Claude:
   4. Send: data: {"chunk":"token"}\n\n
   ↓
5. After completion:
   6. Send: data: {"complete":true,"metadata":{...}}\n\n
   ↓
7. Close connection
```

## Configuration Management

Centralized configuration in `src/config/index.ts`:

```typescript
config.port              // Server port
config.claude            // Claude API settings
config.sceneGeneration   // Scene gen limits
config.chat              // Chat settings
config.video             // Video generation
config.cache             // Cache settings
config.rateLimit         // Rate limit config
config.corsOrigin        // CORS settings
```

## Error Handling Strategy

```
Express Route
    ↓
Validation Middleware
    ├─ ValidationError → 400
    └─ Pass
    ↓
Rate Limiter
    ├─ RateLimitError → 429
    └─ Pass
    ↓
Service Call
    ├─ App-specific Error
    │  ├─ ExternalServiceError → 502
    │  ├─ NotFoundError → 404
    │  └─ UnauthorizedError → 401
    └─ Success
    ↓
Response Handler
    ├─ Catch errors
    └─ Send JSON response
    ↓
Global Error Handler (catchAsync)
    └─ Format & send error response
```

**Error Classes**:
- `ValidationError` - Input validation failed (400)
- `NotFoundError` - Resource not found (404)
- `UnauthorizedError` - Auth failed (401)
- `RateLimitError` - Rate limit exceeded (429)
- `ExternalServiceError` - Anthropic API error (502)
- `AppError` - Generic error (500)

## Logging Architecture

Structured logging with color-coded levels:

```
Logger
  ├─ DEBUG (cyan)     - Detailed diagnostic
  ├─ INFO (green)     - Normal operations
  ├─ WARN (yellow)    - Potential issues
  └─ ERROR (red)      - Failures

Format: [ISO-Timestamp] [ServiceName] [LEVEL] message
```

**Log Levels Per Service**:
- `API` - Route handlers, request lifecycle
- `SceneGenerator` - Scene generation progress
- `CharacterChat` - Message processing
- `VideoGenerator` - Render job tracking
- `SceneCache` - Cache operations
- `RateLimiter` - Rate limit checks
- `ErrorHandler` - Error handling

## Performance Optimizations

### Caching Strategy
- Scene generation results cached for 1 hour
- LRU eviction when cache exceeds 100 items
- Automatic cleanup every 10 minutes

### Rate Limiting
- 100 requests per minute per IP
- Token bucket algorithm
- Headers: `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`

### Streaming
- SSE for real-time chat responses
- Reduces perceived latency
- Better UX for long-running operations

### Input Limits
- Document text: 10-50,000 characters
- Chat message: 1-2,000 characters
- Conversation history: 50 messages (sliding window)

## Security Considerations

### Input Sanitization
- Remove angle brackets `<>`
- Limit string lengths
- Regex validation for IDs and emails

### Rate Limiting
- Prevents abuse
- Per-IP tracking
- Configurable thresholds

### Error Messages
- Generic production errors (don't leak internals)
- Detailed development errors (for debugging)
- Request IDs for tracking

### CORS Configuration
- Development: localhost:3000, 3001, 5173
- Production: https://histocy.app only

## Scaling Considerations

### Current (In-Memory)
- Single server deployment
- All data lost on restart
- Works for dev/small teams

### Future (Database)
- PostgreSQL for persistent storage
- Redis for distributed caching
- Session management with tokens
- Horizontal scaling with load balancer

### API Gateway Layer
- Kong or similar for:
  - Advanced rate limiting
  - Request transformation
  - Traffic routing
  - Authentication

## Testing Strategy

### Unit Tests
- Service methods in isolation
- Mock external dependencies (Anthropic)
- Test error cases

### Integration Tests
- Full request/response cycle
- Cache behavior verification
- Conversation history management

### End-to-End Tests
- Complete user workflows
- Scene generation → chat → video
- Real API calls (staging)

## Deployment Architecture

```
Development
├─ npm run dev      → tsx watch
└─ Local SQLite

Staging
├─ Docker container
├─ PostgreSQL
└─ Redis cache

Production
├─ Container orchestration (K8s)
├─ Multiple replicas
├─ PostgreSQL (managed)
├─ Redis (managed)
└─ CDN for static assets
```

## Future Enhancements

### Phase 2
- [ ] Database persistence
- [ ] User authentication
- [ ] Scene templates
- [ ] Advanced scene rendering

### Phase 3
- [ ] Multiplayer support
- [ ] Real-time collaboration
- [ ] Historical accuracy validation
- [ ] Scene versioning

### Phase 4
- [ ] Mobile apps (iOS/Android)
- [ ] Advanced video export
- [ ] Custom character creation
- [ ] Community features

---

For implementation details, see `DEVELOPMENT.md` and individual service comments.
