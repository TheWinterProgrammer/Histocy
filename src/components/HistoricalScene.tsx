/**
 * Historical Scene Component
 * Displays a Three.js rendered historical scene with characters and effects
 */

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import ParticleEffects, { ParticleEffectConfig } from './ParticleEffects';
import { Scene } from '../services/sceneGenerator';

/**
 * Props for HistoricalScene component
 */
export interface HistoricalSceneProps {
  scene: Scene;
  width?: number;
  height?: number;
  autoStart?: boolean;
  onCharacterSelected?: (characterId: string) => void;
}

/**
 * HistoricalScene Component
 * Renders a Three.js scene with historical context
 */
export const HistoricalScene: React.FC<HistoricalSceneProps> = ({
  scene,
  width = 1200,
  height = 700,
  autoStart = true,
  onCharacterSelected
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.Camera | null>(null);
  const [particleEffects, setParticleEffects] = useState<ParticleEffectConfig[]>([]);

  /**
   * Initialize Three.js scene with historical setting
   */
  useEffect(() => {
    if (!containerRef.current) return;

    // Scene setup
    const threeScene = new THREE.Scene();
    
    // Set background based on scene description
    const bgColor = scene.visualElements.colors[0] || 0x1a1a1a;
    threeScene.background = new THREE.Color(bgColor);

    // Add fog for atmosphere
    threeScene.fog = new THREE.FogExp2(bgColor, 0.001);

    // Camera setup
    const camera = new THREE.PerspectiveCamera(75, width / height, 0.1, 1000);
    camera.position.set(0, 0, 15);
    camera.lookAt(0, 0, 0);

    // Renderer setup
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      precision: 'highp'
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowShadowMap;
    containerRef.current.appendChild(renderer.domElement);

    // Lighting setup
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    threeScene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(10, 10, 10);
    directionalLight.castShadow = true;
    directionalLight.shadow.mapSize.width = 2048;
    directionalLight.shadow.mapSize.height = 2048;
    threeScene.add(directionalLight);

    const pointLight = new THREE.PointLight(0xffff99, 0.5);
    pointLight.position.set(-5, 5, 8);
    threeScene.add(pointLight);

    // Create character placeholders
    scene.characters.forEach((character, index) => {
      const geometry = new THREE.ConeGeometry(0.3, 1.5, 8);
      const material = new THREE.MeshStandardMaterial({
        color: new THREE.Color(
          scene.visualElements.colors[index % scene.visualElements.colors.length]
        ),
        metalness: 0.3,
        roughness: 0.7
      });

      const mesh = new THREE.Mesh(geometry, material);
      mesh.castShadow = true;
      mesh.receiveShadow = true;

      // Position characters in a circle
      const angle = (index / scene.characters.length) * Math.PI * 2;
      const radius = 5;
      mesh.position.set(
        Math.cos(angle) * radius,
        0,
        Math.sin(angle) * radius
      );

      // Store character data
      (mesh as any).characterId = character.id;
      (mesh as any).characterName = character.name;

      // Add click handler
      mesh.userData.clickable = true;

      threeScene.add(mesh);
    });

    // Create ground plane
    const groundGeometry = new THREE.PlaneGeometry(30, 30);
    const groundMaterial = new THREE.ShadowMaterial({ opacity: 0.3 });
    const ground = new THREE.Mesh(groundGeometry, groundMaterial);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    threeScene.add(ground);

    sceneRef.current = threeScene;
    rendererRef.current = renderer;
    cameraRef.current = camera;

    // Setup particle effects
    const effects: ParticleEffectConfig[] = scene.visualElements.particleEffects.map(
      (effectType: string) => ({
        type: effectType as any,
        count: 50,
        speed: 1,
        scale: 0.1,
        opacity: 0.6,
        lifetime: 8000
      })
    );
    setParticleEffects(effects);

    // Animation loop
    let animationId: number;
    const animate = () => {
      animationId = requestAnimationFrame(animate);

      // Rotate characters slightly
      threeScene.children.forEach(child => {
        if (child instanceof THREE.Mesh && (child as any).characterId) {
          child.rotation.y += 0.005;
        }
      });

      renderer.render(threeScene, camera as THREE.Camera);
    };

    animate();

    // Handle window resize
    const handleResize = () => {
      if (!containerRef.current || !renderer || !camera) return;

      const newWidth = containerRef.current.clientWidth;
      const newHeight = containerRef.current.clientHeight;

      renderer.setSize(newWidth, newHeight);
      (camera as THREE.PerspectiveCamera).aspect = newWidth / newHeight;
      (camera as THREE.PerspectiveCamera).updateProjectionMatrix();
    };

    window.addEventListener('resize', handleResize);

    // Handle clicks on characters
    const handleClick = (event: MouseEvent) => {
      if (!containerRef.current) return;

      const rect = containerRef.current.getBoundingClientRect();
      const mouse = new THREE.Vector2(
        ((event.clientX - rect.left) / width) * 2 - 1,
        -((event.clientY - rect.top) / height) * 2 + 1
      );

      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(mouse, camera as THREE.Camera);

      const clickableObjects = threeScene.children.filter(
        child => (child as any).userData?.clickable
      );
      const intersects = raycaster.intersectObjects(clickableObjects);

      if (intersects.length > 0) {
        const mesh = intersects[0].object as any;
        if (mesh.characterId && onCharacterSelected) {
          onCharacterSelected(mesh.characterId);
        }
      }
    };

    containerRef.current.addEventListener('click', handleClick);

    return () => {
      window.removeEventListener('resize', handleResize);
      if (containerRef.current) {
        containerRef.current.removeEventListener('click', handleClick);
        containerRef.current.removeChild(renderer.domElement);
      }
      cancelAnimationFrame(animationId);
      renderer.dispose();
    };
  }, [scene, width, height, onCharacterSelected]);

  return (
    <div
      ref={containerRef}
      style={{
        width: '100%',
        height: '100%',
        position: 'relative',
        overflow: 'hidden',
        background: '#000'
      }}
    >
      {/* Scene Info Overlay */}
      <div
        style={{
          position: 'absolute',
          top: 20,
          left: 20,
          color: '#fff',
          background: 'rgba(0, 0, 0, 0.7)',
          padding: '15px 20px',
          borderRadius: 8,
          maxWidth: 400,
          fontFamily: 'system-ui'
        }}
      >
        <h2 style={{ margin: '0 0 10px 0', fontSize: 18 }}>
          {scene.title}
        </h2>
        <p style={{ margin: '5px 0', fontSize: 12, opacity: 0.8 }}>
          <strong>Location:</strong> {scene.setting.location}
        </p>
        <p style={{ margin: '5px 0', fontSize: 12, opacity: 0.8 }}>
          <strong>Atmosphere:</strong> {scene.setting.atmosphere}
        </p>
        <p style={{ margin: '5px 0', fontSize: 12, opacity: 0.8 }}>
          <strong>Characters:</strong> {scene.characters.length}
        </p>
      </div>

      {/* Particle Effects Overlay */}
      {particleEffects.length > 0 && (
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            pointerEvents: 'none',
            zIndex: 1
          }}
        >
          <ParticleEffects
            effects={particleEffects}
            width={width}
            height={height}
            autoStart={autoStart}
          />
        </div>
      )}

      {/* Character List */}
      <div
        style={{
          position: 'absolute',
          bottom: 20,
          left: 20,
          color: '#fff',
          background: 'rgba(0, 0, 0, 0.7)',
          padding: '15px 20px',
          borderRadius: 8,
          maxWidth: 300,
          maxHeight: 250,
          overflowY: 'auto',
          fontFamily: 'system-ui'
        }}
      >
        <h3 style={{ margin: '0 0 10px 0', fontSize: 14 }}>Characters</h3>
        {scene.characters.map(character => (
          <div
            key={character.id}
            style={{
              padding: 8,
              marginBottom: 5,
              background: 'rgba(255, 255, 255, 0.1)',
              borderRadius: 4,
              cursor: 'pointer',
              transition: 'background 0.2s'
            }}
            onMouseEnter={e => {
              (e.currentTarget as HTMLDivElement).style.background = 'rgba(255, 255, 255, 0.2)';
            }}
            onMouseLeave={e => {
              (e.currentTarget as HTMLDivElement).style.background = 'rgba(255, 255, 255, 0.1)';
            }}
            onClick={() => onCharacterSelected?.(character.id)}
          >
            <p style={{ margin: 0, fontSize: 12, fontWeight: 'bold' }}>
              {character.name}
            </p>
            <p style={{ margin: '3px 0 0 0', fontSize: 11, opacity: 0.7 }}>
              {character.role}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default HistoricalScene;
