/**
 * Content Validator Service
 * Validates historical accuracy and content quality of generated scenes
 */

import Anthropic from '@anthropic-ai/sdk';
import { createLogger } from '../utils/logger';
import { Scene } from './sceneGenerator';

const logger = createLogger('ContentValidator');

/**
 * Validation report
 */
export interface ValidationReport {
  isAccurate: boolean;
  confidence: number;
  anachronisms: string[];
  historicalNotes: string[];
  recommendations: string[];
  summary: string;
}

/**
 * Content Quality Report
 */
export interface QualityReport {
  overallScore: number; // 0-100
  characterDevelopment: number;
  dialogueQuality: number;
  historicalContext: number;
  visualDescription: number;
  issues: string[];
  strengths: string[];
  suggestions: string[];
}

/**
 * ContentValidator class
 * Validates generated content for accuracy and quality
 */
export class ContentValidator {
  private client: Anthropic;
  private model: string = 'claude-3-5-sonnet-20241022';

  constructor() {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      throw new Error('ANTHROPIC_API_KEY environment variable is not set');
    }
    this.client = new Anthropic({ apiKey });
  }

  /**
   * Validate historical accuracy of a scene
   */
  async validateHistoricalAccuracy(
    scene: Scene,
    historicalContext: string
  ): Promise<ValidationReport> {
    logger.info('Validating historical accuracy', {
      sceneId: scene.id,
      title: scene.title
    });

    const prompt = `You are a historian. Review this historical scene for accuracy and anachronisms.

SCENE:
Title: ${scene.title}
Setting: ${scene.setting.location}, ${scene.setting.timeOfDay}
Characters: ${scene.characters.map(c => `${c.name} (${c.role})`).join(', ')}
Plot: ${scene.plot.setup}

HISTORICAL CONTEXT:
${historicalContext}

Evaluate:
1. Are the characters and roles historically accurate?
2. Are there any anachronisms (things out of time)?
3. Is the setting accurate to the period?
4. Are the character interactions plausible?
5. Any missing historical context?

Respond as JSON:
{
  "isAccurate": boolean,
  "confidence": 0-100,
  "anachronisms": ["item1", "item2"],
  "historicalNotes": ["note1", "note2"],
  "recommendations": ["suggestion1"],
  "summary": "brief assessment"
}`;

    try {
      const message = await this.client.messages.create({
        model: this.model,
        max_tokens: 1000,
        messages: [{ role: 'user', content: prompt }]
      });

      const responseText = message.content[0].type === 'text' ? message.content[0].text : '';
      return this.parseValidationReport(responseText);
    } catch (error) {
      logger.error('Validation failed', error as Error);
      // Return default if validation fails
      return {
        isAccurate: true,
        confidence: 0,
        anachronisms: [],
        historicalNotes: ['Validation could not be completed'],
        recommendations: [],
        summary: 'Manual review recommended'
      };
    }
  }

  /**
   * Assess quality of generated content
   */
  async assessQuality(scene: Scene): Promise<QualityReport> {
    logger.info('Assessing content quality', {
      sceneId: scene.id,
      characterCount: scene.characters.length
    });

    const prompt = `You are a creative writing and historical fiction expert. Assess the quality of this generated scene.

SCENE:
Title: ${scene.title}
Description: ${scene.description}
Characters: ${scene.characters.length}
Dialogue: ${scene.dialogue.length} lines
Setting: ${scene.setting.atmosphere}

Score (0-100) and evaluate:
1. Character Development - Are characters distinct and well-developed?
2. Dialogue Quality - Is dialogue natural and authentic?
3. Historical Context - Is the scene grounded in history?
4. Visual Description - Are visuals vivid and evocative?
5. Overall Coherence - Does the scene feel complete and engaging?

Respond as JSON:
{
  "overallScore": 75,
  "characterDevelopment": 75,
  "dialogueQuality": 70,
  "historicalContext": 80,
  "visualDescription": 70,
  "issues": ["issue1"],
  "strengths": ["strength1"],
  "suggestions": ["suggestion1"]
}`;

    try {
      const message = await this.client.messages.create({
        model: this.model,
        max_tokens: 1000,
        messages: [{ role: 'user', content: prompt }]
      });

      const responseText = message.content[0].type === 'text' ? message.content[0].text : '';
      return this.parseQualityReport(responseText);
    } catch (error) {
      logger.error('Quality assessment failed', error as Error);
      return {
        overallScore: 0,
        characterDevelopment: 0,
        dialogueQuality: 0,
        historicalContext: 0,
        visualDescription: 0,
        issues: ['Assessment failed'],
        strengths: [],
        suggestions: []
      };
    }
  }

  /**
   * Check for problematic content
   */
  async checkContentSafety(scene: Scene): Promise<{
    isSafe: boolean;
    issues: string[];
    recommendations: string[];
  }> {
    logger.info('Checking content safety', {
      sceneId: scene.id
    });

    // Check for potentially problematic elements
    const dialogue = scene.dialogue.map(d => d.text).join('\n');
    const description = scene.description;

    const issues: string[] = [];

    // Check for excessive violence references
    const violencePatterns = /(?:kill|murder|slaughter|massacre|genocide|torture|mutilate)/gi;
    const violenceMatches = dialogue.match(violencePatterns) || [];
    if (violenceMatches.length > 5) {
      issues.push('High frequency of violent references');
    }

    // Check for hate speech patterns (simplified)
    const hateSpeechPatterns = /(?:hate|despise)\s+(?:all\s+)?(?:people|folk|folk|race|tribe|group)/gi;
    if (hateSpeechPatterns.test(dialogue)) {
      issues.push('Potential offensive content');
    }

    logger.info('Content safety check complete', {
      isSafe: issues.length === 0,
      issueCount: issues.length
    });

    return {
      isSafe: issues.length === 0,
      issues,
      recommendations: issues.length > 0 ? ['Review and moderate content before publishing'] : []
    };
  }

  /**
   * Parse validation report from Claude response
   */
  private parseValidationReport(response: string): ValidationReport {
    try {
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error('No JSON found');

      const data = JSON.parse(jsonMatch[0]);
      return {
        isAccurate: data.isAccurate ?? true,
        confidence: data.confidence ?? 0,
        anachronisms: Array.isArray(data.anachronisms) ? data.anachronisms : [],
        historicalNotes: Array.isArray(data.historicalNotes) ? data.historicalNotes : [],
        recommendations: Array.isArray(data.recommendations) ? data.recommendations : [],
        summary: data.summary ?? 'No summary available'
      };
    } catch (error) {
      logger.warn('Failed to parse validation report', { error });
      return {
        isAccurate: true,
        confidence: 0,
        anachronisms: [],
        historicalNotes: [],
        recommendations: [],
        summary: 'Parse error'
      };
    }
  }

  /**
   * Parse quality report from Claude response
   */
  private parseQualityReport(response: string): QualityReport {
    try {
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error('No JSON found');

      const data = JSON.parse(jsonMatch[0]);
      return {
        overallScore: data.overallScore ?? 0,
        characterDevelopment: data.characterDevelopment ?? 0,
        dialogueQuality: data.dialogueQuality ?? 0,
        historicalContext: data.historicalContext ?? 0,
        visualDescription: data.visualDescription ?? 0,
        issues: Array.isArray(data.issues) ? data.issues : [],
        strengths: Array.isArray(data.strengths) ? data.strengths : [],
        suggestions: Array.isArray(data.suggestions) ? data.suggestions : []
      };
    } catch (error) {
      logger.warn('Failed to parse quality report', { error });
      return {
        overallScore: 0,
        characterDevelopment: 0,
        dialogueQuality: 0,
        historicalContext: 0,
        visualDescription: 0,
        issues: ['Parse error'],
        strengths: [],
        suggestions: []
      };
    }
  }
}

export default ContentValidator;
