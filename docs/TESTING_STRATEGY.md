# Testing Strategy - Histocy

Comprehensive testing approach for quality assurance.

## Testing Pyramid

```
         ┌─────────────────┐
         │  E2E Tests      │  1-2%
         │  (UI flows)     │
         ├─────────────────┤
         │ Integration     │  10-20%
         │  Tests          │
         ├─────────────────┤
         │   Unit Tests    │  60-70%
         │  (functions)    │
         └─────────────────┘
```

---

## Unit Tests

### Current Coverage

```
src/services/:
  ✅ sceneCache.test.ts (7 tests)
  ✅ contentValidator.test.ts (3 tests)
  ✅ characterChat.test.ts (2 tests)
  ✅ sceneGenerator.test.ts (1 test)
  ✅ videoGenerator.test.ts (3 tests)
  
Total: 16 unit tests
Coverage Target: >80%
```

### Running Tests

```bash
# Run all tests
npm test

# Watch mode
npm test -- --watch

# Coverage report
npm test -- --coverage

# Specific test file
npm test -- sceneCache.test.ts

# Specific test pattern
npm test -- --testNamePattern="should"

# Update snapshots
npm test -- --updateSnapshot
```

### Test Structure Template

```typescript
// src/services/__tests__/example.test.ts
import { ExampleService } from '../example';

describe('ExampleService', () => {
  let service: ExampleService;

  beforeEach(() => {
    service = new ExampleService();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('methodName', () => {
    it('should return expected result', async () => {
      const result = await service.methodName('input');
      expect(result).toBeDefined();
      expect(result).toEqual(expectedOutput);
    });

    it('should throw error on invalid input', async () => {
      await expect(service.methodName('')).rejects.toThrow();
    });
  });
});
```

### Key Unit Tests to Add

```typescript
// Test utils/validators.ts
describe('Validators', () => {
  it('should validate UUID format', () => {
    expect(isValidUUID('550e8400-e29b-41d4-a716-446655440000')).toBe(true);
    expect(isValidUUID('not-a-uuid')).toBe(false);
  });
});

// Test middleware/rateLimiter.ts
describe('RateLimiter', () => {
  it('should allow requests within limit', async () => {
    const limiter = createRateLimiter({ maxRequests: 10 });
    for (let i = 0; i < 10; i++) {
      expect(limiter.tryAcquire()).toBe(true);
    }
  });

  it('should reject requests over limit', async () => {
    const limiter = createRateLimiter({ maxRequests: 10 });
    for (let i = 0; i < 10; i++) {
      limiter.tryAcquire();
    }
    expect(limiter.tryAcquire()).toBe(false);
  });
});
```

---

## Integration Tests

### API Endpoint Testing

```typescript
// src/api/__tests__/routes.test.ts
import request from 'supertest';
import app from '../index';

describe('API Routes', () => {
  describe('POST /api/scenes/generate', () => {
    it('should generate scene from valid document', async () => {
      const response = await request(app)
        .post('/api/scenes/generate')
        .send({
          documentText: 'The fall of Rome...',
          title: 'The Fall of Rome',
          tone: 'dramatic'
        })
        .expect(201);

      expect(response.body.data.scene).toBeDefined();
      expect(response.body.data.scene.id).toBeDefined();
      expect(response.body.data.scene.title).toBe('The Fall of Rome');
    });

    it('should return 400 on missing documentText', async () => {
      const response = await request(app)
        .post('/api/scenes/generate')
        .send({
          title: 'Scene'
        })
        .expect(400);

      expect(response.body.error).toBeDefined();
    });
  });

  describe('POST /api/chat', () => {
    let sceneId: string;

    beforeAll(async () => {
      // Create scene for testing
      const sceneRes = await request(app)
        .post('/api/scenes/generate')
        .send({
          documentText: 'Test document',
          title: 'Test',
          tone: 'dramatic'
        });
      sceneId = sceneRes.body.data.scene.id;
    });

    it('should chat with character', async () => {
      const response = await request(app)
        .post('/api/chat')
        .send({
          sceneId,
          characterName: 'Test',
          message: 'Hello',
          conversationHistory: []
        })
        .expect(200);

      expect(response.body.data.characterResponse).toBeDefined();
    });
  });
});
```

### Database Tests (v0.2.0+)

```typescript
// src/__tests__/database.integration.test.ts
import { pool } from '../db/connection';

describe('Database Integration', () => {
  beforeAll(async () => {
    // Setup test database
    await pool.query('CREATE SCHEMA IF NOT EXISTS test_schema');
  });

  afterAll(async () => {
    // Cleanup
    await pool.query('DROP SCHEMA test_schema CASCADE');
    await pool.end();
  });

  describe('User operations', () => {
    it('should create user', async () => {
      const result = await pool.query(
        'INSERT INTO users (email, username, password_hash) VALUES ($1, $2, $3)',
        ['test@example.com', 'testuser', 'hash']
      );
      expect(result.rowCount).toBe(1);
    });

    it('should retrieve user by email', async () => {
      const result = await pool.query(
        'SELECT * FROM users WHERE email = $1',
        ['test@example.com']
      );
      expect(result.rows).toHaveLength(1);
      expect(result.rows[0].username).toBe('testuser');
    });
  });
});
```

---

## E2E Tests (v0.3.0+)

### Cypress Tests

```javascript
// cypress/e2e/scene-creation.cy.js
describe('Scene Creation Flow', () => {
  beforeEach(() => {
    cy.visit('http://localhost:3000');
  });

  it('should create and display scene', () => {
    // Fill form
    cy.get('[data-testid="scene-title"]').type('Test Scene');
    cy.get('[data-testid="scene-document"]').type('Historical text...');
    
    // Submit
    cy.get('[data-testid="submit-btn"]').click();
    
    // Wait for generation
    cy.get('[data-testid="loading-spinner"]').should('exist');
    cy.get('[data-testid="loading-spinner"]', { timeout: 20000 }).should('not.exist');
    
    // Verify result
    cy.get('[data-testid="scene-title"]').should('contain', 'Test Scene');
    cy.get('[data-testid="character-list"]').children().should('have.length.greaterThan', 0);
  });

  it('should chat with character', () => {
    // Create scene
    cy.visit('http://localhost:3000');
    cy.get('[data-testid="scene-title"]').type('Test');
    cy.get('[data-testid="scene-document"]').type('Test content');
    cy.get('[data-testid="submit-btn"]').click();
    
    // Wait for generation
    cy.get('[data-testid="loading-spinner"]', { timeout: 20000 }).should('not.exist');
    
    // Click character
    cy.get('[data-testid="character-item"]').first().click();
    
    // Send message
    cy.get('[data-testid="chat-input"]').type('Hello!');
    cy.get('[data-testid="send-btn"]').click();
    
    // Verify response
    cy.get('[data-testid="chat-message"]').should('have.length.greaterThan', 1);
  });
});
```

---

## Performance Tests

### Load Testing with k6

```javascript
// k6-performance.js
import http from 'k6/http';
import { check, sleep } from 'k6';

export let options = {
  vus: 10,
  duration: '1m'
};

export default function() {
  // Health check (lightweight baseline)
  let res = http.get('http://localhost:3000/health');
  check(res, {
    'health 200': r => r.status === 200,
    'health <100ms': r => r.timings.duration < 100
  });
  sleep(0.5);

  // Scene generation (heavy operation)
  res = http.post('http://localhost:3000/api/scenes/generate', JSON.stringify({
    documentText: 'Historical text...',
    title: 'Test',
    tone: 'dramatic'
  }), {
    headers: { 'Content-Type': 'application/json' }
  });
  check(res, {
    'scene 201': r => r.status === 201,
    'scene <30s': r => r.timings.duration < 30000
  });
  sleep(1);
}
```

### Stress Testing Thresholds

```javascript
export const options = {
  // Ramp up gradually
  stages: [
    { duration: '1m', target: 10 },   // 10 VUs
    { duration: '2m', target: 50 },   // 50 VUs
    { duration: '3m', target: 100 },  // 100 VUs
    { duration: '2m', target: 50 },   // Ramp down
    { duration: '1m', target: 0 }     // Stop
  ],

  // Thresholds
  thresholds: {
    'http_req_duration': ['p(99)<30000'], // 99th percentile <30s
    'http_req_failed': ['rate<0.1'],      // Error rate <10%
    'http_requests': ['rate>2']            // Min 2 req/s
  }
};
```

---

## Security Testing

### Input Validation Tests

```typescript
describe('Input Validation', () => {
  it('should reject XSS attempts', () => {
    const payload = {
      documentText: '<script>alert("xss")</script>',
      title: '"><script></script>',
      tone: 'normal'
    };
    
    expect(() => validateSceneGeneration(payload)).toThrow();
  });

  it('should reject SQL injection', () => {
    const payload = {
      documentText: "'; DROP TABLE users; --",
      title: "Test",
      tone: "normal"
    };
    
    expect(() => validateSceneGeneration(payload)).toThrow();
  });

  it('should sanitize HTML', () => {
    const payload = {
      documentText: 'Normal <b>text</b>',
      title: 'Test',
      tone: 'normal'
    };
    
    const result = sanitizeBody(payload);
    expect(result.documentText).not.toContain('<b>');
  });
});
```

### Authentication Tests (v0.2.0+)

```typescript
describe('Authentication', () => {
  it('should reject invalid credentials', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: 'test@test.com', password: 'wrong' });
    
    expect(response.status).toBe(401);
  });

  it('should not allow access without token', async () => {
    const response = await request(app)
      .get('/api/user/profile');
    
    expect(response.status).toBe(401);
  });

  it('should reject invalid tokens', async () => {
    const response = await request(app)
      .get('/api/user/profile')
      .set('Authorization', 'Bearer invalid-token');
    
    expect(response.status).toBe(401);
  });
});
```

---

## Snapshot Testing

### Component Snapshots

```typescript
describe('Scene Component', () => {
  it('should render scene correctly', () => {
    const scene = {
      id: '123',
      title: 'Test',
      description: 'Test description',
      characters: []
    };
    
    const renderer = createRenderer();
    renderer.render(<SceneComponent scene={scene} />);
    
    expect(renderer.getRenderOutput()).toMatchSnapshot();
  });
});
```

---

## Test Coverage Targets

| Category | Target | Current |
|----------|--------|---------|
| Statements | 80% | 60% |
| Branches | 75% | 50% |
| Functions | 80% | 65% |
| Lines | 80% | 60% |

---

## Testing Checklist

### Before Each Release

- [ ] All unit tests pass
- [ ] Integration tests pass
- [ ] E2E tests pass
- [ ] Coverage >80%
- [ ] No console errors
- [ ] Load test passes
- [ ] Security tests pass
- [ ] Performance targets met

### Code Review Checks

- [ ] Tests added for new code
- [ ] Tests are meaningful
- [ ] No test duplication
- [ ] Fast test execution
- [ ] Clear test names
- [ ] Good test isolation

---

## CI/CD Integration

### GitHub Actions Workflow

```yaml
name: Test

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    
    services:
      postgres:
        image: postgres:14
        env:
          POSTGRES_PASSWORD: test
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
      
      redis:
        image: redis:7
        options: >-
          --health-cmd "redis-cli ping"
          --health-interval 10s

    steps:
      - uses: actions/checkout@v3
      
      - uses: actions/setup-node@v3
        with:
          node-version: 18
          cache: npm
      
      - run: npm ci
      
      - run: npm test
      
      - run: npm run test:coverage
      
      - uses: codecov/codecov-action@v3
        with:
          files: ./coverage/lcov.info
      
      - run: npm run build
      
      - run: npm run test:api
```

---

## Test Data Management

### Fixtures

```typescript
// tests/fixtures/scenes.ts
export const mockScene = {
  id: 'scene-123',
  title: 'Test Scene',
  description: 'A test scene',
  characters: [
    {
      id: 'char-1',
      name: 'Test Character',
      role: 'Leader',
      appearance: 'Tall',
      emotion: 'Determined'
    }
  ]
};

export const mockCharacter = mockScene.characters[0];
```

### Seeding Database

```bash
# Seed test database
npm run db:seed:test

# Cleanup after tests
npm run db:cleanup:test
```

---

## Monitoring Tests

### Test Report Generation

```bash
# Generate HTML report
npm test -- --coverage --coverageReporters=html

# Generate JUnit XML (for CI)
npm test -- --reporters=default --reporters=jest-junit
```

### Continuous Monitoring

- Track test execution time
- Monitor flaky tests
- Track coverage trends
- Alert on test failures

---

_Last Updated: April 17, 2026_
_Version: v0.1.0_
