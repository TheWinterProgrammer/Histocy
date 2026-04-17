# Performance Optimization Guide - Histocy

Strategies and techniques for optimizing Histocy's performance.

## Table of Contents

1. [Current Performance](#current-performance)
2. [Caching Strategy](#caching-strategy)
3. [Database Optimization](#database-optimization)
4. [API Optimization](#api-optimization)
5. [Frontend Optimization](#frontend-optimization)
6. [Monitoring & Profiling](#monitoring--profiling)
7. [Scaling](#scaling)

---

## Current Performance

### Baseline Metrics (v0.1.0)

```
Scene Generation:
  - Average: 8-12 seconds
  - P95: 15 seconds
  - P99: 20 seconds
  
Character Chat:
  - Average: 3-5 seconds
  - P95: 8 seconds
  - P99: 12 seconds

Cache Hit Rate: ~40% (in-memory)
API Response (cached): <100ms
API Response (uncached): 100-500ms

Memory Usage:
  - Baseline: ~80MB
  - With cache: ~150-200MB
  - Peak: ~250MB
```

### Bottlenecks Identified

1. **Claude API Latency** (60-70% of generation time)
   - Network round-trip
   - Token processing
   - Model inference

2. **In-Memory Cache** (30% of response latency)
   - No persistent storage
   - Limited to 100 scenes
   - Cache misses costly

3. **No Database** (prevents scaling)
   - Can't store conversations
   - No user persistence
   - Limited search capabilities

---

## Caching Strategy

### Current: LRU In-Memory Cache

```typescript
// src/services/sceneCache.ts
interface CacheConfig {
  maxSize: number; // 100 scenes
  ttl: number; // 3600 seconds (1 hour)
  evictionPolicy: 'LRU'; // Least Recently Used
}

// Performance
Cache Hit Time: <1ms
Cache Miss Time: ~10 seconds (generation)
Hit Rate: ~40% (varies by workload)
```

### v0.2.0: Redis Cache Layer

```typescript
// Planned architecture
const cacheHierarchy = {
  L1: 'In-Memory (local)', // <1ms
  L2: 'Redis (distributed)', // 1-10ms
  L3: 'Database (persistent)', // 10-100ms
  L4: 'Claude API (regenerate)', // 5-20s
};

// Configuration
const redisConfig = {
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379'),
  db: 0,
  maxmemory: '1gb',
  maxmemory_policy: 'allkeys-lru',
  ttl: 86400 // 24 hours
};
```

### Cache Keys Strategy

```typescript
// Scene cache key
sceneKey = `scene:${sceneId}`;

// Character cache key
charKey = `chat:${sceneId}:${characterName}`;

// User cache key
userKey = `user:${userId}`;

// Session cache key
sessionKey = `session:${token}`;

// Conversation cache key
convKey = `conv:${conversationId}`;
```

### Cache Invalidation

```typescript
// Invalidate on scene update
await cache.invalidate(`scene:${sceneId}`);

// Invalidate character conversations
await cache.invalidatePattern(`chat:${sceneId}:*`);

// Invalidate user data
await cache.invalidatePattern(`user:${userId}:*`);

// Cascade invalidation
async function invalidateScene(sceneId: string) {
  await cache.invalidate(`scene:${sceneId}`);
  await cache.invalidatePattern(`chat:${sceneId}:*`);
  // Also remove from database if needed
}
```

---

## Database Optimization

### v0.2.0 Query Optimization

```sql
-- Index for user scenes
CREATE INDEX idx_scenes_user_id ON scenes(user_id, created_at DESC);

-- Index for scene search
CREATE INDEX idx_scenes_title ON scenes USING GIN (to_tsvector('english', title));

-- Index for conversation queries
CREATE INDEX idx_conversations_scene ON conversations(scene_id, started_at DESC);

-- Index for message retrieval
CREATE INDEX idx_messages_conversation ON messages(conversation_id, created_at DESC);

-- Index for user lookups
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_username ON users(username);

-- Partial index for active conversations
CREATE INDEX idx_active_conversations ON conversations(user_id) 
WHERE ended_at IS NULL;

-- JSONB index for generated data
CREATE INDEX idx_scenes_generated ON scenes USING GIN (generated_data);
```

### Query Performance Targets

```
SELECT by ID: <1ms
SELECT by user: <10ms
SELECT with JOIN: <50ms
SELECT with aggregation: <100ms
INSERT: <5ms
UPDATE: <10ms
DELETE: <10ms
```

### N+1 Query Prevention

```typescript
// WRONG: N+1 queries
async function getCharactersWithBackstories(characters) {
  return characters.map(async (char) => {
    const backstory = await db.query('SELECT ... WHERE id = ?', char.id);
    return { ...char, backstory };
  });
}
// Queries: 1 + N

// RIGHT: Single query with JOIN
async function getCharactersWithBackstories(characterIds) {
  return db.query(
    'SELECT * FROM characters c ' +
    'LEFT JOIN backstories b ON c.id = b.character_id ' +
    'WHERE c.id = ANY(?)',
    [characterIds]
  );
}
// Queries: 1
```

---

## API Optimization

### Request Compression

```typescript
// Enable gzip compression
import compression from 'compression';

app.use(compression({
  level: 6, // 1-9, higher = better compression
  threshold: 1024 // Only compress >1KB
}));

// Results:
// JSON response: ~50KB → ~5KB (90% reduction)
// HTML response: ~100KB → ~10KB (90% reduction)
```

### Response Caching Headers

```typescript
// For cacheable endpoints
app.get('/api/scenes/:id', (req, res) => {
  // Cache for 1 hour in browser
  res.set('Cache-Control', 'public, max-age=3600');
  
  // Also cache in CDN for 24 hours
  res.set('CDN-Cache-Control', 'public, max-age=86400');
  
  // ETag for revalidation
  res.set('ETag', `"${hash(scene)}"`);
  
  res.json(scene);
});

// Results:
// Cache hits: 80-90% after warm-up
// Bandwidth saved: 70-80%
```

### Connection Pooling

```typescript
// Database connection pool
const poolConfig = {
  min: 2,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000
};

// Monitor pool status
pool.on('error', (err) => {
  logger.error('Pool error:', err);
});

// Health check
setInterval(async () => {
  const client = await pool.connect();
  await client.query('SELECT 1');
  client.release();
}, 30000);
```

### Rate Limiting Optimization

```typescript
// Current: In-memory rate limiter
const rateLimiter = createRateLimiter({
  windowMs: 60000, // 1 minute
  maxRequests: 100,
  store: 'memory' // In-memory store
});

// v0.2.0: Redis-backed rate limiter
const redisRateLimiter = createRateLimiter({
  windowMs: 60000,
  maxRequests: 100,
  store: new RedisStore({
    client: redis,
    prefix: 'rl:' // Rate limit prefix
  })
});
```

---

## Frontend Optimization

### Asset Optimization

```html
<!-- CSS: Inline critical CSS, defer non-critical -->
<style>
  /* Critical styles only */
  body { font-family: system-ui; }
</style>

<link rel="preload" href="app.css">
<link rel="stylesheet" href="app.css">

<!-- JavaScript: Async/Defer loading -->
<script async src="analytics.js"></script>
<script defer src="app.js"></script>

<!-- Images: Lazy loading, responsive -->
<img src="placeholder.jpg" 
     data-src="image.jpg" 
     srcset="image-small.jpg 480w, image-large.jpg 1920w"
     loading="lazy">
```

### Code Splitting

```typescript
// Bundle optimization
import { lazy, Suspense } from 'react';

const Dashboard = lazy(() => import('./Dashboard'));
const Scene = lazy(() => import('./Scene'));

// Load only when needed
function App() {
  return (
    <Suspense fallback={<Loading />}>
      <Dashboard />
    </Suspense>
  );
}
```

---

## Monitoring & Profiling

### Key Metrics to Track

```typescript
interface PerformanceMetrics {
  // Response times (milliseconds)
  p50_latency: number;
  p95_latency: number;
  p99_latency: number;
  
  // Throughput
  requests_per_second: number;
  errors_per_second: number;
  
  // Resource usage
  memory_percent: number;
  cpu_percent: number;
  
  // Cache
  hit_rate: number;
  miss_rate: number;
  
  // Database
  query_time_avg: number;
  connection_pool_active: number;
}
```

### Profiling Tools

```bash
# Node.js built-in profiler
node --prof dist/api/index.js
# Process isolate-*.log file
node --prof-process isolate-*.log > profile.txt

# Clinic.js
npm install -g clinic
clinic doctor -- npm start

# NodeJS async profiler
npm install --save-dev 0x
0x npm start

# Webpack Bundle Analyzer
npm install --save-dev webpack-bundle-analyzer
```

### Distributed Tracing

```typescript
// Sentry integration for performance monitoring
import * as Sentry from "@sentry/node";

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  tracesSampleRate: 0.1, // 10% of transactions
  profilesSampleRate: 0.1 // 10% for profiling
});

// Track critical operations
const transaction = Sentry.startTransaction({
  op: "scene.generate",
  name: "Generate Historical Scene"
});

const span = transaction.startChild({
  op: "api.call",
  description: "Claude API request"
});

// ... operation ...

span.finish();
transaction.finish();
```

---

## Load Testing

### k6 Load Test Example

```javascript
// k6-load-test.js
import http from 'k6/http';
import { check, sleep } from 'k6';

export let options = {
  stages: [
    { duration: '2m', target: 100 }, // Ramp up
    { duration: '5m', target: 100 }, // Stay at 100
    { duration: '2m', target: 200 }, // Ramp to 200
    { duration: '5m', target: 200 }, // Stay at 200
    { duration: '2m', target: 0 }    // Ramp down
  ]
};

export default function() {
  // Health check (lightweight)
  let res = http.get('http://localhost:3000/health');
  check(res, {
    'health status 200': (r) => r.status === 200,
    'health time <200ms': (r) => r.timings.duration < 200
  });

  sleep(1);

  // Scene generation (heavy)
  res = http.post('http://localhost:3000/api/scenes/generate', {
    documentText: 'Historical text...',
    title: 'Test Scene',
    tone: 'dramatic'
  });
  check(res, {
    'scene status 201': (r) => r.status === 201,
    'scene time <20s': (r) => r.timings.duration < 20000
  });

  sleep(2);
}
```

### Run Load Test

```bash
# Install k6
brew install k6

# Run test
k6 run k6-load-test.js

# Export metrics
k6 run --out influxdb=http://localhost:8086/k6 k6-load-test.js
```

---

## Scaling Strategies

### Horizontal Scaling (Multiple Instances)

```docker
# Docker Compose with load balancing
version: '3.8'
services:
  api-1:
    image: histocy:latest
    ports:
      - "3001:3000"
    environment:
      NODE_ENV: production
      
  api-2:
    image: histocy:latest
    ports:
      - "3002:3000"
    environment:
      NODE_ENV: production
      
  api-3:
    image: histocy:latest
    ports:
      - "3003:3000"
    environment:
      NODE_ENV: production
      
  nginx:
    image: nginx:latest
    ports:
      - "80:80"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf
```

### Vertical Scaling (Larger Instances)

- Increase Node.js heap size: `--max-old-space-size=4096`
- Use newer Node.js versions (better V8 optimization)
- Add more CPU cores
- Increase available RAM

### Database Scaling

```
Single Primary:
  ├─ All reads and writes to primary
  └─ Limited by single node

Primary + Read Replicas:
  ├─ Writes to primary
  ├─ Reads distributed to replicas
  └─ Scales reads 3-5x

Sharding:
  ├─ Data split by user ID
  ├─ Each shard is independent
  └─ Scales both reads and writes linearly
```

---

## Performance Checklist

- [ ] Enable gzip compression
- [ ] Set up Redis caching layer
- [ ] Create database indexes
- [ ] Implement query optimization
- [ ] Set up distributed tracing
- [ ] Run load tests
- [ ] Monitor key metrics
- [ ] Implement circuit breaker for APIs
- [ ] Setup CDN for static assets
- [ ] Enable connection pooling
- [ ] Implement request batching
- [ ] Add caching headers
- [ ] Profile code regularly
- [ ] Track performance trends
- [ ] Set SLA targets

---

## Next Steps

### v0.2.0
- [ ] Redis integration
- [ ] Database query optimization
- [ ] Rate limiting improvements

### v0.3.0
- [ ] WebSocket optimization for streaming
- [ ] Full-text search optimization
- [ ] Analytics and monitoring dashboard

### v0.4.0
- [ ] Video encoding optimization
- [ ] CDN integration
- [ ] Global edge caching

---

_Last Updated: April 17, 2026_
_Version: v0.1.0_
