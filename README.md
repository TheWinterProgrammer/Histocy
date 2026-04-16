# 🎭 Histocy - AI Historical Scene Recreation & Character Chat

An AI-powered platform for generating immersive historical scenes and engaging in authentic conversations with historical characters.

## Features

✨ **AI Scene Generation** - Transform historical documents into vivid, interactive scenes using Claude API
💬 **Character Chat** - Have realistic conversations with AI-powered historical characters
🎬 **3D Visualization** - Render scenes using Three.js with atmospheric particle effects
📊 **Scene Management Dashboard** - Create, view, and manage historical scenes
🎥 **Video Export** - Render scenes as videos using Remotion
⚙️ **Streaming Support** - Real-time streaming chat responses via Server-Sent Events (SSE)

## Tech Stack

- **Backend**: Express.js, TypeScript
- **AI**: Anthropic Claude API
- **3D Graphics**: Three.js, react-three-fiber
- **Video Rendering**: Remotion
- **Validation**: Custom middleware with type-safe validation
- **Testing**: Jest with TypeScript support
- **Logging**: Structured logging with color-coded levels

## Project Structure

```
src/
├── api/
│   └── index.ts              # Express server with all endpoints
├── services/
│   ├── sceneGenerator.ts     # Claude-powered scene generation
│   ├── characterChat.ts      # Character conversation management
│   └── __tests__/
│       ├── sceneGenerator.test.ts
│       └── characterChat.test.ts
├── components/
│   ├── ParticleEffects.tsx   # Three.js particle system
│   ├── HistoricalScene.tsx   # Scene 3D visualization
│   └── Dashboard.tsx         # Scene management UI
├── middleware/
│   └── validation.ts         # Input validation & sanitization
└── utils/
    ├── logger.ts             # Structured logging
    └── errorHandler.ts       # Error handling & custom errors
```

## API Endpoints

### Scene Generation

**POST /api/scenes/generate**

Generate a historical scene from document text.

```bash
curl -X POST http://localhost:3000/api/scenes/generate \
  -H "Content-Type: application/json" \
  -d '{
    "documentText": "In 44 BC, Julius Caesar was assassinated...",
    "title": "The Ides of March",
    "tone": "dramatic"
  }'
```

**Response:**
```json
{
  "success": true,
  "scene": {
    "id": "uuid",
    "title": "The Ides of March",
    "description": "...",
    "setting": {
      "location": "Roman Senate",
      "timeOfDay": "Morning",
      "weather": "Clear",
      "atmosphere": "Tense"
    },
    "characters": [...],
    "plot": {...},
    "visualElements": {...},
    "dialogue": [...],
    "generatedAt": "2024-...",
    "tone": "dramatic"
  }
}
```

### Character Chat

**POST /api/chat**

Chat with a character from a scene.

```bash
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{
    "sceneId": "scene-uuid",
    "characterName": "Julius Caesar",
    "message": "What are your thoughts on the Senate?",
    "conversationHistory": []
  }'
```

**POST /api/chat/stream**

Stream character responses in real-time using SSE.

```bash
curl -X POST http://localhost:3000/api/chat/stream \
  -H "Content-Type: application/json" \
  -d '{
    "sceneId": "scene-uuid",
    "characterName": "Cleopatra",
    "message": "Tell me about Egypt"
  }'
```

**GET /api/chat/history/:sceneId/:characterName**

Retrieve conversation history.

**DELETE /api/chat/history/:sceneId/:characterName**

Clear conversation history.

### Video Generation

**POST /api/scenes/generate-video**

Queue a video render of a scene.

```bash
curl -X POST http://localhost:3000/api/scenes/generate-video \
  -H "Content-Type: application/json" \
  -d '{
    "sceneId": "scene-uuid",
    "duration": 30
  }'
```

## Installation

### Prerequisites

- Node.js 18+
- npm or yarn
- Anthropic API key

### Setup

```bash
# Clone repository
git clone https://github.com/TheWinterProgrammer/Histocy.git
cd Histocy

# Install dependencies
npm install

# Create .env file
cat > .env << EOF
ANTHROPIC_API_KEY=your_api_key_here
PORT=3000
NODE_ENV=development
LOG_LEVEL=INFO
EOF

# Build TypeScript
npm run build

# Start development server
npm run dev

# Run tests
npm test

# Build for production
npm run build
npm start
```

## Environment Variables

```env
# Required
ANTHROPIC_API_KEY=sk-...

# Optional
PORT=3000                           # Server port (default: 3000)
NODE_ENV=development                # Environment (development|production)
LOG_LEVEL=INFO                      # Logging level (DEBUG|INFO|WARN|ERROR)
```

## Validation Rules

### Scene Generation Request

- `documentText` (required): String, 10-50000 characters
- `title` (optional): String, max 200 characters
- `tone` (optional): One of: dramatic, documentary, narrative, poetic

### Chat Request

- `sceneId` (required): UUID format, 1-100 characters
- `characterName` (required): String, 1-100 characters
- `message` (required): String, 1-2000 characters
- `conversationHistory` (optional): Array of previous messages

### Video Generation Request

- `sceneId` (required): UUID format, 1-100 characters
- `duration` (optional): Number, 5-300 seconds

## Error Handling

The API returns structured error responses:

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

**Error Codes:**

- `VALIDATION_ERROR` (400) - Input validation failed
- `NOT_FOUND` (404) - Resource not found
- `UNAUTHORIZED` (401) - Unauthorized access
- `RATE_LIMIT` (429) - Too many requests
- `EXTERNAL_SERVICE_ERROR` (502) - Anthropic API error
- `INTERNAL_ERROR` (500) - Unexpected server error

## Logging

The application uses structured logging with color-coded output:

```
[2024-04-16T10:30:45.123Z] [API] [INFO] POST /api/scenes/generate
[2024-04-16T10:30:46.456Z] [SceneGenerator] [INFO] Scene generated successfully
[2024-04-16T10:30:47.789Z] [CharacterChat] [WARN] Chat stream error
```

**Log Levels:**
- `DEBUG` - Detailed diagnostic information (cyan)
- `INFO` - General informational messages (green)
- `WARN` - Warning messages for potential issues (yellow)
- `ERROR` - Error messages indicating failures (red)

## Testing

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

### Test Coverage

- Scene Generation Service: Character/dialogue/visual generation
- Character Chat Service: Message handling, conversation history, emotion detection
- Validation Middleware: Input validation, sanitization
- Error Handling: Custom error types, error responses

## Performance Considerations

- **Request Timeouts**: Chat responses timeout after 30 seconds
- **Conversation Memory**: Limited to last 50 messages per character
- **Input Sanitization**: All string inputs are sanitized and limited to 10,000 characters
- **Streaming**: SSE streaming reduces response latency for long responses

## Future Enhancements

- [ ] Database persistence for scenes and conversations
- [ ] User authentication and multi-user support
- [ ] Advanced scene rendering with custom 3D models
- [ ] Historical accuracy validation system
- [ ] Scene templates and presets
- [ ] Export scenes as videos or interactive web experiences
- [ ] Multiplayer historical reenactments
- [ ] Real-time collaboration on scene creation

## Development

### Code Style

- TypeScript for type safety
- ESLint for code quality (optional)
- Prettier for formatting (optional)

### Adding New Features

1. Create service/component in appropriate directory
2. Add tests to `__tests__` directory
3. Update API endpoints in `src/api/index.ts`
4. Add validation rules to `src/middleware/validation.ts` if needed
5. Update documentation in this README

## Contributing

This is a personal project, but contributions and suggestions are welcome!

## License

MIT - See LICENSE file for details

## Author

TheWinterProgrammer

## Support

For issues, questions, or suggestions, please open an issue on GitHub.

---

**Last Updated:** April 16, 2024
**Version:** 0.1.0
