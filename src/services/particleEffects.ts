/**
 * Particle Effects Service
 * Generates and manages Three.js particle systems for scene visualization
 * Handles dust, light, fire, water, magical effects, and environmental particles
 */

import * as THREE from 'three';
import { createLogger } from '../utils/logger';

const logger = createLogger('ParticleEffects');

/**
 * Particle system configuration
 */
export interface ParticleSystemConfig {
  type:
    | 'dust'
    | 'smoke'
    | 'fire'
    | 'water'
    | 'magic'
    | 'stars'
    | 'rain'
    | 'snow'
    | 'custom';
  particleCount: number;
  position: [number, number, number];
  velocity?: [number, number, number];
  acceleration?: [number, number, number];
  lifespan?: number; // milliseconds
  size?: number;
  color?: string;
  opacity?: number;
  emissionRate?: number; // particles per second
  spread?: number; // cone angle in degrees
  velocity_variance?: number;
  scale_over_time?: 'constant' | 'fade_in' | 'fade_out' | 'pulse';
}

/**
 * Particle data structure
 */
interface Particle {
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  acceleration: THREE.Vector3;
  life: number; // 0-1
  lifespan: number;
  age: number;
  size: number;
  color: THREE.Color;
  opacity: number;
}

/**
 * Particle System class
 */
export class ParticleSystem {
  private particles: Particle[] = [];
  private geometry: THREE.BufferGeometry;
  private material: THREE.PointsMaterial;
  private mesh: THREE.Points;
  private config: Required<ParticleSystemConfig>;
  private lastEmissionTime: number = 0;
  private isActive: boolean = true;

  constructor(config: ParticleSystemConfig) {
    // Set defaults
    this.config = {
      type: config.type || 'dust',
      particleCount: config.particleCount || 1000,
      position: config.position || [0, 0, 0],
      velocity: config.velocity || [0, 0, 0],
      acceleration: config.acceleration || [0, -0.1, 0],
      lifespan: config.lifespan || 3000,
      size: config.size || 1,
      color: config.color || '#ffffff',
      opacity: config.opacity ?? 1,
      emissionRate: config.emissionRate || 100,
      spread: config.spread || 45,
      velocity_variance: config.velocity_variance || 0.1,
      scale_over_time: config.scale_over_time || 'constant'
    };

    // Initialize geometry and material
    this.geometry = new THREE.BufferGeometry();
    this.material = new THREE.PointsMaterial({
      size: this.config.size,
      sizeAttenuation: true,
      transparent: true,
      opacity: this.config.opacity,
      color: new THREE.Color(this.config.color)
    });

    // Create mesh
    this.mesh = new THREE.Points(this.geometry, this.material);
    this.mesh.position.set(...this.config.position);

    logger.info('ParticleSystem initialized', {
      type: this.config.type,
      particleCount: this.config.particleCount,
      position: this.config.position
    });

    // Generate initial particles
    this.initializeParticles();
    this.updateGeometry();
  }

  /**
   * Initialize particle array based on config
   */
  private initializeParticles(): void {
    this.particles = [];
    for (let i = 0; i < this.config.particleCount; i++) {
      this.particles.push(this.createParticle());
    }
  }

  /**
   * Create a single particle with type-specific properties
   */
  private createParticle(): Particle {
    const spreadAngle = (this.config.spread * Math.PI) / 180;
    const randomAngle = Math.random() * Math.PI * 2;
    const randomElevation = (Math.random() - 0.5) * spreadAngle;

    let velocity = new THREE.Vector3(
      this.config.velocity[0],
      this.config.velocity[1],
      this.config.velocity[2]
    );

    // Add variance to velocity
    velocity.x += (Math.random() - 0.5) * this.config.velocity_variance;
    velocity.y += (Math.random() - 0.5) * this.config.velocity_variance;
    velocity.z += (Math.random() - 0.5) * this.config.velocity_variance;

    // Apply type-specific velocity
    switch (this.config.type) {
      case 'dust':
        velocity.multiplyScalar(0.5);
        break;
      case 'fire':
        velocity.y = Math.abs(velocity.y) + 0.5;
        break;
      case 'water':
        velocity.y = -Math.abs(velocity.y) + 0.3;
        break;
      case 'stars':
        velocity.multiplyScalar(0.1);
        break;
      case 'rain':
        velocity.y = -2;
        velocity.x = (Math.random() - 0.5) * 0.5;
        break;
      case 'snow':
        velocity.y = -0.5;
        velocity.x = (Math.random() - 0.5) * 0.3;
        break;
    }

    const life = Math.random();
    const particle: Particle = {
      position: new THREE.Vector3(
        (Math.random() - 0.5) * 2,
        (Math.random() - 0.5) * 2,
        (Math.random() - 0.5) * 2
      ),
      velocity,
      acceleration: new THREE.Vector3(
        this.config.acceleration[0],
        this.config.acceleration[1],
        this.config.acceleration[2]
      ),
      life,
      lifespan: this.config.lifespan,
      age: life * this.config.lifespan,
      size: this.config.size,
      color: new THREE.Color(this.config.color),
      opacity: this.config.opacity
    };

    return particle;
  }

  /**
   * Update particle system (called each frame)
   */
  update(deltaTime: number): void {
    if (!this.isActive) return;

    const dt = deltaTime / 1000; // Convert to seconds

    // Update existing particles
    this.particles.forEach((particle) => {
      particle.age += deltaTime;
      particle.life = 1 - particle.age / particle.lifespan;

      if (particle.life <= 0) {
        // Recycle dead particle
        Object.assign(particle, this.createParticle());
      } else {
        // Update physics
        particle.velocity.add(
          particle.acceleration.clone().multiplyScalar(dt)
        );
        particle.position.add(particle.velocity.clone().multiplyScalar(dt));

        // Apply scaling based on lifecycle
        switch (this.config.scale_over_time) {
          case 'fade_in':
            particle.opacity = particle.life;
            break;
          case 'fade_out':
            particle.opacity = 1 - particle.life;
            break;
          case 'pulse':
            particle.opacity = Math.sin(particle.life * Math.PI);
            break;
        }
      }
    });

    // Emit new particles based on emission rate
    this.lastEmissionTime += deltaTime;
    const particlesPerFrame = (this.config.emissionRate * deltaTime) / 1000;
    if (this.lastEmissionTime > 1000 / this.config.emissionRate) {
      this.lastEmissionTime = 0;
    }

    this.updateGeometry();
  }

  /**
   * Update Three.js geometry from particle data
   */
  private updateGeometry(): void {
    const positions = new Float32Array(this.particles.length * 3);
    const colors = new Float32Array(this.particles.length * 3);
    const opacities = new Float32Array(this.particles.length);
    const sizes = new Float32Array(this.particles.length);

    this.particles.forEach((particle, i) => {
      positions[i * 3] = particle.position.x;
      positions[i * 3 + 1] = particle.position.y;
      positions[i * 3 + 2] = particle.position.z;

      colors[i * 3] = particle.color.r;
      colors[i * 3 + 1] = particle.color.g;
      colors[i * 3 + 2] = particle.color.b;

      opacities[i] = particle.opacity * particle.life;
      sizes[i] = particle.size * particle.life;
    });

    this.geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    // Update material
    this.material.opacity = 1;
    this.material.transparent = true;
    this.material.vertexColors = true;
  }

  /**
   * Get the Three.js mesh for rendering
   */
  getMesh(): THREE.Points {
    return this.mesh;
  }

  /**
   * Pause particle emission
   */
  pause(): void {
    this.isActive = false;
  }

  /**
   * Resume particle emission
   */
  resume(): void {
    this.isActive = true;
  }

  /**
   * Clear all particles
   */
  clear(): void {
    this.particles = [];
    this.updateGeometry();
  }

  /**
   * Dispose of Three.js resources
   */
  dispose(): void {
    this.geometry.dispose();
    this.material.dispose();
  }

  /**
   * Get particle count
   */
  getParticleCount(): number {
    return this.particles.length;
  }

  /**
   * Get active particle count (non-recycled)
   */
  getActiveParticleCount(): number {
    return this.particles.filter((p) => p.life > 0).length;
  }
}

/**
 * Particle Effects Manager
 * Manages multiple particle systems for a scene
 */
export class ParticleEffectsManager {
  private systems: Map<string, ParticleSystem> = new Map();
  private scene: THREE.Scene | null = null;

  constructor(scene?: THREE.Scene) {
    this.scene = scene || null;
  }

  /**
   * Create and add a new particle system
   */
  createSystem(id: string, config: ParticleSystemConfig): ParticleSystem {
    const system = new ParticleSystem(config);

    this.systems.set(id, system);

    if (this.scene) {
      this.scene.add(system.getMesh());
    }

    logger.info('Particle system created', { id, type: config.type });

    return system;
  }

  /**
   * Get a particle system by ID
   */
  getSystem(id: string): ParticleSystem | undefined {
    return this.systems.get(id);
  }

  /**
   * Remove a particle system
   */
  removeSystem(id: string): boolean {
    const system = this.systems.get(id);
    if (!system) return false;

    if (this.scene) {
      this.scene.remove(system.getMesh());
    }

    system.dispose();
    this.systems.delete(id);

    logger.info('Particle system removed', { id });

    return true;
  }

  /**
   * Update all particle systems
   */
  update(deltaTime: number): void {
    this.systems.forEach((system) => {
      system.update(deltaTime);
    });
  }

  /**
   * Set Three.js scene for auto-adding meshes
   */
  setScene(scene: THREE.Scene): void {
    this.scene = scene;
  }

  /**
   * Get all systems
   */
  getSystems(): Map<string, ParticleSystem> {
    return this.systems;
  }

  /**
   * Clear all particle systems
   */
  clearAll(): void {
    this.systems.forEach((system, id) => {
      this.removeSystem(id);
    });
  }

  /**
   * Get total particle count across all systems
   */
  getTotalParticleCount(): number {
    let total = 0;
    this.systems.forEach((system) => {
      total += system.getParticleCount();
    });
    return total;
  }
}

/**
 * Preset particle configurations
 */
export const PARTICLE_PRESETS: Record<string, ParticleSystemConfig> = {
  dusty_room: {
    type: 'dust',
    particleCount: 500,
    position: [0, 0, 0],
    velocity: [0, 0.1, 0],
    acceleration: [0, -0.05, 0],
    lifespan: 5000,
    size: 0.5,
    color: '#d4a574',
    opacity: 0.3,
    emissionRate: 50,
    spread: 60,
    velocity_variance: 0.1,
    scale_over_time: 'fade_out'
  },

  fireplace: {
    type: 'fire',
    particleCount: 300,
    position: [0, 0, 0],
    velocity: [0, 1, 0],
    acceleration: [0, 0.3, 0],
    lifespan: 2000,
    size: 1,
    color: '#ff6600',
    opacity: 0.8,
    emissionRate: 150,
    spread: 45,
    velocity_variance: 0.3,
    scale_over_time: 'fade_out'
  },

  rain_storm: {
    type: 'rain',
    particleCount: 1000,
    position: [0, 10, 0],
    velocity: [0, -5, 0],
    acceleration: [0, 0, 0],
    lifespan: 3000,
    size: 0.3,
    color: '#4da6ff',
    opacity: 0.5,
    emissionRate: 300,
    spread: 90,
    velocity_variance: 0.5,
    scale_over_time: 'constant'
  },

  magical_effect: {
    type: 'magic',
    particleCount: 200,
    position: [0, 0, 0],
    velocity: [0, 0.5, 0],
    acceleration: [0, 0.1, 0],
    lifespan: 3000,
    size: 0.8,
    color: '#9933ff',
    opacity: 0.6,
    emissionRate: 80,
    spread: 90,
    velocity_variance: 0.2,
    scale_over_time: 'pulse'
  },

  starfield: {
    type: 'stars',
    particleCount: 1000,
    position: [0, 0, 0],
    velocity: [0, 0, 0],
    acceleration: [0, 0, 0],
    lifespan: 10000,
    size: 0.2,
    color: '#ffffff',
    opacity: 0.8,
    emissionRate: 10,
    spread: 180,
    velocity_variance: 0.01,
    scale_over_time: 'pulse'
  }
};

export const createParticleEffectsManager = (
  scene?: THREE.Scene
) => new ParticleEffectsManager(scene);
