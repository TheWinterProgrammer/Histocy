# Histocy Development Guide

## Setup

### Prerequisites
- Node.js 18+
- npm or yarn
- Anthropic API key

### Installation

```bash
# Install dependencies
npm install

# Setup environment
cp .env.example .env
# Edit .env with your Anthropic API key

# Build TypeScript
npm run build

# Start development server
npm run dev

# Run tests
npm test
```

## Project Structure

```
src/
├── api/
│   └── index.ts                 # Express server & route handlers
├── services/
│   ├── sceneGenerator.ts        # Claude-powered scene generation
│   ├── characterChat.ts         # Character conversation management
│   ├── videoGenerator.ts        # Video rendering service
│   ├── sceneCache.ts            # Scene caching with TTL
│   └── __tests__/               # Service tests
├── components/
│   ├── ParticleEffects.tsx      # Three.js particle system
│   ├── HistoricalScene.tsx      # Scene 3D visualization
│   └── Dashboard.tsx            # Scene management UI
├── middleware/
│   ├── validation.ts            # Request validation
│   └── rateLimiter.ts           # Rate limiting
├── config/
│   └── index.ts                 # Centralized configuration
├── types/
│   └── index.ts                 # Shared type definitions
└── utils/
    ├── logger.ts                # Structured logging
    ├── errorHandler.ts          # Error handling
    └── validators.ts            # Validation utilities
```

## Development Workflow

### Running the Server

```bash
npm run dev
```

The API will be available at `http://localhost:3000`

### Testing

```bash
# Run all tests
npm test

# Run tests in watch mode
npm test -- --watch

# Run tests with coverage
npm test -- --coverage

# Run specific test file
npm test -- sceneGenerator.test.ts
```

### Building for Production

```bash
npm run build
npm start
```

## API Endpoints

### Scene Generation

```bash
POST /api/scenes/generate
Content-Type: application/json

{
  "documentText": "Historical text here...",
  "title": "Scene Title",
  "tone": "dramatic"
}
```

### Character Chat

```bash
POST /api/chat
Content-Type: application/json

{
  "sceneId": "scene-id",
  "characterName": "Character Name",
  "message": "User message"
}
```

### Streaming Chat

```bash
POST /api/chat/stream
Content-Type: application/json

{
  "sceneId": "scene-id",
  "characterName": "Character Name",
  "message": "User message"
}
```

### Video Generation

```bash
POST /api/scenes/generate-video
Content-Type: application/json

{
  "sceneId": "scene-id",
  "duration": 30
}
```

## Configuration

Configuration is managed in `src/config/index.ts`. Key settings:

- **Port**: `3000` (can be set via `PORT` env var)
- **Claude Model**: `claude-3-5-sonnet-20241022`
- **Rate Limit**: 100 requests per minute per IP
- **Cache TTL**: 1 hour
- **Chat History**: Last 50 messages per conversation

## Logging

The application uses structured logging with color-coded levels:

```
[2026-04-16T15:04:13.709Z] [SceneGenerator] [INFO] Scene generated successfully
```

Set `LOG_LEVEL=DEBUG` in `.env` for verbose output.

## Error Handling

API errors follow this format:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
    "errors": [
      {
        "field": "documentText",
        "message": "documentText is required"
      }
    ],
    "requestId": "uuid"
  }
}
```

Common error codes:
- `VALIDATION_ERROR` (400)
- `NOT_FOUND` (404)
- `UNAUTHORIZED` (401)
- `RATE_LIMIT` (429)
- `EXTERNAL_SERVICE_ERROR` (502)
- `INTERNAL_ERROR` (500)

## Adding New Features

### Adding a New Endpoint

1. Create service in `src/services/`
2. Add validation rules in `src/middleware/validation.ts`
3. Add route handler in `src/api/index.ts`
4. Write tests in `src/services/__tests__/`
5. Update API documentation

### Adding a New Component

1. Create component in `src/components/`
2. Add TypeScript types
3. Include JSDoc comments
4. Export from barrel file if needed

### Adding Configuration

1. Add setting to `src/config/index.ts`
2. Document in this file
3. Use throughout app via import

## Performance Considerations

- **Scene Caching**: Generated scenes cached for 1 hour
- **Rate Limiting**: 100 requests/minute per IP
- **Conversation Memory**: Limited to 50 messages per character
- **Input Limits**: 
  - Document text: 10-50,000 characters
  - Chat message: 1-2,000 characters
  - Scene title: max 200 characters

## Database Future Plans

Currently using in-memory storage. Future versions will add:
- PostgreSQL for persistent storage
- Redis for caching
- File storage for videos

## Contributing

1. Create a feature branch: `git checkout -b feature/name`
2. Make changes and commit: `git commit -am "Add feature"`
3. Push to branch: `git push origin feature/name`
4. Run tests: `npm test`
5. Create pull request

## Debugging

### Enable Debug Logging

```bash
LOG_LEVEL=DEBUG npm run dev
```

### Debug Tests

```bash
node --inspect-brk ./node_modules/.bin/jest --runInBand
```

Then open `chrome://inspect` in Chrome DevTools.

## Troubleshooting

### "ANTHROPIC_API_KEY is not set"

- Check `.env` file exists
- Verify key is set: `echo $ANTHROPIC_API_KEY`
- Restart server after setting key

### Tests Failing with API Key Errors

- Set dummy API key in test environment
- Or mock Anthropic client in tests

### Port Already in Use

```bash
# Find process using port 3000
lsof -i :3000

# Kill process
kill -9 <PID>

# Or use different port
PORT=3001 npm run dev
```

## Performance Profiling

```bash
# CPU profiling
node --prof dist/api/index.js

# Memory profiling
node --inspect dist/api/index.js
```

## Version History

- **v0.1.0** (Apr 16, 2026) - Initial release with scene generation, character chat, and particle effects

---

For more information, see `README.md` and `API.md`.
