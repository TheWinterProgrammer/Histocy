/**
 * Application Configuration
 * Centralized configuration management
 */

import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

export const config = {
  // Server
  port: parseInt(process.env.PORT || '3000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  isDevelopment: (process.env.NODE_ENV || 'development') === 'development',
  isProduction: process.env.NODE_ENV === 'production',

  // API
  apiKey: process.env.ANTHROPIC_API_KEY,
  baseUrl: process.env.BASE_URL || 'http://localhost:3000',

  // Logging
  logLevel: process.env.LOG_LEVEL || 'INFO',

  // CORS
  corsOrigin:
    process.env.NODE_ENV === 'production'
      ? ['https://histocy.app']
      : ['http://localhost:3000', 'http://localhost:3001', 'http://localhost:5173'],

  // Rate Limiting
  rateLimit: {
    windowMs: 60000, // 1 minute
    maxRequests: 100
  },

  // Claude API
  claude: {
    model: 'claude-3-5-sonnet-20241022',
    maxTokens: 2000,
    timeout: 30000
  },

  // Scene Generation
  sceneGeneration: {
    minDocumentLength: 10,
    maxDocumentLength: 50000,
    maxTitleLength: 200,
    allowedTones: ['dramatic', 'documentary', 'narrative', 'poetic']
  },

  // Character Chat
  chat: {
    minMessageLength: 1,
    maxMessageLength: 2000,
    maxHistoryLength: 50,
    responseTimeout: 30000
  },

  // Video Generation
  video: {
    minDuration: 5,
    maxDuration: 300,
    defaultFps: 30,
    defaultWidth: 1920,
    defaultHeight: 1080,
    outputDir: './video-output'
  },

  // Cache
  cache: {
    maxSize: 100,
    defaultTTL: 3600000 // 1 hour
  }
};

export default config;
