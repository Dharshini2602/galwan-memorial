import { useEffect, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import Lenis from 'lenis';
import GalwanScene from './components/GalwanScene';

export default function App() {
  const scrollProgress = useRef(0);

  useEffect(() => {
    const lenis = new Lenis({ duration: 1.4, smoothWheel: true });

    let rafId;
    function raf(time) {
      lenis.raf(time);
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      scrollProgress.current = maxScroll > 0 ? window.scrollY / maxScroll : 0;
      rafId = requestAnimationFrame(raf);
    }
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, []);

  return (
    <>
      <div className="canvas-wrapper">
        <Canvas camera={{ fov: 50, near: 0.1, far: 200 }}>
          <GalwanScene scrollProgress={scrollProgress} />
        </Canvas>
      </div>

      <main className="scroll-content">
        <section className="chapter">
          <span className="coords">34°45&apos;N 78°10&apos;E — 14,000 FT</span>
          <h1>Galwan Valley</h1>
          <p>
            Eastern Ladakh. June 15, 2020. An interactive memorial to the twenty
            Indian Army soldiers who held the ridge in sub-zero darkness.
          </p>
        </section>

        <section className="chapter">
          <span className="coords">CHAPTER 01 — THE CONFLUENCE</span>
          <h2>Where Galwan Meets Shyok</h2>
          <p>
            Along the Line of Actual Control, steep barren gorges and glacial
            waters carve a narrow corridor toward Patrolling Point 14.
          </p>
        </section>

        <section className="chapter">
          <span className="coords">CHAPTER 02 — NIGHTFALL AT PP-14</span>
          <h2>Silence Before Midnight</h2>
          <p>
            Bound by decades-old border protocols keeping firearms silent, the
            engagement unfolded along sheer, freezing cliffs under a moonless sky.
          </p>
        </section>

        <section className="chapter">
          <span className="coords">CHAPTER 03 — THE TWENTY</span>
          <h2>16 Bihar &amp; Attached Units</h2>
          <p>
            Next milestone: twenty interactive light monoliths rising from this
            plateau, each honoring a fallen soldier.
          </p>
        </section>
      </main>

      <footer className="hud-footer">
        <span>SCROLL TO ASCEND</span>
        <span>LADAKH // LAC</span>
      </footer>
    </>
  );
}