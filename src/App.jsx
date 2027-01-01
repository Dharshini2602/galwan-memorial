import React, { useState, useEffect, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import GalwanScene from './components/GalwanScene';
import SoldierModal from './components/SoldierModal';
import VoiceoverControls from './components/VoiceoverControls';
import { voiceover } from './utils/voiceover';
import './App.css';

const CHAPTER_COUNT = 8;

const descStyle = {
  maxWidth: '480px',
  marginTop: '0.85rem',
  fontSize: '0.95rem',
  lineHeight: 1.65,
  color: 'rgba(235, 240, 232, 0.86)',
  textShadow: '0 2px 14px rgba(0, 0, 0, 0.9)',
};

export default function App() {
  const scrollProgress = useRef(0);
  const [selectedSoldier, setSelectedSoldier] = useState(null);
  const [activeChapter, setActiveChapter] = useState(0);
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      const maxScroll =
        document.documentElement.scrollHeight - window.innerHeight;
      if (maxScroll > 0) {
        const progress = Math.min(
          Math.max(window.scrollY / maxScroll, 0),
          1
        );
        scrollProgress.current = progress;
        const chapterIdx = Math.min(
          CHAPTER_COUNT - 1,
          Math.floor(progress * CHAPTER_COUNT)
        );
        setActiveChapter(chapterIdx);
        if (entered) {
          voiceover.onScrollChapter(chapterIdx);
        }
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, [entered]);

  const handleEnterMemorial = () => {
    voiceover.unlock();
    setEntered(true);
    voiceover.playChapter(activeChapter, true);
  };

  return (
    <div className="app-container">
      {/* Full-Screen Fixed 3D Viewport */}
      <div
        className="canvas-container"
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100vw',
          height: '100vh',
          zIndex: 0,
        }}
      >
        <Canvas
          shadows
          camera={{ position: [-2, 13, 72], fov: 50 }}
          dpr={[1, 2]}
          style={{ width: '100%', height: '100%', display: 'block' }}
        >
          <GalwanScene
            scrollProgress={scrollProgress}
            selectedSoldier={selectedSoldier}
            onSelectSoldier={setSelectedSoldier}
          />
        </Canvas>
      </div>

      {/* Cinema 2.39:1 Letterbox Bars */}
      <div className="letterbox top" />
      <div className="letterbox bottom" />

      {/* Voiceover Toggle & Replay */}
      {entered && <VoiceoverControls activeChapter={activeChapter} />}

      {/* Enter Memorial Splash (Unlocks Browser Audio) */}
      {!entered && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 30,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'rgba(7, 11, 16, 0.72)',
            backdropFilter: 'blur(4px)',
            textAlign: 'center',
            padding: '2rem',
          }}
        >
          <span
            style={{
              fontSize: '0.8rem',
              letterSpacing: '0.2em',
              color: '#c9a453',
              marginBottom: '0.75rem',
            }}
          >
            15 JUNE 2020 • LADAKH • 14,000 FT
          </span>
          <h1 style={{ margin: 0, fontSize: 'clamp(2.2rem, 5vw, 3.6rem)' }}>
            Galwan Valley Memorial
          </h1>
          <p style={{ ...descStyle, marginTop: '0.9rem', marginBottom: '1.8rem' }}>
            Interactive 3D chronicle with chapter narration and the Wall of Valour.
          </p>
          <button
            type="button"
            onClick={handleEnterMemorial}
            style={{
              padding: '0.85rem 2.2rem',
              borderRadius: '4px',
              border: '1px solid #c9a453',
              background: 'rgba(201, 164, 83, 0.16)',
              color: '#f5e2b0',
              fontSize: '0.92rem',
              letterSpacing: '0.14em',
              textTransform: 'uppercase',
              cursor: 'pointer',
            }}
          >
            Enter Memorial
          </button>
        </div>
      )}

      {/* Scroll-Driven 8-Chapter Timeline */}
      <main
        className="scroll-content"
        style={{
          position: 'relative',
          zIndex: 2,
          background: 'transparent',
          pointerEvents: 'none',
        }}
      >
        {/* 1. THE BUILDUP */}
        <section className="chapter">
          <span className="coords">
            MAY – 14 JUNE 2020 • 34°45&apos;N 78°11&apos;E • 14,000 FT
          </span>
          <h1>Galwan Valley</h1>
          <p className="chapter-desc" style={descStyle}>
            After May border standoffs near the strategic DS-DBO road and June 6
            Corps Commander talks, an unremoved PLA observation post still stood
            on the Indian side near Patrolling Point 14.
          </p>
        </section>

        {/* 2. VERIFICATION PATROL */}
        <section className="chapter">
          <span className="coords">
            15 JUNE 2020 • 19:00 IST • APPROACH TO PP-14
          </span>
          <h2>The Verification Patrol</h2>
          <p className="chapter-desc" style={descStyle}>
            Honouring LAC protocols barring firearms, Col. B. Santosh Babu of 16
            Bihar walked up on foot with 35 soldiers in good faith to verify
            that the temporary post had been dismantled.
          </p>
        </section>

        {/* 3. THE CONFRONTATION */}
        <section className="chapter">
          <span className="coords">19:45 IST • THE RIVER BEND</span>
          <h2>The Unremoved Post</h2>
          <p className="chapter-desc" style={descStyle}>
            Instead of familiar local troops, the patrol met unfamiliar PLA
            soldiers who refused to leave. A heated standoff turned physical as
            Indian troops dismantled the temporary tent.
          </p>
        </section>

        {/* 4. THE AMBUSH */}
        <section className="chapter">
          <span className="coords">21:30 IST • PATROLLING POINT 14</span>
          <h2>Ambush in the Dark</h2>
          <p className="chapter-desc" style={descStyle}>
            As dusk fell into pitch darkness, reinforced troops struck from
            higher ridges with rocks and clubs. Not a single shot was fired.
            Col. Santosh Babu was fatally struck leading from the front.
          </p>
        </section>

        {/* 5. THE COUNTERATTACK */}
        <section className="chapter">
          <span className="coords">
            22:15 IST – EARLY 16 JUNE • HIGH RIDGES
          </span>
          <h2>The Counterattack</h2>
          <p className="chapter-desc" style={descStyle}>
            Reinforced by troops of 3 Punjab Regiment, the men of 16 Bihar
            fought back across three brutal hand-to-hand clashes along sheer,
            narrow cliff ledges through the night.
          </p>
        </section>

        {/* 6. TERRAIN & SUB-ZERO COLD */}
        <section className="chapter">
          <span className="coords">SUB-ZERO MIDNIGHT • GALWAN RIVER</span>
          <h2>Ice &amp; Altitude</h2>
          <p className="chapter-desc" style={descStyle}>
            Above the freezing, fast-flowing glacial river at 14,000 feet,
            crumbling slopes gave way in the dark—where steep falls, extreme
            altitude, and hypothermia proved unforgiving.
          </p>
        </section>

        {/* 7. DAWN & STRATEGIC SHIFT */}
        <section className="chapter">
          <span className="coords">
            16 – 18 JUNE 2020 • LINE OF ACTUAL CONTROL
          </span>
          <h2>Dawn &amp; Turning Point</h2>
          <p className="chapter-desc" style={descStyle}>
            At first light both sides separated to recover the wounded and
            fallen. Ten surrounded Indian soldiers returned on June 18—marking a
            permanent shift in India&apos;s border defence and rules of
            engagement.
          </p>
        </section>

        {/* 8. CASUALTIES & LEGACY */}
        <section className="chapter">
          <span className="coords">
            ETERNAL GUARD • 20 BRAVEHEARTS • 76 INJURED
          </span>
          <h2>Amar Jawan</h2>
          <p className="chapter-desc" style={descStyle}>
            Honouring Col. B. Santosh Babu (Maha Vir Chakra) and the 20 Indian
            Army soldiers who gave their today for India&apos;s tomorrow. Click
            any portrait on the wall to remember them.
          </p>
        </section>
      </main>

      {/* Soldier Profile Modal */}
      {selectedSoldier && (
        <SoldierModal
          soldier={selectedSoldier}
          onClose={() => setSelectedSoldier(null)}
        />
      )}
    </div>
  );
}