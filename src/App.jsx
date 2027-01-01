import React, { useState, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import GalwanScene from './components/GalwanScene';
import GalwanSoldiers from './components/SoldierSilhouette';
import MemorialCenterpiece from './components/MemorialCenterpiece';
import SoldierModal from './components/SoldierModal';
import './App.css';

const descStyle = {
  maxWidth: '480px',
  marginTop: '0.85rem',
  fontSize: '0.95rem',
  lineHeight: 1.65,
  color: 'rgba(235, 240, 232, 0.85)',
  textShadow: '0 2px 14px rgba(0, 0, 0, 0.9)',
};

export default function App() {
  const [scrollProgress, setScrollProgress] = useState(0);
  const [selectedSoldier, setSelectedSoldier] = useState(null);

  useEffect(() => {
    const handleScroll = () => {
      const maxScroll =
        document.documentElement.scrollHeight - window.innerHeight;
      if (maxScroll > 0) {
        const progress = Math.min(Math.max(window.scrollY / maxScroll, 0), 1);
        setScrollProgress(progress);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div className="app-container">
      {/* Fixed 3D Viewport */}
      <div
        className="canvas-container"
        style={{
          position: 'fixed',
          inset: 0,
          width: '100vw',
          height: '100vh',
          zIndex: 0,
        }}
      >
        <Canvas shadows camera={{ position: [0, 6, 18], fov: 50 }} dpr={[1, 2]}>
          <GalwanScene
            scrollProgress={scrollProgress}
            selectedSoldier={selectedSoldier}
            onSelectSoldier={setSelectedSoldier}
          />
          <GalwanSoldiers />
          <MemorialCenterpiece />
        </Canvas>
      </div>

      {/* Cinema 2.39:1 Letterbox Bars */}
      <div className="letterbox top" />
      <div className="letterbox bottom" />

      {/* Scroll-Driven 8-Chapter Timeline */}
      <main className="scroll-content">
        {/* 1. THE BUILDUP */}
        <section className="chapter">
          <span className="coords">
            MAY – 14 JUNE 2020 • 34°45&apos;N 78°11&apos;E • 14,000 FT
          </span>
          <h1>Galwan Valley</h1>
          <p className="chapter-desc" style={descStyle}>
            After May border standoffs near the strategic DS-DBO road and June 6
            Corps Commander talks, an unremoved observation post still stood on
            the Indian side near Patrolling Point 14.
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
            Indian troops dismantled the tent.
          </p>
        </section>

        {/* 4. THE AMBUSH */}
        <section className="chapter">
          <span className="coords">21:30 IST • PATROLLING POINT 14</span>
          <h2>Ambush in the Dark</h2>
          <p className="chapter-desc" style={descStyle}>
            As dusk fell into pitch darkness, reinforced troops struck from
            higher ground with rocks and clubs. Not a single shot was fired.
            Col. Santosh Babu was fatally struck leading his men at the front.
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
            Army soldiers who laid down their lives for the nation. Select any
            monolith to remember them.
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