/**
 * Scene Renderer Service
 * Handles rendering of scenes with Three.js visualization and particle effects
 * Generates WebGL-compatible scene data with particle systems
 */

import { Scene, Character } from './sceneGenerator';
import { ParticleEffectsManager, PARTICLE_PRESETS } from './particleEffects';
import { createLogger } from '../utils/logger';

const logger = createLogger('SceneRenderer');

/**
 * Rendered scene data for WebGL visualization
 */
export interface RenderedScene {
  id: string;
  title: string;
  description: string;
  camera: CameraConfig;
  lights: LightConfig[];
  meshes: MeshConfig[];
  particles: ParticleEffectConfig[];
  timeline: TimelineKeyframe[];
  metadata: SceneMetadata;
}

/**
 * Camera configuration
 */
export interface CameraConfig {
  type: 'perspective' | 'orthographic';
  position: [number, number, number];
  target: [number, number, number];
  fov?: number;
  aspect?: number;
  near?: number;
  far?: number;
}

/**
 * Light configuration
 */
export interface LightConfig {
  type: 'directional' | 'point' | 'ambient' | 'spot';
  color: string;
  intensity: number;
  position?: [number, number, number];
  target?: [number, number, number];
  distance?: number;
  angle?: number;
  penumbra?: number;
  decay?: number;
}

/**
 * 3D Mesh configuration
 */
export interface MeshConfig {
  id: string;
  name: string;
  type: 'box' | 'sphere' | 'plane' | 'cylinder' | 'custom';
  position: [number, number, number];
  rotation: [number, number, number];
  scale: [number, number, number];
  material: {
    color: string;
    roughness: number;
    metalness: number;
    emissive: string;
    opacity: number;
  };
  castShadow: boolean;
  receiveShadow: boolean;
}

/**
 * Particle effect configuration for rendering
 */
export interface ParticleEffectConfig {
  id: string;
  name: string;
  type: string;
  particleCount: number;
  position: [number, number, number];
  color: string;
  lifespan: number;
  emissionRate: number;
  startTime: number; // ms from scene start
  endTime: number; // ms from scene start
}

/**
 * Timeline keyframe for animation
 */
export interface TimelineKeyframe {
  time: number; // ms
  events: TimelineEvent[];
}

/**
 * Timeline event
 */
export interface TimelineEvent {
  type: 'character_action' | 'dialogue' | 'particle_event' | 'light_change';
  target: string;
  data: Record<string, unknown>;
  duration: number;
}

/**
 * Scene metadata
 */
export interface SceneMetadata {
  originalScene: Scene;
  generatedAt: string;
  renderDuration: number; // ms
  particleSystemCount: number;
  totalParticles: number;
  complexity: 'low' | 'medium' | 'high';
}

/**
 * Scene Renderer class
 */
export class SceneRenderer {
  private particleManager: ParticleEffectsManager;

  constructor() {
    this.particleManager = new ParticleEffectsManager();
    logger.info('SceneRenderer initialized');
  }

  /**
   * Render a scene with Three.js-compatible data
   */
  async renderScene(scene: Scene): Promise<RenderedScene> {
    const startTime = performance.now();

    logger.info('Starting scene rendering', { sceneId: scene.id, title: scene.title });

    // Generate camera configuration
    const camera = this.generateCameraConfig(scene);

    // Generate lighting
    const lights = this.generateLights(scene);

    // Generate meshes for scene elements
    const meshes = this.generateMeshes(scene);

    // Generate particle effects
    const particles = this.generateParticleEffects(scene);

    // Generate timeline with keyframes
    const timeline = this.generateTimeline(scene, particles);

    const renderDuration = performance.now() - startTime;

    const renderedScene: RenderedScene = {
      id: scene.id,
      title: scene.title,
      description: scene.description,
      camera,
      lights,
      meshes,
      particles,
      timeline,
      metadata: {
        originalScene: scene,
        generatedAt: new Date().toISOString(),
        renderDuration,
        particleSystemCount: particles.length,
        totalParticles: particles.reduce((sum, p) => sum + p.particleCount, 0),
        complexity: this.assessComplexity(meshes, particles)
      }
    };

    logger.info('Scene rendering completed', {
      sceneId: scene.id,
      renderDuration: `${renderDuration.toFixed(2)}ms`,
      particleCount: renderedScene.metadata.totalParticles,
      complexity: renderedScene.metadata.complexity
    });

    return renderedScene;
  }

  /**
   * Generate camera configuration from scene
   */
  private generateCameraConfig(scene: Scene): CameraConfig {
    // Default perspective camera positioned to view the scene
    return {
      type: 'perspective',
      position: [5, 5, 5],
      target: [0, 0, 0],
      fov: 75,
      aspect: 16 / 9,
      near: 0.1,
      far: 1000
    };
  }

  /**
   * Generate lighting setup from scene atmosphere
   */
  private generateLights(scene: Scene): LightConfig[] {
    const lights: LightConfig[] = [];

    // Ambient light based on atmosphere
    lights.push({
      type: 'ambient',
      color: '#ffffff',
      intensity: 0.5
    });

    // Directional light based on time of day
    const timeOfDay = scene.setting.timeOfDay.toLowerCase();
    const isNight = timeOfDay.includes('night') || timeOfDay.includes('dark');
    const isEvening = timeOfDay.includes('evening') || timeOfDay.includes('dusk');

    lights.push({
      type: 'directional',
      color: isNight ? '#1a3a52' : isEvening ? '#ff8844' : '#ffdd88',
      intensity: isNight ? 0.3 : isEvening ? 0.7 : 1.0,
      position: [10, 10, 10],
      target: [0, 0, 0]
    });

    // Additional point lights for atmosphere
    if (scene.visualElements.colors) {
      // Create point light with dominant color
      const dominantColor = scene.visualElements.colors[0] || '#ffffff';
      lights.push({
        type: 'point',
        color: dominantColor,
        intensity: 0.3,
        position: [2, 3, 2],
        distance: 20,
        decay: 2
      });
    }

    return lights;
  }

  /**
   * Generate mesh configurations from scene elements
   */
  private generateMeshes(scene: Scene): MeshConfig[] {
    const meshes: MeshConfig[] = [];

    // Ground plane
    meshes.push({
      id: 'ground',
      name: 'Ground',
      type: 'plane',
      position: [0, -1, 0],
      rotation: [0, 0, 0],
      scale: [20, 1, 20],
      material: {
        color: '#666666',
        roughness: 0.8,
        metalness: 0,
        emissive: '#000000',
        opacity: 1
      },
      castShadow: false,
      receiveShadow: true
    });

    // Create character meshes
    scene.characters.forEach((character, index) => {
      meshes.push({
        id: `character_${character.id}`,
        name: character.name,
        type: 'sphere',
        position: [-2 + index * 2, 0, 0],
        rotation: [0, 0, 0],
        scale: [0.5, 1, 0.5],
        material: {
          color: this.getColorFromAppearance(character.appearance),
          roughness: 0.5,
          metalness: 0,
          emissive: '#000000',
          opacity: 1
        },
        castShadow: true,
        receiveShadow: true
      });
    });

    // Environment geometry based on location
    const locationMeshes = this.generateLocationGeometry(scene.setting.location);
    meshes.push(...locationMeshes);

    return meshes;
  }

  /**
   * Generate particle effects from scene description
   */
  private generateParticleEffects(scene: Scene): ParticleEffectConfig[] {
    const particles: ParticleEffectConfig[] = [];

    // Analyze scene description for particle effects
    const description = scene.description.toLowerCase();
    const atmosphere = scene.setting.atmosphere.toLowerCase();

    // Dust in sunlight
    if (description.includes('dust') || description.includes('particles')) {
      particles.push({
        id: 'dust_light',
        name: 'Dust in Light',
        type: 'dust',
        particleCount: 200,
        position: [0, 2, 0],
        color: '#d4a574',
        lifespan: 5000,
        emissionRate: 50,
        startTime: 0,
        endTime: Number.MAX_VALUE
      });
    }

    // Fire/flames
    if (description.includes('fire') || description.includes('flame') || atmosphere.includes('fire')) {
      particles.push({
        id: 'fire_effect',
        name: 'Fireplace',
        type: 'fire',
        particleCount: 200,
        position: [0, 1, -3],
        color: '#ff6600',
        lifespan: 2000,
        emissionRate: 100,
        startTime: 0,
        endTime: Number.MAX_VALUE
      });
    }

    // Rain/water
    if (description.includes('rain') || description.includes('water') || atmosphere.includes('rain')) {
      particles.push({
        id: 'rain_effect',
        name: 'Rainfall',
        type: 'rain',
        particleCount: 500,
        position: [0, 8, 0],
        color: '#4da6ff',
        lifespan: 3000,
        emissionRate: 200,
        startTime: 0,
        endTime: Number.MAX_VALUE
      });
    }

    // Magical effects
    if (description.includes('magic') || description.includes('spell')) {
      particles.push({
        id: 'magic_effect',
        name: 'Magical Aura',
        type: 'magic',
        particleCount: 150,
        position: [0, 1, 0],
        color: '#9933ff',
        lifespan: 3000,
        emissionRate: 80,
        startTime: 0,
        endTime: Number.MAX_VALUE
      });
    }

    // Star/night effects
    if (atmosphere.includes('night') || atmosphere.includes('dark')) {
      particles.push({
        id: 'stars',
        name: 'Starfield',
        type: 'stars',
        particleCount: 300,
        position: [0, 10, 0],
        color: '#ffffff',
        lifespan: 10000,
        emissionRate: 30,
        startTime: 0,
        endTime: Number.MAX_VALUE
      });
    }

    return particles;
  }

  /**
   * Generate timeline with animation keyframes
   */
  private generateTimeline(scene: Scene, particles: ParticleEffectConfig[]): TimelineKeyframe[] {
    const keyframes: TimelineKeyframe[] = [];

    // Scene start
    keyframes.push({
      time: 0,
      events: [
        {
          type: 'particle_event',
          target: 'all_particles',
          data: { action: 'start' },
          duration: 500
        }
      ]
    });

    // Character dialogues
    scene.dialogue.forEach((dialogue, index) => {
      const timeOffset = (index / scene.dialogue.length) * 10000; // Spread over 10 seconds
      keyframes.push({
        time: timeOffset,
        events: [
          {
            type: 'dialogue',
            target: dialogue.characterId,
            data: {
              text: dialogue.text,
              emotion: dialogue.emotion
            },
            duration: 2000
          }
        ]
      });
    });

    // Scene end
    keyframes.push({
      time: 10000,
      events: [
        {
          type: 'particle_event',
          target: 'all_particles',
          data: { action: 'fade_out' },
          duration: 2000
        }
      ]
    });

    return keyframes;
  }

  /**
   * Generate location-specific geometry
   */
  private generateLocationGeometry(location: string): MeshConfig[] {
    const meshes: MeshConfig[] = [];
    const loc = location.toLowerCase();

    // Castle/fortress
    if (loc.includes('castle') || loc.includes('fortress') || loc.includes('fort')) {
      meshes.push({
        id: 'structure_walls',
        name: 'Stone Walls',
        type: 'box',
        position: [0, 2, -5],
        rotation: [0, 0, 0],
        scale: [8, 4, 1],
        material: {
          color: '#666666',
          roughness: 0.9,
          metalness: 0,
          emissive: '#000000',
          opacity: 1
        },
        castShadow: true,
        receiveShadow: true
      });
    }

    // Room/indoor
    if (loc.includes('room') || loc.includes('house') || loc.includes('hall')) {
      meshes.push({
        id: 'structure_walls',
        name: 'Interior Walls',
        type: 'box',
        position: [0, 1.5, 0],
        rotation: [0, 0, 0],
        scale: [10, 3, 10],
        material: {
          color: '#8b7355',
          roughness: 0.7,
          metalness: 0,
          emissive: '#000000',
          opacity: 1
        },
        castShadow: true,
        receiveShadow: true
      });
    }

    // Outdoor/landscape
    if (
      loc.includes('forest') ||
      loc.includes('field') ||
      loc.includes('mountain') ||
      loc.includes('landscape')
    ) {
      meshes.push({
        id: 'environment_terrain',
        name: 'Terrain',
        type: 'plane',
        position: [0, 0, 0],
        rotation: [0, 0, 0],
        scale: [30, 1, 30],
        material: {
          color: '#3d6b2f',
          roughness: 0.8,
          metalness: 0,
          emissive: '#000000',
          opacity: 1
        },
        castShadow: false,
        receiveShadow: true
      });
    }

    return meshes;
  }

  /**
   * Assess scene complexity
   */
  private assessComplexity(meshes: MeshConfig[], particles: ParticleEffectConfig[]): 'low' | 'medium' | 'high' {
    const meshCount = meshes.length;
    const particleCount = particles.reduce((sum, p) => sum + p.particleCount, 0);

    const totalElements = meshCount + particleCount / 100;

    if (totalElements < 20) return 'low';
    if (totalElements < 50) return 'medium';
    return 'high';
  }

  /**
   * Extract color from character appearance
   */
  private getColorFromAppearance(appearance: string): string {
    const appearance_lower = appearance.toLowerCase();

    if (appearance_lower.includes('red')) return '#cc0000';
    if (appearance_lower.includes('blue')) return '#0066cc';
    if (appearance_lower.includes('green')) return '#00cc00';
    if (appearance_lower.includes('white') || appearance_lower.includes('pale'))
      return '#ffffff';
    if (appearance_lower.includes('black') || appearance_lower.includes('dark'))
      return '#1a1a1a';
    if (appearance_lower.includes('gold') || appearance_lower.includes('yellow'))
      return '#ffdd00';
    if (appearance_lower.includes('brown')) return '#8b4513';

    // Default: skin tone
    return '#c69c6d';
  }
}

export const createSceneRenderer = () => new SceneRenderer();
