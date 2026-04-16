# Histocy API Documentation

Complete reference for the Histocy API endpoints and request/response formats.

## Base URL

```
http://localhost:3000
```

## Authentication

Currently no authentication required. Future versions will include API key authentication.

## Common Response Format

All API responses include a `requestId` for tracking and debugging:

```json
{
  "success": true,
  "data": {...},
  "requestId": "550e8400-e29b-41d4-a716-446655440000"
}
```

## Error Response Format

```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Human readable error message",
    "errors": [
      {
        "field": "fieldName",
        "message": "Field-specific error"
      }
    ],
    "requestId": "550e8400-e29b-41d4-a716-446655440000"
  }
}
```

## Endpoints

### Health Check

#### GET /health

Check if the API server is running.

**Response:** 200 OK
```json
{
  "status": "ok",
  "timestamp": "2024-04-16T10:30:45.123Z",
  "uptime": 125.456,
  "requestId": "uuid"
}
```

### Root

#### GET /

Get API information and available endpoints.

**Response:** 200 OK
```json
{
  "name": "Histocy API",
  "version": "0.1.0",
  "description": "AI Historical Scene Recreation & Character Chat",
  "endpoints": {
    "health": "GET /health",
    "sceneGeneration": "POST /api/scenes/generate",
    "videoGeneration": "POST /api/scenes/generate-video",
    "chat": "POST /api/chat",
    "chatStream": "POST /api/chat/stream",
    "chatHistory": "GET /api/chat/history/:sceneId/:characterName",
    "clearHistory": "DELETE /api/chat/history/:sceneId/:characterName"
  },
  "requestId": "uuid"
}
```

---

## Scene Management

### Generate Scene

#### POST /api/scenes/generate

Generate a historical scene from document text using Claude API.

**Request Headers:**
```
Content-Type: application/json
```

**Request Body:**
```json
{
  "documentText": "string (required, 10-50000 chars)",
  "title": "string (optional, max 200 chars)",
  "tone": "string (optional: dramatic|documentary|narrative|poetic)"
}
```

**Example:**
```bash
curl -X POST http://localhost:3000/api/scenes/generate \
  -H "Content-Type: application/json" \
  -d '{
    "documentText": "Julius Caesar, born in 100 BC, rose to power in Rome...",
    "title": "Julius Caesar",
    "tone": "dramatic"
  }'
```

**Response:** 201 Created
```json
{
  "success": true,
  "scene": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "title": "Julius Caesar",
    "description": "A vivid recreation of Julius Caesar's rise to power...",
    "setting": {
      "location": "Ancient Rome",
      "timeOfDay": "Afternoon",
      "weather": "Clear",
      "atmosphere": "Tense"
    },
    "characters": [
      {
        "id": "char-uuid",
        "name": "Julius Caesar",
        "role": "Roman General and Politician",
        "appearance": "Toga, laurel wreath, commanding presence",
        "personality": "Ambitious and strategic",
        "emotion": "Determined",
        "motivations": ["Power", "Glory", "Stability"]
      }
    ],
    "plot": {
      "setup": "Caesar's position in Rome grows stronger...",
      "conflict": "Political rivals scheme against him...",
      "resolution": "Caesar takes decisive action..."
    },
    "visualElements": {
      "lighting": "Golden afternoon light filtering through marble columns",
      "colors": ["#8B7355", "#D4AF37", "#FFD700", "#2C3E50"],
      "particleEffects": ["dust_motes", "light_rays"]
    },
    "dialogue": [
      {
        "characterId": "char-uuid",
        "characterName": "Julius Caesar",
        "text": "The die is cast.",
        "emotion": "Determined",
        "timestamp": 0
      }
    ],
    "generatedAt": "2024-04-16T10:30:45.123Z",
    "tone": "dramatic"
  },
  "requestId": "uuid"
}
```

**Error Responses:**

- 400 Bad Request - Validation failed
  ```json
  {
    "error": {
      "code": "VALIDATION_ERROR",
      "message": "Validation failed",
      "errors": [
        {"field": "documentText", "message": "documentText is required"}
      ]
    }
  }
  ```

- 502 Bad Gateway - Anthropic API error
  ```json
  {
    "error": {
      "code": "EXTERNAL_SERVICE_ERROR",
      "message": "Anthropic error: Rate limit exceeded"
    }
  }
  ```

### Generate Video

#### POST /api/scenes/generate-video

Queue a video render of a scene using Remotion.

**Request Body:**
```json
{
  "sceneId": "string (required, UUID format)",
  "duration": "number (optional, 5-300 seconds, default: 30)"
}
```

**Example:**
```bash
curl -X POST http://localhost:3000/api/scenes/generate-video \
  -H "Content-Type: application/json" \
  -d '{
    "sceneId": "550e8400-e29b-41d4-a716-446655440000",
    "duration": 60
  }'
```

**Response:** 202 Accepted
```json
{
  "success": true,
  "message": "Video generation queued",
  "sceneId": "550e8400-e29b-41d4-a716-446655440000",
  "estimatedDuration": "60 seconds",
  "requestId": "uuid"
}
```

---

## Character Chat

### Chat Message

#### POST /api/chat

Send a message to a character and receive a response.

**Request Body:**
```json
{
  "sceneId": "string (required, UUID format)",
  "characterName": "string (required, 1-100 chars)",
  "message": "string (required, 1-2000 chars)",
  "conversationHistory": "array (optional)"
}
```

**Conversation History Format:**
```json
{
  "conversationHistory": [
    {
      "id": "msg-uuid",
      "role": "user|character",
      "characterName": "string",
      "content": "string",
      "timestamp": "2024-04-16T10:30:45.123Z",
      "emotion": "string (optional)"
    }
  ]
}
```

**Example:**
```bash
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{
    "sceneId": "550e8400-e29b-41d4-a716-446655440000",
    "characterName": "Julius Caesar",
    "message": "What are your plans for the Senate?"
  }'
```

**Response:** 200 OK
```json
{
  "success": true,
  "characterResponse": "The Senate must be reformed. Their indecision threatens Rome's future...",
  "metadata": {
    "emotion": "determined",
    "tone": "thoughtful",
    "timestamp": "2024-04-16T10:30:46.456Z",
    "characterName": "Julius Caesar"
  },
  "requestId": "uuid"
}
```

### Stream Chat Response

#### POST /api/chat/stream

Receive streaming responses using Server-Sent Events (SSE).

**Request Body:** (same as /api/chat)

**Response Headers:**
```
Content-Type: text/event-stream
Cache-Control: no-cache
Connection: keep-alive
```

**Response Stream Example:**
```
data: {"chunk":"The "}
data: {"chunk":"Senate "}
data: {"chunk":"must "}
data: {"chunk":"be "}
data: {"chunk":"reformed."}
data: {"complete":true,"metadata":{"emotion":"determined","tone":"thoughtful"}}
```

**JavaScript Client Example:**
```javascript
const eventSource = new EventSource('http://localhost:3000/api/chat/stream', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    sceneId: 'scene-uuid',
    characterName: 'Julius Caesar',
    message: 'What do you think?'
  })
});

let fullResponse = '';

eventSource.addEventListener('message', (event) => {
  const data = JSON.parse(event.data);
  
  if (data.chunk) {
    fullResponse += data.chunk;
    console.log(fullResponse);
  } else if (data.complete) {
    console.log('Response complete:', data.metadata);
    eventSource.close();
  } else if (data.error) {
    console.error('Error:', data.error);
    eventSource.close();
  }
});
```

### Get Conversation History

#### GET /api/chat/history/:sceneId/:characterName

Retrieve conversation history for a character.

**Path Parameters:**
- `sceneId` (required): UUID of the scene
- `characterName` (required): Name of the character

**Example:**
```bash
curl http://localhost:3000/api/chat/history/550e8400-e29b-41d4-a716-446655440000/Julius%20Caesar
```

**Response:** 200 OK
```json
{
  "success": true,
  "sceneId": "550e8400-e29b-41d4-a716-446655440000",
  "characterName": "Julius Caesar",
  "messageCount": 8,
  "history": [
    {
      "id": "msg-uuid",
      "role": "user",
      "characterName": "Julius Caesar",
      "content": "What are your plans?",
      "timestamp": "2024-04-16T10:30:45.123Z"
    },
    {
      "id": "msg-uuid",
      "role": "character",
      "characterName": "Julius Caesar",
      "content": "My plans are to strengthen Rome...",
      "timestamp": "2024-04-16T10:30:46.456Z",
      "emotion": "determined"
    }
  ],
  "requestId": "uuid"
}
```

### Clear Conversation History

#### DELETE /api/chat/history/:sceneId/:characterName

Clear all messages for a character conversation.

**Path Parameters:**
- `sceneId` (required): UUID of the scene
- `characterName` (required): Name of the character

**Example:**
```bash
curl -X DELETE http://localhost:3000/api/chat/history/550e8400-e29b-41d4-a716-446655440000/Julius%20Caesar
```

**Response:** 200 OK
```json
{
  "success": true,
  "message": "History cleared for Julius Caesar",
  "requestId": "uuid"
}
```

---

## Rate Limiting

Currently no rate limiting is enforced, but future versions will include:

- 100 requests per minute per IP address
- 10 concurrent streaming connections per IP

Rate limit information will be returned in headers:
```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 87
X-RateLimit-Reset: 1713270600
```

## Pagination

Not currently implemented. Future versions will support pagination for large result sets.

## Versioning

API version: `0.1.0`

Current version is v0, with potential for v1+ in future releases. Version information is returned in API root response.

## Request/Response Examples

### Complete Chat Workflow

```bash
# 1. Generate a scene
curl -X POST http://localhost:3000/api/scenes/generate \
  -H "Content-Type: application/json" \
  -d '{
    "documentText": "Cleopatra ruled Egypt from 51-30 BC...",
    "title": "Cleopatra",
    "tone": "dramatic"
  }'

# Response: 
# {
#   "scene": {
#     "id": "scene-123",
#     "characters": [{"id": "char-456", "name": "Cleopatra"}]
#   }
# }

# 2. Chat with character
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{
    "sceneId": "scene-123",
    "characterName": "Cleopatra",
    "message": "Tell me about your relationship with Caesar"
  }'

# 3. Get history
curl http://localhost:3000/api/chat/history/scene-123/Cleopatra

# 4. Clear history when done
curl -X DELETE http://localhost:3000/api/chat/history/scene-123/Cleopatra
```

## Troubleshooting

### 502 Bad Gateway

**Cause:** Anthropic API error (rate limit, invalid key, etc.)

**Solution:**
- Check your `ANTHROPIC_API_KEY` environment variable
- Verify API key has credits and is not rate limited
- Check Anthropic status page

### 400 Validation Error

**Cause:** Invalid request format or missing required fields

**Solution:**
- Verify all required fields are present
- Check field lengths and types match specification
- Review error details in response

### 404 Not Found

**Cause:** Endpoint path is incorrect

**Solution:**
- Verify endpoint URL matches documentation
- Check HTTP method (GET, POST, etc.)
- Review base URL and path parameters

### Timeout (no response after 30s)

**Cause:** Long-running Claude API operation

**Solution:**
- This is normal for initial scene generation
- Streaming responses handle this better
- Consider implementing retry logic with exponential backoff

---

**Last Updated:** April 16, 2024
**API Version:** 0.1.0
