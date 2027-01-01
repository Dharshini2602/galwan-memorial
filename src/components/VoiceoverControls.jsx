import React, { useEffect, useState } from 'react';
import { voiceover } from '../utils/voiceover';

export default function VoiceoverControls({ activeChapter }) {
  const [state, setState] = useState({
    enabled: true,
    isSpeaking: false,
    chapter: activeChapter,
  });

  useEffect(() => voiceover.subscribe(setState), []);

  return (
    <div
      style={{
        position: 'fixed',
        top: '1.25rem',
        right: '1.5rem',
        zIndex: 20,
        display: 'flex',
        gap: '0.5rem',
        pointerEvents: 'auto',
      }}
    >
      <button
        type="button"
        onClick={() => voiceover.setEnabled(!state.enabled)}
        style={{
          padding: '0.5rem 0.9rem',
          borderRadius: '4px',
          border: '1px solid rgba(201, 164, 83, 0.55)',
          background: 'rgba(14, 18, 22, 0.78)',
          color: state.enabled ? '#e6c57a' : '#9aa5b1',
          fontSize: '0.78rem',
          letterSpacing: '0.08em',
          textTransform: 'uppercase',
          cursor: 'pointer',
          backdropFilter: 'blur(6px)',
        }}
      >
        {state.enabled ? (state.isSpeaking ? 'Narration • Live' : 'Narration • On') : 'Narration • Off'}
      </button>

      {state.enabled && (
        <button
          type="button"
          onClick={() => voiceover.playChapter(activeChapter, true)}
          style={{
            padding: '0.5rem 0.75rem',
            borderRadius: '4px',
            border: '1px solid rgba(235, 240, 232, 0.25)',
            background: 'rgba(14, 18, 22, 0.78)',
            color: '#edf2ee',
            fontSize: '0.78rem',
            cursor: 'pointer',
            backdropFilter: 'blur(6px)',
          }}
          title="Replay current chapter narration"
        >
          Replay
        </button>
      )}
    </div>
  );
}