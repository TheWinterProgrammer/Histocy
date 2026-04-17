# Content Strategy - Histocy

Guide for generating high-quality historical content and managing scene quality.

## Content Generation Framework

### Scene Generation Pipeline

```
Input Document → Validation → Scene Generation → Enhancement → Caching
     ↓
  Validation
  - Checks for plagiarism indicators
  - Validates document length (100-10000 words)
  - Ensures English language
  - Checks for sensitive content
```

### Quality Tiers

#### Tier 1: Basic Scene
- Title and description
- 2-3 main characters
- Setting and atmosphere
- Simple particle effects
- **Generation time**: ~5-10 seconds
- **Use case**: Quick exploration, testing

#### Tier 2: Enhanced Scene (Default)
- All Tier 1 features
- Expanded character backstories
- 3-5 supporting characters
- Dialogue suggestions
- Historical notes
- Sound design framework
- **Generation time**: ~15-20 seconds
- **Use case**: Primary scene creation

#### Tier 3: Premium Scene
- All Tier 2 features
- Detailed location information
- Multi-scene structure
- Video composition suggestions
- Advanced particle effects
- Cinematography notes
- Character relationship mapping
- **Generation time**: ~30-40 seconds
- **Use case**: Professional content creation, video production

---

## Historical Accuracy Standards

### Research Requirements

Before generation, ensure:

1. **Period Verification**
   - Confirm dates and timeframe
   - Verify historical events mentioned
   - Check for anachronisms

2. **Character Authenticity**
   - Use real historical figures when appropriate
   - Ensure roles match historical records
   - Verify relationships and interactions

3. **Setting Accuracy**
   - Confirm geographical details
   - Verify architectural features of period
   - Check social/political context

### Anachronism Detection

The `ContentValidator` service checks for:

```typescript
// Common anachronisms
const anachronisms = [
  // Technology
  { term: 'phone', before: 1876 },
  { term: 'computer', before: 1943 },
  { term: 'electricity', before: 1879 },
  
  // Culture
  { term: 'jazz', before: 1900 },
  { term: 'rock and roll', before: 1954 },
  
  // Food/Goods
  { term: 'potato', before: 1570 }, // Americas
  { term: 'tomato', before: 1520 }, // Americas
  
  // Concepts
  { term: 'feminism', before: 1890 },
  { term: 'socialism', before: 1840 }
];
```

### Accuracy Scoring

Quality score is calculated as:

```
accuracy_score = (research_depth × 0.4) + 
                 (historical_authenticity × 0.35) + 
                 (cultural_appropriateness × 0.25)

Score Range: 0-100
Target: >80 for publication
```

---

## Character Development

### Character Profile Template

```typescript
interface CharacterProfile {
  name: string;
  historicalContext: {
    realPerson?: boolean;
    historicalRecord?: string;
    lifespan?: string;
    achievements: string[];
  };
  
  psychologicalProfile: {
    primaryMotivation: string;
    conflictingGoals: string[];
    fears: string[];
    desires: string[];
    secrets: string[];
  };
  
  relationshipMap: {
    character: string;
    relationship: string;
    dynamic: string;
    conflict?: string;
  }[];
  
  archetypeAlignment: string; // Hero, Shadow, Mentor, etc.
  characterGrowth: {
    startingBelief: string;
    catalyticEvent: string;
    transformation: string;
    endingBelief: string;
  };
}
```

### Multi-Character Interaction

For scenes with 3+ characters, generate:

1. **Conflict Matrix** - Tensions between pairs
2. **Alliances** - Who supports whom
3. **Power Dynamics** - Who has authority
4. **Communication Patterns** - How they interact
5. **Shared History** - Common experiences

Example (Roman Empire Scene):

```
Emperor Augustus
├─ Conflict with: Senate (political opposition)
├─ Alliance with: Octavian (trusted general)
├─ Power Dynamic: Supreme authority
├─ Communication: Formal, commanding
└─ History: Rose to power through civil war

Senate Representatives
├─ Conflict with: Augustus (threatened position)
├─ Alliance with: Each other (collective power)
├─ Power Dynamic: Diminished authority
├─ Communication: Formal, cautious
└─ History: Reduced from republic to ceremonial
```

---

## Setting & Atmosphere

### Environmental Details Checklist

For each scene setting, document:

- **Geography**
  - Landscape features (mountains, rivers, plains)
  - Proximity to major cities
  - Climate and weather patterns
  - Seasonal context

- **Architecture**
  - Building styles of the period
  - Construction materials available
  - Interior layout and furnishings
  - Decorative elements

- **Sensory Details**
  - Sounds (natural, urban, activities)
  - Smells (cooking, animals, industry)
  - Textures (materials, clothing)
  - Lighting (natural, artificial sources)

- **Cultural Markers**
  - Language and dialects
  - Dress codes and fashion
  - Religious or spiritual symbols
  - Trade goods and commerce

### Atmosphere Generation

Tone/Atmosphere combinations:

```typescript
const atmosphereMatrix = {
  dramatic: [
    'tension and conflict',
    'high stakes',
    'emotional intensity',
    'foreshadowing'
  ],
  melancholic: [
    'loss and longing',
    'faded glory',
    'quiet reflection',
    'wistfulness'
  ],
  triumphant: [
    'celebration',
    'achievement',
    'hope and possibility',
    'grand scale'
  ],
  mysterious: [
    'hidden truths',
    'secrets and intrigue',
    'unknown threats',
    'discovery'
  ],
  suspenseful: [
    'danger imminent',
    'moral dilemmas',
    'betrayal risks',
    'uncertain outcomes'
  ]
};
```

---

## Dialogue Quality Standards

### Authentic Speech Patterns

For historical dialogue:

1. **Period-Appropriate Vocabulary**
   - Avoid modern slang and phrases
   - Use formal registers when appropriate
   - Incorporate period-specific terms
   - Maintain historical accuracy

2. **Character Voice**
   - Different characters have distinct speech patterns
   - Education level affects vocabulary/grammar
   - Social class influences politeness/formality
   - Age affects reference points and knowledge

3. **Pacing and Structure**
   - Short, punchy exchanges for tension
   - Longer speeches for authority/wisdom
   - Interruptions for conflict
   - Pauses for emotion

### Dialogue Patterns by Period

```
Ancient Rome (27 BCE - 476 CE):
- Formal Latin-influenced English
- Respect for rank and title
- References to gods and fate
- Logic and rhetoric valued

Medieval Period (500-1500):
- Heavy religious references
- Formal titles and honors
- Superstition and folk beliefs
- Oral storytelling traditions

Renaissance (1300s-1600s):
- Educational references
- Philosophical discourse
- Artistic and scientific interest
- Emerging national languages

Victorian Era (1837-1901):
- Highly formal speech
- Euphemistic language
- Class distinctions pronounced
- Propriety paramount
```

---

## Visual & Audio Design

### Particle Effects Strategy

Tier 1 (Basic):
- Dust motes
- Light rays
- Simple fog

Tier 2 (Enhanced):
- + Sparkles
- + Embers
- + Smoke

Tier 3 (Premium):
- + Rain effects
- + Snow effects
- + Custom particle behaviors

### Sound Design Framework

For each scene, specify:

1. **Ambient Layer**
   - Background environmental sounds
   - Volume: 20-30% mix level
   - Continuous or looping

2. **Effect Layer**
   - Specific triggered sounds
   - Volume: 30-50% mix level
   - Response to scene events

3. **Music Layer**
   - Period-appropriate style
   - Emotional tone matching
   - Volume: 20-30% mix level
   - BPM and instrumentation

### Color Palette Strategy

Historical period color associations:

```
Ancient Rome: Gold, crimson, purple, marble white
Medieval: Deep blues, golds, burgundy, stone gray
Renaissance: Rich saturated colors, gold leaf accents
Victorian: Dark jewel tones, ivory, gilt
Industrial: Grays, blacks, rust, steel blue
```

---

## Publishing & Distribution

### Content Validation Checklist

Before publishing a scene:

- [ ] Historical accuracy verified (>80% score)
- [ ] No obvious anachronisms detected
- [ ] Characters properly developed
- [ ] Dialogue appropriate to period
- [ ] Atmosphere clearly established
- [ ] Sensory details vivid
- [ ] Violence/sensitive content flagged if needed
- [ ] Spelling and grammar checked
- [ ] Images/media properly attributed
- [ ] Metadata complete (title, tags, description)

### Metadata Requirements

```typescript
interface SceneMetadata {
  title: string;
  slug: string; // URL-friendly version
  description: string; // 50-200 chars
  
  historicalContext: {
    period: string;
    location: string;
    realEventsReference?: string;
    accuracyLevel: 'low' | 'medium' | 'high';
  };
  
  contentWarnings: string[]; // Violence, trauma, etc.
  tags: string[]; // 3-10 tags
  genre: string[]; // Historical, dramatic, etc.
  
  author: string;
  version: string;
  createdAt: string;
  updatedAt: string;
  
  stats: {
    characterCount: number;
    sceneCount: number;
    estimatedReadTime: number; // minutes
    generatedTimeMs: number;
  };
}
```

### SEO Optimization

For scene discoverability:

```
Title: [Specific Time Period] + [Key Historical Event/Figure]
       Example: "The Fall of Constantinople, 1453"

Description: Include who, what, when, where, why
            Example: "Experience the final days of Byzantine 
            Constantinople as Ottoman forces breach the walls..."

Tags: Period, location, key figures, themes
      Example: #Constantinople #Ottoman #1453 #Byzantine 
               #Military #Drama
```

---

## Quality Metrics & Monitoring

### Track These Metrics

```typescript
interface QualityMetrics {
  // Content Quality
  accuracyScore: number; // 0-100
  characterDepth: number; // 0-100
  dialogueQuality: number; // 0-100
  atmosphereImmersion: number; // 0-100
  
  // User Engagement
  viewCount: number;
  averageTimeSpent: number; // seconds
  replayRate: number; // % who revisit
  shareCount: number;
  
  // Performance
  generationTime: number; // milliseconds
  cachHitRate: number; // %
  errorRate: number; // %
  
  // Feedback
  avgUserRating: number; // 0-5
  userComments: number;
  reportedIssues: number;
}
```

### Benchmarks

Target metrics for Tier 2 scenes:

- Accuracy Score: >80
- Character Depth: >75
- User Rating: >4.0/5.0
- Generation Time: <20 seconds
- Cache Hit Rate: >50%

---

## Content Moderation

### Flagged Content Types

1. **Historical Sensitivities**
   - Accurate but disturbing historical violence
   - Period-appropriate but offensive language
   - Culturally sensitive topics

2. **Potentially Harmful**
   - Excessive graphic violence
   - Hate speech or discrimination
   - Explicit sexual content
   - Real trauma/genocide glorification

3. **Misinformation**
   - Deliberate historical distortion
   - False attribution to real figures
   - Conspiracy theories as fact

### Moderation Workflow

```
Scene Generated
    ↓
Auto-validate (ContentValidator)
    ↓
Flag if issues → Manual Review
    ↓
Approve/Reject/Request Changes
    ↓
Publish or Archive
```

---

## Future Content Features (v0.3.0+)

- [ ] Multi-scene narratives
- [ ] Character genealogy tracking
- [ ] Period-specific language models
- [ ] Academic source citations
- [ ] Community content rating
- [ ] Collaborative scene editing
- [ ] Historical photo integration
- [ ] Interactive timeline views

---

_Last Updated: April 17, 2026_
_Version: v0.1.0_
