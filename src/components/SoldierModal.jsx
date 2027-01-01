import React from 'react';

export default function SoldierModal({ soldier, onClose }) {
  if (!soldier) return null;

  const regiment =
    soldier.regiment || soldier.unit || soldier.corps || 'Indian Army';

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 50,
        background: 'rgba(5, 8, 12, 0.78)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1.5rem',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: 'min(440px, 100%)',
          background: '#10151a',
          border: '1px solid rgba(201, 164, 83, 0.55)',
          borderRadius: '8px',
          padding: '1.5rem',
          color: '#edf2ee',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.75)',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: '1rem',
          }}
        >
          <div>
            <div
              style={{
                fontSize: '0.75rem',
                letterSpacing: '0.14em',
                color: '#c9a453',
                textTransform: 'uppercase',
              }}
            >
              Regiment
            </div>
            <div
              style={{
                marginTop: '0.2rem',
                fontSize: '0.98rem',
                color: '#d5dde3',
              }}
            >
              {regiment}
            </div>

            <h2
              style={{
                margin: '0.85rem 0 0',
                fontSize: '1.4rem',
                color: '#f6f8f7',
              }}
            >
              {soldier.rank ? `${soldier.rank} ` : ''}
              {soldier.name}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            style={{
              background: 'transparent',
              border: '1px solid rgba(235, 240, 232, 0.25)',
              color: '#edf2ee',
              borderRadius: '4px',
              padding: '0.3rem 0.65rem',
              cursor: 'pointer',
            }}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}