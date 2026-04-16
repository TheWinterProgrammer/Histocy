import React, { useState } from 'react';
import { useCurrentFrame, interpolate, AbsoluteFill } from 'remotion';
import './Dashboard.css';

interface Document {
  id: string;
  title: string;
  date: string;
  content: string;
  uploadedAt: string;
}

interface Scene {
  id: string;
  title: string;
  description: string;
  characters: string[];
  particleEffects: string[];
  videoUrl?: string;
  status: 'generating' | 'ready' | 'failed';
}

export const HistocyDashboard: React.FC = () => {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [scenes, setScenes] = useState<Scene[]>([]);
  const [activeTab, setActiveTab] = useState<'documents' | 'scenes' | 'chat'>('documents');
  const [selectedScene, setSelectedScene] = useState<Scene | null>(null);

  const handleDocumentUpload = (file: File) => {
    const newDoc: Document = {
      id: `doc-${Date.now()}`,
      title: file.name,
      date: new Date().toISOString().split('T')[0],
      content: '', // Would be read from file
      uploadedAt: new Date().toISOString(),
    };
    setDocuments([...documents, newDoc]);
  };

  const generateScene = async (docId: string) => {
    const newScene: Scene = {
      id: `scene-${Date.now()}`,
      title: 'Generating...',
      description: 'Scene generation in progress...',
      characters: [],
      particleEffects: ['particles', 'light_rays'],
      status: 'generating',
    };
    setScenes([...scenes, newScene]);

    // Call AI service to generate scene
    // POST /api/scenes/generate with docId
  };

  return (
    <AbsoluteFill style={{ backgroundColor: '#0a0a0a', fontFamily: 'Arial, sans-serif' }}>
      {/* Header */}
      <div style={{ 
        background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)',
        padding: '20px',
        borderBottom: '1px solid #ff006e',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <h1 style={{ color: '#00d9ff', margin: 0, fontSize: 28 }}>🎭 Histocy</h1>
        <p style={{ color: '#888', margin: 0 }}>Historical Scene Recreation & AI Character Chat</p>
      </div>

      {/* Navigation Tabs */}
      <div style={{ 
        display: 'flex',
        borderBottom: '1px solid #333',
        background: '#111'
      }}>
        {['documents', 'scenes', 'chat'].map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab as any)}
            style={{
              padding: '15px 30px',
              background: activeTab === tab ? '#ff006e' : 'transparent',
              color: activeTab === tab ? '#fff' : '#888',
              border: 'none',
              cursor: 'pointer',
              fontSize: 16,
              fontWeight: activeTab === tab ? 'bold' : 'normal',
              textTransform: 'capitalize'
            }}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Content Area */}
      <div style={{ padding: '20px', overflowY: 'auto', height: 'calc(100% - 140px)' }}>
        {activeTab === 'documents' && (
          <div>
            <h2 style={{ color: '#00d9ff', marginBottom: 20 }}>📜 Historical Documents</h2>
            
            {/* Upload Area */}
            <div style={{
              border: '2px dashed #ff006e',
              borderRadius: 10,
              padding: 30,
              textAlign: 'center',
              marginBottom: 30,
              cursor: 'pointer',
              background: 'rgba(255, 0, 110, 0.05)'
            }}>
              <p style={{ color: '#fff', fontSize: 18 }}>Drop documents here or click to upload</p>
              <input
                type="file"
                multiple
                onChange={(e) => {
                  Array.from(e.target.files || []).forEach(file => handleDocumentUpload(file));
                }}
                style={{ display: 'none' }}
                id="file-input"
              />
              <label htmlFor="file-input" style={{ 
                display: 'inline-block',
                padding: '10px 20px',
                background: '#ff006e',
                color: '#fff',
                borderRadius: 5,
                cursor: 'pointer',
                fontWeight: 'bold'
              }}>
                Choose Files
              </label>
            </div>

            {/* Document List */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 20 }}>
              {documents.map(doc => (
                <div key={doc.id} style={{
                  background: '#1a1a2e',
                  border: '1px solid #333',
                  borderRadius: 8,
                  padding: 15,
                  cursor: 'pointer'
                }}>
                  <h3 style={{ color: '#00d9ff', margin: '0 0 10px 0', fontSize: 16 }}>{doc.title}</h3>
                  <p style={{ color: '#888', margin: '5px 0', fontSize: 12 }}>📅 {doc.date}</p>
                  <button 
                    onClick={() => generateScene(doc.id)}
                    style={{
                      marginTop: 10,
                      padding: '8px 15px',
                      background: '#ff006e',
                      color: '#fff',
                      border: 'none',
                      borderRadius: 5,
                      cursor: 'pointer',
                      fontWeight: 'bold'
                    }}
                  >
                    Generate Scene ✨
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'scenes' && (
          <div>
            <h2 style={{ color: '#00d9ff', marginBottom: 20 }}>🎬 Generated Scenes</h2>
            
            {scenes.length === 0 ? (
              <p style={{ color: '#888', textAlign: 'center', padding: '40px' }}>
                No scenes yet. Upload a document and generate one! 🎭
              </p>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: 20 }}>
                {scenes.map(scene => (
                  <div key={scene.id} style={{
                    background: '#1a1a2e',
                    border: '1px solid #333',
                    borderRadius: 8,
                    overflow: 'hidden',
                    cursor: 'pointer',
                    opacity: scene.status === 'generating' ? 0.6 : 1
                  }}>
                    {/* Video Preview */}
                    <div style={{
                      width: '100%',
                      height: 200,
                      background: '#0a0a0a',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderBottom: '1px solid #333'
                    }}>
                      {scene.videoUrl ? (
                        <video src={scene.videoUrl} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      ) : (
                        <p style={{ color: '#888' }}>
                          {scene.status === 'generating' ? '⏳ Rendering...' : '📹 Preview'}
                        </p>
                      )}
                    </div>

                    {/* Scene Info */}
                    <div style={{ padding: 15 }}>
                      <h3 style={{ color: '#00d9ff', margin: '0 0 10px 0' }}>{scene.title}</h3>
                      <p style={{ color: '#aaa', margin: '0 0 10px 0', fontSize: 13, lineHeight: 1.5 }}>
                        {scene.description}
                      </p>
                      
                      {/* Characters */}
                      {scene.characters.length > 0 && (
                        <div style={{ marginBottom: 10 }}>
                          <p style={{ color: '#888', fontSize: 12, margin: '0 0 5px 0' }}>Characters:</p>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                            {scene.characters.map((char, idx) => (
                              <span key={idx} style={{
                                background: '#ff006e',
                                color: '#fff',
                                padding: '3px 10px',
                                borderRadius: 15,
                                fontSize: 12
                              }}>
                                {char}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Particle Effects */}
                      {scene.particleEffects.length > 0 && (
                        <div>
                          <p style={{ color: '#888', fontSize: 12, margin: '0 0 5px 0' }}>Effects:</p>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                            {scene.particleEffects.map((effect, idx) => (
                              <span key={idx} style={{
                                background: '#00d9ff',
                                color: '#000',
                                padding: '3px 10px',
                                borderRadius: 15,
                                fontSize: 12
                              }}>
                                ✨ {effect}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Action Buttons */}
                      <div style={{ marginTop: 15, display: 'flex', gap: 10 }}>
                        <button onClick={() => setSelectedScene(scene)} style={{
                          flex: 1,
                          padding: '8px',
                          background: '#ff006e',
                          color: '#fff',
                          border: 'none',
                          borderRadius: 5,
                          cursor: 'pointer',
                          fontWeight: 'bold',
                          fontSize: 12
                        }}>
                          Chat 💬
                        </button>
                        <button style={{
                          flex: 1,
                          padding: '8px',
                          background: '#333',
                          color: '#fff',
                          border: '1px solid #555',
                          borderRadius: 5,
                          cursor: 'pointer',
                          fontWeight: 'bold',
                          fontSize: 12
                        }}>
                          View 👁️
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'chat' && selectedScene && (
          <div>
            <h2 style={{ color: '#00d9ff', marginBottom: 20 }}>💬 Chat with {selectedScene.characters[0]}</h2>
            <p style={{ color: '#aaa', marginBottom: 20 }}>Scene: {selectedScene.title}</p>
            
            {/* Chat will be implemented here */}
            <p style={{ color: '#888', padding: '40px', textAlign: 'center' }}>Chat interface coming soon...</p>
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};

export default HistocyDashboard;
