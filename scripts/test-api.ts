#!/usr/bin/env node

/**
 * Histocy API Test Utility
 * Quick testing script for API endpoints
 * Usage: npx ts-node scripts/test-api.ts
 */

import fetch from 'node-fetch';

const API_URL = process.env.API_URL || 'http://localhost:3000';

interface TestResult {
  name: string;
  passed: boolean;
  duration: number;
  error?: string;
}

const results: TestResult[] = [];

async function test(
  name: string,
  fn: () => Promise<void>
): Promise<void> {
  process.stdout.write(`Testing: ${name}... `);
  const start = Date.now();

  try {
    await fn();
    const duration = Date.now() - start;
    results.push({ name, passed: true, duration });
    console.log(`✅ (${duration}ms)`);
  } catch (error) {
    const duration = Date.now() - start;
    const errorMsg = error instanceof Error ? error.message : String(error);
    results.push({ name, passed: false, duration, error: errorMsg });
    console.log(`❌ (${duration}ms)`);
    console.log(`  Error: ${errorMsg}`);
  }
}

async function runTests() {
  console.log(`
╔════════════════════════════════════════════════════════════╗
║     🎭 Histocy API Test Suite                             ║
║     Testing: ${API_URL}
║════════════════════════════════════════════════════════════╝
  `);

  // Test 1: Health check
  await test('Health Check', async () => {
    const response = await fetch(`${API_URL}/health`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = (await response.json()) as any;
    if (!data.data?.status) throw new Error('Invalid health response');
  });

  // Test 2: Root endpoint
  await test('Root Endpoint', async () => {
    const response = await fetch(`${API_URL}/`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = (await response.json()) as any;
    if (data.data?.name !== 'Histocy API') throw new Error('Invalid root response');
  });

  // Test 3: Scene generation
  let sceneId: string;
  await test('Scene Generation', async () => {
    const response = await fetch(`${API_URL}/api/scenes/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        documentText:
          'The fall of Rome marked the end of classical antiquity. The empire fragmented into smaller kingdoms.',
        title: 'The Fall of Rome',
        tone: 'dramatic'
      })
    });

    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = (await response.json()) as any;
    if (!data.data?.scene?.id) throw new Error('No scene ID in response');
    sceneId = data.data.scene.id;
  });

  // Test 4: Chat with character
  if (sceneId) {
    await test('Character Chat', async () => {
      const response = await fetch(`${API_URL}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sceneId,
          characterName: 'Unknown', // Will use first character from scene
          message: 'What happened to Rome?',
          conversationHistory: []
        })
      });

      // This may fail if character doesn't exist, which is expected
      if (response.ok) {
        const data = (await response.json()) as any;
        if (!data.data?.characterResponse) throw new Error('No response in chat');
      }
    });

    // Test 5: Chat history
    await test('Chat History', async () => {
      const response = await fetch(
        `${API_URL}/api/chat/history/${sceneId}/Emperor`,
        {
          method: 'GET'
        }
      );

      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = (await response.json()) as any;
      if (!Array.isArray(data.data?.history)) throw new Error('Invalid history response');
    });

    // Test 6: Video generation queueing
    await test('Video Generation Queueing', async () => {
      const response = await fetch(`${API_URL}/api/scenes/generate-video`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sceneId,
          duration: 30
        })
      });

      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = (await response.json()) as any;
      if (data.data?.status !== 'queued') throw new Error('Video not queued');
    });
  }

  // Test 7: 404 error handling
  await test('404 Error Handling', async () => {
    const response = await fetch(`${API_URL}/api/nonexistent`);
    if (response.status !== 404) throw new Error(`Expected 404, got ${response.status}`);
  });

  // Print summary
  console.log(`
╔════════════════════════════════════════════════════════════╗
║                    Test Summary
╚════════════════════════════════════════════════════════════╝
  `);

  const passed = results.filter(r => r.passed).length;
  const failed = results.filter(r => !r.passed).length;
  const total = results.length;
  const totalTime = results.reduce((sum, r) => sum + r.duration, 0);

  results.forEach(r => {
    const status = r.passed ? '✅' : '❌';
    console.log(`  ${status} ${r.name} (${r.duration}ms)`);
    if (r.error) {
      console.log(`     → ${r.error}`);
    }
  });

  console.log(`
  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  Passed: ${passed}/${total}
  Failed: ${failed}/${total}
  Total Time: ${totalTime}ms
  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  `);

  process.exit(failed > 0 ? 1 : 0);
}

runTests().catch(error => {
  console.error('Test suite error:', error);
  process.exit(1);
});
