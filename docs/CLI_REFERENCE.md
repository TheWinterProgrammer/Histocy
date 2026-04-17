# Histocy CLI Reference Guide

Quick reference for command-line operations.

## Development Commands

### Installation & Setup

```bash
# Clone repository
git clone https://github.com/TheWinterProgrammer/Histocy.git
cd Histocy

# Install dependencies
npm install

# Copy environment template
cp .env.example .env.development

# Edit configuration
nano .env.development
```

### Running the Server

```bash
# Development mode (watches for changes)
npm run dev

# Server output:
# 🎭 Histocy API Server Started 🎭
# Server:  http://localhost:3000
# Env:     development
# Ready for scene generation & character chat ✨

# Production mode
npm start

# With custom port
PORT=5000 npm run dev

# With custom API key
ANTHROPIC_API_KEY=sk-ant-v0-... npm run dev
```

### Testing

```bash
# Run all tests
npm test

# Watch mode (re-run on changes)
npm test -- --watch

# Coverage report
npm test -- --coverage

# Specific test file
npm test -- sceneCache.test.ts

# Test API endpoints (requires running server)
npm run test:api

# Example output:
# Testing: Health Check... ✅ (45ms)
# Testing: Root Endpoint... ✅ (32ms)
# Testing: Scene Generation... ✅ (8234ms)
# Testing: Character Chat... ✅ (5123ms)
```

### Building

```bash
# TypeScript compilation
npm run build

# Output to dist/
# Check dist/ structure
ls -la dist/

# Size analysis
du -sh dist/

# Production build with optimization
NODE_ENV=production npm run build
```

---

## API Testing

### Using cURL

```bash
# Health check
curl http://localhost:3000/health

# Root endpoint
curl http://localhost:3000/

# Generate scene
curl -X POST http://localhost:3000/api/scenes/generate \
  -H "Content-Type: application/json" \
  -d '{
    "documentText": "The Roman Empire fell in 476 CE...",
    "title": "The Fall of Rome",
    "tone": "dramatic"
  }'

# Chat with character
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{
    "sceneId": "scene-uuid-here",
    "characterName": "Emperor Augustus",
    "message": "What happened to Rome?",
    "conversationHistory": []
  }'

# Get chat history
curl http://localhost:3000/api/chat/history/scene-uuid/CharacterName

# Clear history
curl -X DELETE http://localhost:3000/api/chat/history/scene-uuid/CharacterName

# Queue video generation
curl -X POST http://localhost:3000/api/scenes/generate-video \
  -H "Content-Type: application/json" \
  -d '{
    "sceneId": "scene-uuid-here",
    "duration": 30
  }'
```

### Using HTTPie (prettier output)

```bash
# Installation
pip install httpie

# Health check
http :3000/health

# Generate scene
http POST :3000/api/scenes/generate \
  documentText="Historical text..." \
  title="Scene Title" \
  tone="dramatic"

# Watch responses with pretty JSON
http --pretty=all POST :3000/api/chat \
  sceneId="uuid" \
  characterName="Name" \
  message="Your message"
```

### Using Node.js

```bash
# Create test.js
const fetch = require('node-fetch');

async function test() {
  const response = await fetch('http://localhost:3000/api/scenes/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      documentText: 'Historical text...',
      title: 'Scene Title',
      tone: 'dramatic'
    })
  });

  const data = await response.json();
  console.log(data);
}

test();

# Run it
node test.js
```

---

## Docker Operations

### Build

```bash
# Build image
docker build -t histocy:latest .

# Build with tag
docker build -t histocy:v0.1.0 .

# Build for different architecture
docker buildx build --platform linux/amd64,linux/arm64 -t histocy:latest .

# View build layers
docker history histocy:latest
```

### Run

```bash
# Basic container
docker run -p 3000:3000 histocy:latest

# With environment variables
docker run -p 3000:3000 \
  -e NODE_ENV=production \
  -e ANTHROPIC_API_KEY=sk-... \
  histocy:latest

# With volume for logs
docker run -p 3000:3000 \
  -v $(pwd)/logs:/app/logs \
  histocy:latest

# With resource limits
docker run -p 3000:3000 \
  --memory=512m \
  --cpus=1 \
  histocy:latest

# Interactive shell
docker run -it histocy:latest /bin/bash

# Detached mode
docker run -d \
  -p 3000:3000 \
  --name histocy-server \
  histocy:latest

# View logs
docker logs histocy-server

# Follow logs
docker logs -f histocy-server

# Stop container
docker stop histocy-server

# Remove container
docker rm histocy-server

# Remove image
docker rmi histocy:latest
```

### Compose

```bash
# Start services
docker-compose up

# In background
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down

# Remove volumes too
docker-compose down -v

# Rebuild images
docker-compose up --build

# Scale services
docker-compose up -d --scale api=3

# Execute command in service
docker-compose exec api npm run migrate:up

# View service info
docker-compose ps
```

---

## Git Operations

### Commits

```bash
# Check status
git status

# Add all changes
git add .

# Add specific file
git add src/services/newService.ts

# Commit
git commit -m "feat: Add new feature"

# Commit with body
git commit -m "feat: Add new feature" -m "Detailed explanation of changes"

# Amend last commit
git commit --amend

# View recent commits
git log --oneline -10

# View commit details
git show abc123

# View changes since last commit
git diff

# View staged changes
git diff --staged
```

### Branches

```bash
# View branches
git branch -a

# Create branch
git checkout -b feature/new-feature

# Switch branch
git checkout main

# Delete branch
git branch -d feature/new-feature

# Push branch
git push origin feature/new-feature

# Create pull request (GitHub CLI)
gh pr create --title "New feature" --body "Description"

# Merge branch
git merge feature/new-feature
```

### Remote

```bash
# View remotes
git remote -v

# Add remote
git remote add origin https://github.com/user/repo.git

# Push commits
git push origin main

# Pull changes
git pull origin main

# Fetch without merging
git fetch origin

# Push with tags
git push origin --tags

# Push specific branch
git push origin feature/new-feature
```

---

## Environment Management

### .env Files

```bash
# Development
.env.development      # Local development variables
.env.development.local # Machine-specific overrides (gitignored)

# Production
.env.production       # Production variables
.env.production.local # Secret overrides (gitignored)

# Testing
.env.test            # Test environment variables

# Load example template
cp .env.example .env.development
```

### Set Environment Variables

```bash
# Bash/Zsh
export NODE_ENV=production
export ANTHROPIC_API_KEY=sk-...

# Inline
NODE_ENV=production npm start

# From file
source .env.production
npm start

# Using dotenv-cli
npm install -g dotenv-cli
dotenv -e .env.production npm start
```

---

## Debugging

### Enable Debug Logging

```bash
# Full debug output
DEBUG=* npm run dev

# Specific module
DEBUG=histocy:* npm run dev

# Winston logger levels
LOG_LEVEL=debug npm run dev
LOG_LEVEL=info npm run dev
LOG_LEVEL=warn npm run dev
LOG_LEVEL=error npm run dev
```

### Node.js Debugger

```bash
# Start with debugger
node --inspect dist/api/index.js

# Break on startup
node --inspect-brk dist/api/index.js

# Open in Chrome
# Visit chrome://inspect
```

### VS Code Debugging

```json
// .vscode/launch.json
{
  "version": "0.2.0",
  "configurations": [
    {
      "type": "node",
      "request": "launch",
      "name": "Launch Histocy",
      "program": "${workspaceFolder}/dist/api/index.js",
      "preLaunchTask": "npm: build",
      "console": "integratedTerminal"
    }
  ]
}
```

---

## Performance Profiling

### Measure Response Times

```bash
# Using time command
time npm run dev

# Using curl with timing
curl -w "@curl-timing.txt" http://localhost:3000/health

# curl-timing.txt content:
# time_namelookup:  %{time_namelookup}\n
# time_connect:     %{time_connect}\n
# time_appconnect:  %{time_appconnect}\n
# time_pretransfer: %{time_pretransfer}\n
# time_redirect:    %{time_redirect}\n
# time_starttransfer: %{time_starttransfer}\n
# ------
# time_total:       %{time_total}\n
```

### Monitor Resource Usage

```bash
# macOS
# Watch memory/CPU
top -n 1 | grep node

# Linux
ps aux | grep node
top -p $(pgrep -f "node dist/api")

# Docker stats
docker stats histocy-server
```

---

## Useful Shortcuts

```bash
# Quick dev start
alias hdev='npm run dev'
alias htest='npm test'
alias hbuild='npm run build'

# Git shortcuts
alias gst='git status'
alias gaa='git add .'
alias gcm='git commit -m'
alias gps='git push'
alias gpl='git pull'

# Docker shortcuts
alias dcd='docker-compose down'
alias dcu='docker-compose up'
alias dcl='docker-compose logs -f'
```

---

## Common Issues & Solutions

### Port Already in Use

```bash
# Find process using port 3000
lsof -i :3000

# Kill process
kill -9 <PID>

# macOS alternative
sudo lsof -i :3000 | grep LISTEN | awk '{print $2}' | xargs kill -9

# Use different port
PORT=5000 npm run dev
```

### Module Not Found

```bash
# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install

# Clear npm cache
npm cache clean --force
npm install
```

### API Key Issues

```bash
# Verify key is set
echo $ANTHROPIC_API_KEY

# Set in .env.development
echo "ANTHROPIC_API_KEY=sk-..." >> .env.development

# Load and verify
source .env.development
echo $ANTHROPIC_API_KEY
```

---

## Further Help

```bash
# Show all available commands
npm run

# Show TypeScript help
npx tsc --help

# Show Jest help
npm test -- --help

# Show Docker help
docker --help

# Show Docker Compose help
docker-compose --help

# View API documentation
open http://localhost:3000/openapi.yaml
```

---

_Last Updated: April 17, 2026_
_Version: v0.1.0_
