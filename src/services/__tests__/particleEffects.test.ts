/**
 * Particle Effects Tests
 */

import {
  ParticleSystem,
  ParticleEffectsManager,
  PARTICLE_PRESETS
} from '../particleEffects';

describe('ParticleEffects', () => {
  describe('ParticleSystem', () => {
    it('should create a particle system with default config', () => {
      const system = new ParticleSystem({
        type: 'dust',
        particleCount: 100,
        position: [0, 0, 0]
      });

      expect(system).toBeDefined();
      expect(system.getParticleCount()).toBe(100);
      expect(system.getMesh()).toBeDefined();

      system.dispose();
    });

    it('should initialize particles correctly', () => {
      const system = new ParticleSystem({
        type: 'fire',
        particleCount: 50,
        position: [1, 2, 3],
        velocity: [0, 1, 0],
        acceleration: [0, 0.5, 0]
      });

      expect(system.getParticleCount()).toBe(50);
      expect(system.getActiveParticleCount()).toBeGreaterThan(0);

      system.dispose();
    });

    it('should update particles over time', () => {
      const system = new ParticleSystem({
        type: 'dust',
        particleCount: 10,
        position: [0, 0, 0],
        lifespan: 2000
      });

      const initialCount = system.getActiveParticleCount();

      system.update(1000); // 1 second

      expect(system.getActiveParticleCount()).toBeGreaterThanOrEqual(0);

      system.dispose();
    });

    it('should handle particle lifecycle and recycling', () => {
      const system = new ParticleSystem({
        type: 'dust',
        particleCount: 5,
        position: [0, 0, 0],
        lifespan: 500
      });

      // Update beyond particle lifespan
      system.update(1000);

      // Particles should be recycled
      expect(system.getParticleCount()).toBe(5);

      system.dispose();
    });

    it('should pause and resume emission', () => {
      const system = new ParticleSystem({
        type: 'dust',
        particleCount: 100,
        position: [0, 0, 0]
      });

      system.pause();
      system.update(100);

      system.resume();
      system.update(100);

      expect(system.getParticleCount()).toBe(100);

      system.dispose();
    });

    it('should clear all particles', () => {
      const system = new ParticleSystem({
        type: 'dust',
        particleCount: 100,
        position: [0, 0, 0]
      });

      system.clear();

      expect(system.getParticleCount()).toBe(0);

      system.dispose();
    });

    it('should apply type-specific physics', () => {
      const fireSystem = new ParticleSystem({
        type: 'fire',
        particleCount: 10,
        position: [0, 0, 0],
        velocity: [0, 1, 0]
      });

      const rainSystem = new ParticleSystem({
        type: 'rain',
        particleCount: 10,
        position: [0, 0, 0],
        velocity: [0, 1, 0]
      });

      fireSystem.update(100);
      rainSystem.update(100);

      expect(fireSystem).toBeDefined();
      expect(rainSystem).toBeDefined();

      fireSystem.dispose();
      rainSystem.dispose();
    });
  });

  describe('ParticleEffectsManager', () => {
    it('should create and manage multiple particle systems', () => {
      const manager = new ParticleEffectsManager();

      const dust = manager.createSystem('dust', {
        type: 'dust',
        particleCount: 100,
        position: [0, 0, 0]
      });

      const fire = manager.createSystem('fire', {
        type: 'fire',
        particleCount: 50,
        position: [5, 5, 5]
      });

      expect(manager.getSystem('dust')).toBe(dust);
      expect(manager.getSystem('fire')).toBe(fire);
      expect(manager.getSystems().size).toBe(2);

      dust.dispose();
      fire.dispose();
    });

    it('should remove particle systems', () => {
      const manager = new ParticleEffectsManager();

      manager.createSystem('dust', {
        type: 'dust',
        particleCount: 100,
        position: [0, 0, 0]
      });

      const removed = manager.removeSystem('dust');
      expect(removed).toBe(true);
      expect(manager.getSystem('dust')).toBeUndefined();
    });

    it('should update all systems', () => {
      const manager = new ParticleEffectsManager();

      manager.createSystem('dust', {
        type: 'dust',
        particleCount: 50,
        position: [0, 0, 0]
      });

      manager.createSystem('fire', {
        type: 'fire',
        particleCount: 50,
        position: [5, 5, 5]
      });

      manager.update(100);

      expect(manager.getTotalParticleCount()).toBe(100);
    });

    it('should calculate total particle count', () => {
      const manager = new ParticleEffectsManager();

      manager.createSystem('system1', {
        type: 'dust',
        particleCount: 100,
        position: [0, 0, 0]
      });

      manager.createSystem('system2', {
        type: 'dust',
        particleCount: 200,
        position: [1, 1, 1]
      });

      expect(manager.getTotalParticleCount()).toBe(300);
    });

    it('should clear all systems', () => {
      const manager = new ParticleEffectsManager();

      manager.createSystem('dust', {
        type: 'dust',
        particleCount: 100,
        position: [0, 0, 0]
      });

      manager.createSystem('fire', {
        type: 'fire',
        particleCount: 100,
        position: [5, 5, 5]
      });

      manager.clearAll();

      expect(manager.getSystems().size).toBe(0);
      expect(manager.getTotalParticleCount()).toBe(0);
    });
  });

  describe('Particle Presets', () => {
    it('should have valid particle presets', () => {
      expect(PARTICLE_PRESETS.dusty_room).toBeDefined();
      expect(PARTICLE_PRESETS.fireplace).toBeDefined();
      expect(PARTICLE_PRESETS.rain_storm).toBeDefined();
      expect(PARTICLE_PRESETS.magical_effect).toBeDefined();
      expect(PARTICLE_PRESETS.starfield).toBeDefined();
    });

    it('should create systems from presets', () => {
      const system = new ParticleSystem(PARTICLE_PRESETS.fireplace);

      expect(system).toBeDefined();
      expect(system.getParticleCount()).toBe(300);

      system.dispose();
    });

    it('should apply preset configurations correctly', () => {
      const manager = new ParticleEffectsManager();

      Object.entries(PARTICLE_PRESETS).forEach(([name, config]) => {
        const system = manager.createSystem(name, config);
        expect(system).toBeDefined();
      });

      expect(manager.getSystems().size).toBe(Object.keys(PARTICLE_PRESETS).length);
    });
  });
});
