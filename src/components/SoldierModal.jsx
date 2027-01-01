import soldiers from '../data/soldiers.json';

export default function SoldierModal({ soldier, onClose, onSelect }) {
  if (!soldier) return null;

  const currentIndex = soldiers.findIndex((s) => s.id === soldier.id);
  const handlePrev = () => {
    const prev = soldiers[(currentIndex - 1 + soldiers.length) % soldiers.length];
    onSelect(prev);
  };
  const handleNext = () => {
    const next = soldiers[(currentIndex + 1) % soldiers.length];
    onSelect(next);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="soldier-card" onClick={(e) => e.stopPropagation()}>
        <div className="card-header">
          <span className="coords">
            MEMORIAL {String(soldier.id).padStart(2, '0')} / 20
          </span>
          <button className="close-btn" onClick={onClose}>
            CLOSE ×
          </button>
        </div>

        <p className="soldier-rank">{soldier.rank}</p>
        <h3 className="soldier-name">{soldier.name}</h3>
        <p className="soldier-meta">
          {soldier.hometown}, {soldier.state}
        </p>
        <p className="soldier-note">{soldier.note}</p>

        <div className="card-nav">
          <button onClick={handlePrev}>← PREV</button>
          <button onClick={handleNext}>NEXT →</button>
        </div>
      </div>
    </div>
  );
}