import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

function useTricolourTexture() {
  return useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 600;
    canvas.height = 400;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#FF9933';
    ctx.fillRect(0, 0, 600, 133.3);

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 133.3, 600, 133.4);

    ctx.fillStyle = '#138808';
    ctx.fillRect(0, 266.7, 600, 133.3);

    const cx = 300;
    const cy = 200;
    const radius = 48;

    ctx.strokeStyle = '#000080';
    ctx.fillStyle = '#000080';
    ctx.lineWidth = 4;

    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.lineWidth = 2;
    for (let i = 0; i < 24; i++) {
      const angle = (i * Math.PI * 2) / 24;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius);
      ctx.stroke();
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }, []);
}

export function IndianFlag({ position = [9.8, 2.2, -47.2], scale = 1.08, scrollProgress }) {
  const flagMeshRef = useRef();
  const spotRef = useRef();
  const texture = useTricolourTexture();

  const flagWidth = 2.6;
  const flagHeight = 1.7;

  useFrame(({ clock }) => {
    const scrollT = scrollProgress?.current ?? 1;
    const reveal = THREE.MathUtils.smoothstep(scrollT, 0.84, 0.96);

    if (spotRef.current) {
      spotRef.current.intensity = 4.8 * reveal;
    }

    if (!flagMeshRef.current) return;
    const t = clock.getElapsedTime();
    const geo = flagMeshRef.current.geometry;
    const pos = geo.attributes.position;

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const distFromPole = (x + flagWidth / 2) / flagWidth;
      const wave1 = Math.sin(x * 3.0 - t * 4.2) * 0.17;
      const wave2 = Math.cos(y * 2.4 - t * 2.8) * 0.05;
      pos.setZ(i, (wave1 + wave2) * distFromPole);
    }

    pos.needsUpdate = true;
    geo.computeVertexNormals();
  });

  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.2, 0]} castShadow>
        <cylinderGeometry args={[0.38, 0.5, 0.4, 16]} />
        <meshStandardMaterial color="#1d2022" roughness={0.9} />
      </mesh>

      <mesh position={[0, 3.6, 0]} castShadow>
        <cylinderGeometry args={[0.045, 0.07, 7.2, 12]} />
        <meshStandardMaterial color="#a6b0ba" metalness={0.75} roughness={0.3} />
      </mesh>

      <mesh position={[0, 7.26, 0]}>
        <sphereGeometry args={[0.11, 12, 12]} />
        <meshStandardMaterial color="#d4af37" metalness={0.85} roughness={0.2} />
      </mesh>

      <mesh ref={flagMeshRef} position={[flagWidth / 2 + 0.04, 6.2, 0]} castShadow>
        <planeGeometry args={[flagWidth, flagHeight, 24, 16]} />
        <meshStandardMaterial
          map={texture}
          side={THREE.DoubleSide}
          roughness={0.65}
          metalness={0.05}
        />
      </mesh>

      <pointLight
        ref={spotRef}
        position={[1.0, 5.2, 1.5]}
        intensity={0}
        distance={12}
        color="#dbe8ff"
      />
    </group>
  );
}

export function EternalFlame({ position = [0, 2.2, -43.5], scale = 1.05, scrollProgress }) {
  const outerFlameRef = useRef();
  const innerFlameRef = useRef();
  const lightRef = useRef();
  const embersRef = useRef([]);

  const emberSeeds = useMemo(
    () =>
      Array.from({ length: 12 }, (_, i) => ({
        x: Math.sin(i * 12.7) * 0.16,
        z: Math.cos(i * 19.3) * 0.16,
        speed: 0.42 + (i % 4) * 0.15,
        offset: i * 0.65,
      })),
    []
  );

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const scrollT = scrollProgress?.current ?? 1;
    const ignite = THREE.MathUtils.smoothstep(scrollT, 0.84, 0.96);
    const flicker = 1 + Math.sin(t * 14) * 0.08 + Math.sin(t * 23) * 0.05;

    if (outerFlameRef.current) {
      outerFlameRef.current.visible = ignite > 0.01;
      outerFlameRef.current.scale.set(
        (0.95 + Math.sin(t * 10) * 0.06) * ignite,
        flicker * ignite,
        (0.95 + Math.cos(t * 11) * 0.06) * ignite
      );
      outerFlameRef.current.rotation.y = t * 1.5;
    }

    if (innerFlameRef.current) {
      innerFlameRef.current.visible = ignite > 0.01;
      innerFlameRef.current.scale.set(ignite, flicker * 1.05 * ignite, ignite);
    }

    if (lightRef.current) {
      lightRef.current.intensity =
        (8.0 + Math.sin(t * 16) * 1.4 + Math.cos(t * 9) * 0.7) * ignite;
    }

    embersRef.current.forEach((mesh, i) => {
      if (!mesh) return;
      mesh.visible = ignite > 0.05;
      const seed = emberSeeds[i];
      const progress = (t * seed.speed + seed.offset) % 1;
      mesh.position.y = 0.9 + progress * 1.8;
      mesh.position.x = seed.x + Math.sin(t * 3 + seed.offset) * 0.09;
      mesh.position.z = seed.z + Math.cos(t * 2.5 + seed.offset) * 0.09;
      const s = (1 - progress) * 0.04 * ignite;
      mesh.scale.set(s, s, s);
    });
  });

  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.3, 0]} castShadow>
        <boxGeometry args={[1.0, 0.6, 1.0]} />
        <meshStandardMaterial color="#181b1d" roughness={0.85} metalness={0.2} />
      </mesh>

      <mesh position={[0, 0.68, 0]} castShadow>
        <cylinderGeometry args={[0.35, 0.22, 0.24, 16]} />
        <meshStandardMaterial color="#2b2623" roughness={0.5} metalness={0.7} />
      </mesh>

      <mesh ref={outerFlameRef} position={[0, 1.05, 0]}>
        <coneGeometry args={[0.19, 0.64, 12]} />
        <meshBasicMaterial
          color={[2.6, 0.82, 0.16]}
          toneMapped={false}
          transparent
          opacity={0.9}
        />
      </mesh>

      <mesh ref={innerFlameRef} position={[0, 0.95, 0]}>
        <coneGeometry args={[0.1, 0.36, 10]} />
        <meshBasicMaterial color={[3.6, 2.5, 0.95]} toneMapped={false} />
      </mesh>

      {emberSeeds.map((_, i) => (
        <mesh key={i} ref={(el) => (embersRef.current[i] = el)}>
          <sphereGeometry args={[1, 6, 6]} />
          <meshBasicMaterial color={[3.0, 1.1, 0.2]} toneMapped={false} />
        </mesh>
      ))}

      <pointLight
        ref={lightRef}
        position={[0, 1.4, 0]}
        color="#ff7b29"
        intensity={0}
        distance={18}
        decay={1.7}
      />
    </group>
  );
}

export default function MemorialCenterpiece({ scrollProgress }) {
  const groupRef = useRef();

  useFrame(() => {
    if (!groupRef.current) return;
    const t = scrollProgress?.current ?? 1;
    groupRef.current.visible = t >= 0.78;
  });

  return (
    <group ref={groupRef} name="memorial-centerpiece" visible={false}>
      <EternalFlame position={[0, 2.2, -43.5]} scrollProgress={scrollProgress} />
      <IndianFlag position={[9.8, 2.2, -47.2]} scrollProgress={scrollProgress} />
    </group>
  );
}