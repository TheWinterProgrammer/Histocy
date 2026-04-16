/**
 * Particle Effects Component
 * Uses Three.js to render atmospheric particle effects for historical scenes
 */

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

/**
 * Particle effect types
 */
export type ParticleEffectType =
  | 'dust_motes'
  | 'light_rays'
  | 'fog'
  | 'embers'
  | 'sparkles'
  | 'smoke'
  | 'rain'
  | 'snow';

/**
 * Particle effect configuration
 */
export interface ParticleEffectConfig {
  type: ParticleEffectType;
  count?: number;
  speed?: number;
  scale?: number;
  color?: string;
  opacity?: number;
  lifetime?: number; // in milliseconds
}

/**
 * Props for ParticleEffects component
 */
export interface ParticleEffectsProps {
  effects: ParticleEffectConfig[];
  width?: number;
  height?: number;
  autoStart?: boolean;
  className?: string;
}

/**
 * Individual particle in the system
 */
interface Particle {
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  age: number;
  lifetime: number;
  scale: number;
}

/**
 * ParticleEffects Component
 * Renders various particle effects using Three.js
 */
export const ParticleEffects: React.FC<ParticleEffectsProps> = ({
  effects,
  width = 800,
  height = 600,
  autoStart = true,
  className
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.Camera | null>(null);
  const particleSystemsRef = useRef<Map<string, Particle[]>>(new Map());
  const meshesRef = useRef<Map<string, THREE.Points>>(new Map());
  const animationIdRef = useRef<number | null>(null);
  const [isRunning, setIsRunning] = useState(autoStart);

  /**
   * Initialize Three.js scene
   */
  useEffect(() => {
    if (!containerRef.current) return;

    // Scene setup
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x000000);
    scene.fog = new THREE.FogExp2(0x000000, 0.002);

    // Camera setup
    const camera = new THREE.PerspectiveCamera(75, width / height, 0.1, 1000);
    camera.position.z = 10;

    // Renderer setup
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(window.devicePixelRatio);
    containerRef.current.appendChild(renderer.domElement);

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
    scene.add(ambientLight);

    const pointLight = new THREE.PointLight(0xffffff, 0.8);
    pointLight.position.set(5, 5, 5);
    scene.add(pointLight);

    sceneRef.current = scene;
    rendererRef.current = renderer;
    cameraRef.current = camera;

    // Initialize particle systems
    effects.forEach((effect, index) => {
      const effectKey = `effect-${index}`;
      const particles = createParticles(effect);
      particleSystemsRef.current.set(effectKey, particles);

      const mesh = createMesh(effect, particles);
      scene.add(mesh);
      meshesRef.current.set(effectKey, mesh);
    });

    // Handle window resize
    const handleResize = () => {
      if (!containerRef.current || !rendererRef.current || !cameraRef.current) return;
      
      const newWidth = containerRef.current.clientWidth;
      const newHeight = containerRef.current.clientHeight;
      
      rendererRef.current.setSize(newWidth, newHeight);
      (cameraRef.current as THREE.PerspectiveCamera).aspect = newWidth / newHeight;
      (cameraRef.current as THREE.PerspectiveCamera).updateProjectionMatrix();
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      if (animationIdRef.current) {
        cancelAnimationFrame(animationIdRef.current);
      }
      renderer.dispose();
      containerRef.current?.removeChild(renderer.domElement);
    };
  }, [width, height, effects]);

  /**
   * Animation loop
   */
  useEffect(() => {
    if (!sceneRef.current || !rendererRef.current || !cameraRef.current) return;

    const animate = () => {
      if (!isRunning) {
        animationIdRef.current = requestAnimationFrame(animate);
        return;
      }

      const deltaTime = 1 / 60; // Assume 60 FPS

      // Update particle systems
      particleSystemsRef.current.forEach((particles, key) => {
        updateParticles(particles, deltaTime);
        
        const mesh = meshesRef.current.get(key);
        if (mesh && mesh.geometry.attributes.position) {
          const positionAttribute = mesh.geometry.attributes.position as THREE.BufferAttribute;
          let index = 0;
          particles.forEach(particle => {
            positionAttribute.setXYZ(
              index,
              particle.position.x,
              particle.position.y,
              particle.position.z
            );
            index++;
          });
          positionAttribute.needsUpdate = true;
        }
      });

      // Render
      rendererRef.current!.render(sceneRef.current!, cameraRef.current!);
      animationIdRef.current = requestAnimationFrame(animate);
    };

    animationIdRef.current = requestAnimationFrame(animate);

    return () => {
      if (animationIdRef.current) {
        cancelAnimationFrame(animationIdRef.current);
      }
    };
  }, [isRunning]);

  return (
    <div
      ref={containerRef}
      className={className}
      style={{
        width: '100%',
        height: '100%',
        position: 'relative',
        overflow: 'hidden'
      }}
    >
      {/* Controls */}
      <div
        style={{
          position: 'absolute',
          top: 10,
          right: 10,
          zIndex: 10,
          display: 'flex',
          gap: 10
        }}
      >
        <button
          onClick={() => setIsRunning(!isRunning)}
          style={{
            padding: '8px 16px',
            background: isRunning ? '#ff006e' : '#333',
            color: '#fff',
            border: 'none',
            borderRadius: 4,
            cursor: 'pointer',
            fontSize: 12,
            fontWeight: 'bold'
          }}
        >
          {isRunning ? '⏸ Pause' : '▶ Play'}
        </button>
      </div>
    </div>
  );
};

/**
 * Create particles for an effect
 */
function createParticles(config: ParticleEffectConfig): Particle[] {
  const particles: Particle[] = [];
  const count = config.count || 100;
  const lifetime = config.lifetime || 5000; // 5 seconds default

  for (let i = 0; i < count; i++) {
    particles.push({
      position: getInitialPosition(config.type),
      velocity: getInitialVelocity(config.type, config.speed || 1),
      age: Math.random() * lifetime,
      lifetime: lifetime + Math.random() * 1000,
      scale: (config.scale || 0.1) * (0.5 + Math.random())
    });
  }

  return particles;
}

/**
 * Get initial position based on effect type
 */
function getInitialPosition(type: ParticleEffectType): THREE.Vector3 {
  switch (type) {
    case 'dust_motes':
    case 'sparkles':
    case 'fog':
      return new THREE.Vector3(
        (Math.random() - 0.5) * 20,
        (Math.random() - 0.5) * 20,
        (Math.random() - 0.5) * 20
      );
    case 'light_rays':
      return new THREE.Vector3(
        (Math.random() - 0.5) * 15,
        (Math.random() - 0.5) * 15,
        -10
      );
    case 'embers':
      return new THREE.Vector3(
        (Math.random() - 0.5) * 5,
        10,
        (Math.random() - 0.5) * 5
      );
    case 'smoke':
      return new THREE.Vector3(
        (Math.random() - 0.5) * 8,
        0,
        (Math.random() - 0.5) * 8
      );
    case 'rain':
      return new THREE.Vector3(
        (Math.random() - 0.5) * 20,
        15,
        (Math.random() - 0.5) * 10
      );
    case 'snow':
      return new THREE.Vector3(
        (Math.random() - 0.5) * 20,
        15,
        (Math.random() - 0.5) * 10
      );
    default:
      return new THREE.Vector3(
        (Math.random() - 0.5) * 10,
        (Math.random() - 0.5) * 10,
        (Math.random() - 0.5) * 10
      );
  }
}

/**
 * Get initial velocity based on effect type
 */
function getInitialVelocity(type: ParticleEffectType, speed: number): THREE.Vector3 {
  switch (type) {
    case 'dust_motes':
      return new THREE.Vector3(
        (Math.random() - 0.5) * 0.5 * speed,
        (Math.random() - 0.5) * 0.3 * speed,
        (Math.random() - 0.5) * 0.5 * speed
      );
    case 'light_rays':
      return new THREE.Vector3(0, 0, 5 * speed);
    case 'embers':
      return new THREE.Vector3(
        (Math.random() - 0.5) * 2 * speed,
        -2 * speed,
        (Math.random() - 0.5) * 2 * speed
      );
    case 'smoke':
      return new THREE.Vector3(
        (Math.random() - 0.5) * 0.5 * speed,
        2 * speed,
        (Math.random() - 0.5) * 0.5 * speed
      );
    case 'rain':
      return new THREE.Vector3(
        (Math.random() - 0.5) * 1 * speed,
        -5 * speed,
        (Math.random() - 0.5) * 0.5 * speed
      );
    case 'snow':
      return new THREE.Vector3(
        (Math.random() - 0.5) * 0.5 * speed,
        -1 * speed,
        (Math.random() - 0.5) * 0.5 * speed
      );
    case 'sparkles':
    case 'fog':
    default:
      return new THREE.Vector3(
        (Math.random() - 0.5) * 0.3 * speed,
        (Math.random() - 0.5) * 0.3 * speed,
        (Math.random() - 0.5) * 0.3 * speed
      );
  }
}

/**
 * Create Three.js mesh for particles
 */
function createMesh(config: ParticleEffectConfig, particles: Particle[]): THREE.Points {
  const geometry = new THREE.BufferGeometry();
  
  const positions = new Float32Array(particles.length * 3);
  const colors = new Float32Array(particles.length * 3);
  
  particles.forEach((particle, i) => {
    positions[i * 3] = particle.position.x;
    positions[i * 3 + 1] = particle.position.y;
    positions[i * 3 + 2] = particle.position.z;

    // Set color based on effect type
    const color = getEffectColor(config.type, config.color);
    colors[i * 3] = color.r;
    colors[i * 3 + 1] = color.g;
    colors[i * 3 + 2] = color.b;
  });

  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const material = new THREE.PointsMaterial({
    size: config.scale || 0.1,
    vertexColors: true,
    transparent: true,
    opacity: config.opacity !== undefined ? config.opacity : 0.7,
    sizeAttenuation: true
  });

  return new THREE.Points(geometry, material);
}

/**
 * Get color for effect type
 */
function getEffectColor(type: ParticleEffectType, customColor?: string): THREE.Color {
  if (customColor) {
    return new THREE.Color(customColor);
  }

  switch (type) {
    case 'dust_motes':
      return new THREE.Color(0xd4a574);
    case 'light_rays':
      return new THREE.Color(0xffff99);
    case 'fog':
      return new THREE.Color(0xcccccc);
    case 'embers':
      return new THREE.Color(0xff6600);
    case 'sparkles':
      return new THREE.Color(0x00d9ff);
    case 'smoke':
      return new THREE.Color(0x888888);
    case 'rain':
      return new THREE.Color(0x6699ff);
    case 'snow':
      return new THREE.Color(0xffffff);
    default:
      return new THREE.Color(0xffffff);
  }
}

/**
 * Update particles each frame
 */
function updateParticles(particles: Particle[], deltaTime: number): void {
  particles.forEach(particle => {
    // Update age
    particle.age += deltaTime * 1000; // Convert to milliseconds

    // Update position
    particle.position.add(
      particle.velocity.clone().multiplyScalar(deltaTime)
    );

    // Apply gravity (slight downward pull)
    particle.velocity.y -= 0.5 * deltaTime;

    // Reset if lifetime exceeded
    if (particle.age >= particle.lifetime) {
      particle.age = 0;
      particle.position.copy(getInitialPosition('dust_motes'));
      particle.velocity.copy(getInitialVelocity('dust_motes', 1));
    }
  });
}

export default ParticleEffects;
