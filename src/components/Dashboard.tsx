/**
 * Dashboard Component
 * UI for managing and viewing historical scenes
 */

import React, { useState, useEffect } from 'react';
import HistoricalScene from './HistoricalScene';
import { Scene } from '../services/sceneGenerator';

/**
 * Props for Dashboard component
 */
export interface DashboardProps {
  apiBaseUrl?: string;
}

/**
 * Scene state type
 */
interface SceneState {
  id: string;
  title: string;
  description: string;
  characterCount: number;
  createdAt: string;
}

/**
 * Dashboard Component
 * Main UI for Histocy application
 */
export const Dashboard: React.FC<DashboardProps> = ({
  apiBaseUrl = 'http://localhost:3000'
}) => {
  const [scenes, setScenes] = useState<SceneState[]>([]);
  const [currentScene, setCurrentScene] = useState<Scene | null>(null);
  const [selectedCharacterId, setSelectedCharacterId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [documentText, setDocumentText] = useState('');
  const [sceneTitle, setSceneTitle] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'create' | 'view' | 'chat'>('create');

  /**
   * Generate a new scene
   */
  const handleGenerateScene = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(`${apiBaseUrl}/api/scenes/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          documentText,
          title: sceneTitle || 'Untitled Scene',
          tone: 'dramatic'
        })
      });

      if (!response.ok) {
        throw new Error(`Failed to generate scene: ${response.statusText}`);
      }

      const data = await response.json();
      setCurrentScene(data.scene);
      setScenes(prev => [
        ...prev,
        {
          id: data.scene.id,
          title: data.scene.title,
          description: data.scene.description.substring(0, 100),
          characterCount: data.scene.characters.length,
          createdAt: new Date().toISOString()
        }
      ]);
      setDocumentText('');
      setSceneTitle('');
      setActiveTab('view');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
      console.error('Scene generation error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Render scene creation form
   */
  const renderCreateTab = () => (
    <div style={{ padding: '20px', maxWidth: 800 }}>
      <h2>Create Historical Scene</h2>
      <form onSubmit={handleGenerateScene}>
        <div style={{ marginBottom: 20 }}>
          <label style={{ display: 'block', marginBottom: 8, fontWeight: 'bold' }}>
            Scene Title
          </label>
          <input
            type="text"
            value={sceneTitle}
            onChange={e => setSceneTitle(e.target.value)}
            placeholder="e.g., The Fall of Rome"
            style={{
              width: '100%',
              padding: 10,
              borderRadius: 4,
              border: '1px solid #ddd',
              boxSizing: 'border-box',
              fontSize: 14
            }}
          />
        </div>

        <div style={{ marginBottom: 20 }}>
          <label style={{ display: 'block', marginBottom: 8, fontWeight: 'bold' }}>
            Historical Document or Description
          </label>
          <textarea
            value={documentText}
            onChange={e => setDocumentText(e.target.value)}
            placeholder="Paste historical text, journal entries, or descriptions..."
            style={{
              width: '100%',
              padding: 10,
              borderRadius: 4,
              border: '1px solid #ddd',
              boxSizing: 'border-box',
              fontSize: 14,
              minHeight: 300,
              fontFamily: 'monospace'
            }}
          />
        </div>

        {error && (
          <div
            style={{
              background: '#ffebee',
              color: '#c62828',
              padding: 12,
              borderRadius: 4,
              marginBottom: 20,
              fontSize: 14
            }}
          >
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={isLoading || !documentText.trim()}
          style={{
            padding: '12px 24px',
            background: isLoading ? '#ccc' : '#1976d2',
            color: '#fff',
            border: 'none',
            borderRadius: 4,
            fontSize: 14,
            fontWeight: 'bold',
            cursor: isLoading ? 'not-allowed' : 'pointer',
            transition: 'background 0.2s'
          }}
        >
          {isLoading ? 'Generating Scene...' : 'Generate Scene'}
        </button>
      </form>
    </div>
  );

  /**
   * Render scene viewing area
   */
  const renderViewTab = () => (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {currentScene ? (
        <>
          <HistoricalScene
            scene={currentScene}
            onCharacterSelected={setSelectedCharacterId}
          />
          {selectedCharacterId && (
            <div
              style={{
                position: 'absolute',
                bottom: 20,
                right: 20,
                background: 'rgba(0, 0, 0, 0.9)',
                color: '#fff',
                padding: 15,
                borderRadius: 8,
                maxWidth: 300,
                fontFamily: 'system-ui'
              }}
            >
              {currentScene.characters
                .filter(c => c.id === selectedCharacterId)
                .map(character => (
                  <div key={character.id}>
                    <h3 style={{ margin: '0 0 10px 0' }}>{character.name}</h3>
                    <p style={{ margin: '5px 0', fontSize: 12, opacity: 0.8 }}>
                      <strong>Role:</strong> {character.role}
                    </p>
                    <p style={{ margin: '5px 0', fontSize: 12, opacity: 0.8 }}>
                      <strong>Appearance:</strong> {character.appearance}
                    </p>
                    <p style={{ margin: '5px 0', fontSize: 12, opacity: 0.8 }}>
                      <strong>Emotion:</strong> {character.emotion}
                    </p>
                    <p style={{ margin: '5px 0', fontSize: 12, opacity: 0.8 }}>
                      <strong>Motivations:</strong> {character.motivations.join(', ')}
                    </p>
                    <button
                      onClick={() => setActiveTab('chat')}
                      style={{
                        marginTop: 10,
                        padding: '8px 16px',
                        background: '#1976d2',
                        color: '#fff',
                        border: 'none',
                        borderRadius: 4,
                        cursor: 'pointer',
                        fontSize: 12,
                        fontWeight: 'bold'
                      }}
                    >
                      Chat with {character.name}
                    </button>
                  </div>
                ))}
            </div>
          )}
        </>
      ) : (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            height: '100%',
            color: '#999',
            fontSize: 16
          }}
        >
          No scene created yet. Create a scene in the "Create" tab.
        </div>
      )}
    </div>
  );

  /**
   * Render chat tab
   */
  const renderChatTab = () => {
    const selectedChar = currentScene?.characters.find(
      c => c.id === selectedCharacterId
    );

    return (
      <div style={{ padding: '20px', maxWidth: 600 }}>
        {selectedChar && currentScene ? (
          <>
            <h2>Chat with {selectedChar.name}</h2>
            <div
              style={{
                background: '#f5f5f5',
                padding: 15,
                borderRadius: 8,
                marginBottom: 20,
                minHeight: 300,
                maxHeight: 400,
                overflowY: 'auto'
              }}
            >
              {/* Chat messages would go here */}
              <p style={{ color: '#999', fontSize: 14 }}>
                Chat functionality coming soon...
              </p>
            </div>
            <input
              type="text"
              placeholder="Type your message..."
              style={{
                width: '100%',
                padding: 10,
                borderRadius: 4,
                border: '1px solid #ddd',
                boxSizing: 'border-box',
                fontSize: 14
              }}
            />
          </>
        ) : (
          <p>Please select a character to chat with.</p>
        )}
      </div>
    );
  };

  return (
    <div
      style={{
        display: 'flex',
        height: '100vh',
        background: '#fff',
        fontFamily: 'system-ui, -apple-system, sans-serif'
      }}
    >
      {/* Sidebar */}
      <div
        style={{
          width: 250,
          background: '#f9f9f9',
          borderRight: '1px solid #eee',
          display: 'flex',
          flexDirection: 'column'
        }}
      >
        {/* Logo */}
        <div style={{ padding: '20px', borderBottom: '1px solid #eee' }}>
          <h1 style={{ margin: 0, fontSize: 24 }}>🎭 Histocy</h1>
          <p style={{ margin: '5px 0 0 0', fontSize: 12, color: '#999' }}>
            Historical Scene Creator
          </p>
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', flexDirection: 'column', padding: 10 }}>
          {(['create', 'view', 'chat'] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              style={{
                padding: '12px 16px',
                background: activeTab === tab ? '#1976d2' : 'transparent',
                color: activeTab === tab ? '#fff' : '#333',
                border: 'none',
                borderRadius: 4,
                textAlign: 'left',
                cursor: 'pointer',
                marginBottom: 5,
                fontSize: 14,
                fontWeight: activeTab === tab ? 'bold' : 'normal',
                transition: 'background 0.2s'
              }}
            >
              {tab === 'create' && '✨ Create'}
              {tab === 'view' && '👁️ View'}
              {tab === 'chat' && '💬 Chat'}
            </button>
          ))}
        </div>

        {/* Scenes List */}
        {scenes.length > 0 && (
          <div style={{ padding: '10px', borderTop: '1px solid #eee', flex: 1, overflowY: 'auto' }}>
            <p style={{ margin: '10px 0', fontSize: 12, fontWeight: 'bold', color: '#666' }}>
              Scenes
            </p>
            {scenes.map(scene => (
              <div
                key={scene.id}
                onClick={() => {
                  setCurrentScene(prev => prev);
                  setActiveTab('view');
                }}
                style={{
                  padding: 10,
                  marginBottom: 5,
                  background: '#fff',
                  borderRadius: 4,
                  cursor: 'pointer',
                  fontSize: 12,
                  border: '1px solid #eee',
                  transition: 'all 0.2s'
                }}
                onMouseEnter={e => {
                  (e.currentTarget as HTMLDivElement).style.background = '#f0f0f0';
                }}
              >
                <p style={{ margin: 0, fontWeight: 'bold', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {scene.title}
                </p>
                <p style={{ margin: '3px 0 0 0', opacity: 0.7 }}>
                  {scene.characterCount} characters
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Main Content Area */}
      <div style={{ flex: 1, overflow: 'auto' }}>
        {activeTab === 'create' && renderCreateTab()}
        {activeTab === 'view' && renderViewTab()}
        {activeTab === 'chat' && renderChatTab()}
      </div>
    </div>
  );
};

export default Dashboard;
