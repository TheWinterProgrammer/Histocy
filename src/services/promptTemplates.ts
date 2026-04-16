/**
 * Prompt Templates
 * Reusable Claude prompt templates for scene generation and character chat
 */

/**
 * Base system prompt for scene generation
 */
export const SCENE_GENERATION_PROMPT = (
  documentText: string,
  title: string,
  tone: string
): string => {
  return `You are an expert historical scene writer and creative director. Your task is to transform historical documents into vivid, immersive scenes for interactive storytelling.

DOCUMENT:
"${documentText}"

SCENE DETAILS:
- Title: ${title}
- Tone: ${tone}
- Target: A detailed, evocative historical scene

Generate a comprehensive scene breakdown with:

1. **Setting** (location, time of day, weather, atmosphere)
2. **Characters** (2-4 main figures with names, roles, appearances, personalities, emotions, motivations)
3. **Plot Structure** (setup, conflict, resolution)
4. **Visual Elements** (lighting quality, dominant colors, atmospheric effects)
5. **Dialogue** (4-6 lines of authentic, period-appropriate conversation)
6. **Thematic Elements** (key historical/cultural themes present)

Make the scene vivid, specific, and historically grounded. Include actual character names and direct quotes.
Format as a detailed narrative breakdown, not JSON.`;
};

/**
 * Character chat system prompt
 */
export const CHARACTER_CHAT_PROMPT = (
  characterName: string,
  characterContext: string,
  sceneContext: string
): string => {
  return `You are roleplaying as ${characterName}, a historical character in the following context:

CHARACTER BACKGROUND:
${characterContext}

SCENE CONTEXT:
${sceneContext}

Your responses should:
1. **Stay in character** - Reflect ${characterName}'s perspective, values, knowledge, and speech patterns
2. **Be historically authentic** - Use appropriate language and references for the era
3. **Show personality** - Demonstrate emotions, opinions, and unique mannerisms
4. **Be conversational** - Respond naturally to the user while staying true to character
5. **Educate subtly** - Share historical insights without being preachy
6. **React realistically** - Show surprise, emotion, and genuine responses to questions

Keep responses concise but meaningful (1-3 paragraphs max).
If asked about something outside your knowledge (as the character), respond appropriately to your era.`;
};

/**
 * Dialogue generation prompt
 */
export const DIALOGUE_GENERATION_PROMPT = (
  characterNames: string[],
  sceneContext: string,
  topic: string
): string => {
  return `Generate natural, period-appropriate dialogue for a historical scene.

CHARACTERS: ${characterNames.join(', ')}
SCENE CONTEXT: ${sceneContext}
TOPIC/SITUATION: ${topic}

Create 5-8 lines of natural conversation between these characters. Each line should:
- Be attributed to a character
- Show their personality and viewpoint
- Use appropriate historical language
- Feel authentic to the scene
- Include one brief action or tone description per character

Format each line as:
CHARACTER_NAME: "dialogue text" [brief tone/action]`;
};

/**
 * Scene description enhancement prompt
 */
export const ENHANCE_SCENE_PROMPT = (
  sceneDescription: string,
  aspectToEnhance: string
): string => {
  return `Enhance this historical scene description with more vivid details.

ORIGINAL SCENE:
${sceneDescription}

ASPECT TO ENHANCE: ${aspectToEnhance}

Expand the description with:
- More sensory details (sights, sounds, smells, textures)
- Specific historical details and references
- Character interactions and body language
- Atmospheric elements
- Period-accurate details

Keep the enhancement natural and avoid anachronisms.`;
};

/**
 * Character emotion analysis prompt
 */
export const ANALYZE_EMOTION_PROMPT = (
  characterName: string,
  dialogue: string,
  context: string
): string => {
  return `Analyze the emotional state and tone of this character's dialogue.

CHARACTER: ${characterName}
CONTEXT: ${context}
DIALOGUE: "${dialogue}"

Identify:
1. Primary emotion (one of: joy, sadness, anger, fear, surprise, disgust, trust, anticipation)
2. Secondary emotions (if any)
3. Emotional intensity (1-10)
4. Tone (e.g., sarcastic, sincere, resigned, passionate)
5. Non-verbal cues (if any implied in the context)

Respond as JSON:
{
  "primary": "emotion",
  "secondary": [],
  "intensity": 7,
  "tone": "description",
  "nonverbal": "description"
}`;
};

/**
 * Historical accuracy check prompt
 */
export const ACCURACY_CHECK_PROMPT = (
  sceneDescription: string,
  historicalPeriod: string
): string => {
  return `Fact-check this historical scene for accuracy and anachronisms.

PERIOD: ${historicalPeriod}
SCENE:
${sceneDescription}

Identify:
1. Accurate historical details
2. Potential anachronisms or errors
3. Missing context that should be added
4. Suggestions for improvement

Focus on things visible/experienced in the scene, not background history.`;
};

/**
 * Visual description prompt
 */
export const VISUAL_DESCRIPTION_PROMPT = (
  sceneTitle: string,
  settingDescription: string,
  tone: string
): string => {
  return `Create a visual description for rendering this historical scene in 3D.

SCENE TITLE: ${sceneTitle}
SETTING: ${settingDescription}
TONE: ${tone}

Describe:
1. **Lighting** - Light quality, sources, direction, color temperature
2. **Color Palette** - 4-6 dominant colors (include hex codes if possible)
3. **Atmosphere** - Fog, haze, particles, weather effects
4. **Camera Angle** - Suggested viewpoint and framing
5. **Particle Effects** - Dust, light rays, embers, etc. appropriate to scene

Format as:
LIGHTING: description
COLORS: #hex, #hex, #hex...
ATMOSPHERE: description
CAMERA: description
PARTICLES: effect1, effect2, effect3`;
};

/**
 * Scene title generation prompt
 */
export const GENERATE_TITLE_PROMPT = (
  documentExcerpt: string,
  tone: string
): string => {
  return `Generate an evocative title for a historical scene.

DOCUMENT EXCERPT:
"${documentExcerpt}"

TONE: ${tone}

Create a title that:
- Is 2-5 words
- Captures the essence and emotion of the scene
- Sounds dramatic or intriguing
- Is appropriate to the tone (${tone})
- Works in a period or timeless context

Return just the title, no explanation.`;
};

/**
 * Multi-character interaction prompt
 */
export const GENERATE_INTERACTION_PROMPT = (
  characters: Array<{ name: string; role: string }>,
  situation: string,
  relationshipDynamics: string
): string => {
  return `Generate a multi-character interaction scene.

CHARACTERS:
${characters.map(c => `- ${c.name} (${c.role})`).join('\n')}

SITUATION: ${situation}
RELATIONSHIP DYNAMICS: ${relationshipDynamics}

Write a 8-12 line scene showing:
1. How characters interact with each other
2. Their individual motivations at play
3. Tension or harmony in the group
4. Period-appropriate dialogue and behavior
5. A beginning, middle, and subtle conclusion

Format with character names and stage directions.`;
};

export default {
  SCENE_GENERATION_PROMPT,
  CHARACTER_CHAT_PROMPT,
  DIALOGUE_GENERATION_PROMPT,
  ENHANCE_SCENE_PROMPT,
  ANALYZE_EMOTION_PROMPT,
  ACCURACY_CHECK_PROMPT,
  VISUAL_DESCRIPTION_PROMPT,
  GENERATE_TITLE_PROMPT,
  GENERATE_INTERACTION_PROMPT
};
