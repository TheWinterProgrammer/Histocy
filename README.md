# Histocy — AI Historical Scene Recreation & Character Chat

> Import historical documents → AI generates immersive scenes → Chat with historical characters

## 🎭 Concept

**Histocy** recreates historical moments as interactive AI-generated scenes with particle effects and authentic character dialogue.

### Features
- 📜 **Document Import** — Upload historical texts, documents, images
- 🎨 **Scene Generation** — AI creates visual scenes from historical context (Remotion + Three.js)
- 💬 **Character Chat** — Dialogue with AI-powered historical figures (Claude backend)
- ✨ **Particle Effects** — Dynamic animations (same as PyroNet)
- 🔍 **Scene Description** — Auto-generated scene narratives
- 📊 **Dashboard** — Manage documents, scenes, characters (like PyroNet)

## 📁 Project Structure

```
Histocy/
├── src/
│   ├── components/     # React components (Dashboard, Scene Viewer, Chat)
│   ├── services/       # AI services (Scene generation, character chat)
│   ├── hooks/          # Custom React hooks
│   └── types/          # TypeScript interfaces
├── scenes/             # Generated scene data (JSON)
├── public/             # Static assets
├── docs/               # Documentation
├── scripts/            # Build, deploy, research scripts
├── research/           # Historical research notes
└── README.md
```

## 🛠 Tech Stack

| Layer | Tech |
|-------|------|
| **Frontend** | React + TypeScript |
| **Visualization** | Remotion (video) + Three.js (3D scenes) |
| **AI Services** | Claude (dialogue), Veo 2 (video generation) |
| **Backend** | Node.js/Express + Firebase |
| **Database** | Firestore (documents, scenes, character contexts) |
| **Particle FX** | Particle systems (similar to PyroNet) |

## 🚀 Workflow

```
1. Upload Historical Document
   ↓
2. AI Analyzes Context (Claude)
   ↓
3. Generate Scene Description
   ↓
4. Render Visual Scene (Remotion + Three.js)
   ↓
5. Add Particle Effects
   ↓
6. Create Character Dialogue Index
   ↓
7. Chat Interface Ready (Claude as characters)
```

## 📊 Dashboard Features

- **Document Manager** — Upload, tag, search historical documents
- **Scene Gallery** — Browse generated scenes with metadata
- **Character Manager** — View character profiles + dialogue history
- **Scene Builder** — Configure scene parameters, effects, music
- **Chat Interface** — Talk to historical figures in context

## 🎬 Scene Description System

Auto-generated from historical documents + AI:

```json
{
  "id": "scene-001",
  "title": "Fall of the Berlin Wall, November 1989",
  "date": "1989-11-09",
  "location": "Berlin-Mitte, Brandenburg Gate",
  "description": "The wall crumbles as thousands celebrate...",
  "characters": ["Ronald Reagan", "Mikhail Gorbachev", "Helmut Kohl"],
  "particleEffects": ["confetti", "light_rays", "crowd_dust"],
  "musicTrack": "uplifting-classical.mp3",
  "duration": 120,
  "videoUrl": "s3://histocy-scenes/001.mp4"
}
```

## 💬 Character Chat API

```
POST /api/chat
{
  "sceneId": "scene-001",
  "character": "Ronald Reagan",
  "userMessage": "What were you feeling at this moment?",
  "context": {...scene context...}
}

Response:
{
  "characterResponse": "This is one of the greatest moments...",
  "confidence": 0.92,
  "historicalAccuracy": 0.85
}
```

## 📚 Existing Similar Projects

Research notes:
- **Replika** — AI character chat (but modern, not historical)
- **Dreams of an Inmate** — Interactive historical storytelling (indie game)
- **Timetravel VR** — VR historical simulations
- **Wikiwalk** — AI-powered historical narrative generation
- **Character.AI** — General character roleplay (not history-focused)

**Gap:** No major product combines historical document import + AI scene generation + authentic character chat.

## 🔄 Hourly Research Loop

Cron job updates `research/histocy-research.md` with:
- New historical AI papers
- Similar projects/competitors
- Particle effect techniques
- Claude dialogue optimization tips

## 🎯 MVP Scope (Phase 1)

- [ ] Document upload & storage
- [ ] Basic scene description generation
- [ ] Character dialogue system (Claude)
- [ ] Scene rendering (Remotion video)
- [ ] Dashboard UI
- [ ] Chat interface

## 📈 Future Phases

- **Phase 2:** 3D scene rendering (Three.js + particle effects)
- **Phase 3:** Multiplayer historical scenes
- **Phase 4:** VR/AR support
- **Phase 5:** Custom model training on historical documents

---

**Status:** 🟢 Just created (2026-04-16)
**Owner:** Claude (main agent)
**Repository:** https://github.com/TheWinterProgrammer/Histocy
