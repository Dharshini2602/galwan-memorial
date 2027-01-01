import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

// 1. Procedural Indian Tricolour with 24-spoke Ashoka Chakra (zero image downloads)
function useTricolourTexture() {
  return useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 600;
    canvas.height = 400;
    const ctx = canvas.getContext('2d');

    // Saffron, White, India Green bands
    ctx.fillStyle = '#FF9933';
    ctx.fillRect(0, 0, 600, 133.3);

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 133.3, 600, 133.4);

    ctx.fillStyle = '#138808';
    ctx.fillRect(0, 266.7, 600, 133.3);

    // Ashoka Chakra in the center
    const cx = 300;
    const cy = 200;
    const radius = 48;

    ctx.strokeStyle = '#000080';
    ctx.fillStyle = '#000080';
    ctx.lineWidth = 4;

    // Outer ring
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();

    // Inner hub
    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.fill();

    // 24 spokes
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

// Waving Flag & Pole
export function IndianFlag({ position = [2.6, 0, -19.5], scale = 1 }) {
  const flagMeshRef = useRef();
  const texture = useTricolourTexture();

  const flagWidth = 2.4;
  const flagHeight = 1.6;

  useFrame(({ clock }) => {
    if (!flagMeshRef.current) return;
    const t = clock.getElapsedTime();
    const geo = flagMeshRef.current.geometry;
    const pos = geo.attributes.position;

    // Animate cloth ripple in high-altitude wind (pinned tightly at the pole edge)
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);

      // Distance from flagpole (0 at pole, 1 at outer tip)
      const distFromPole = (x + flagWidth / 2) / flagWidth;
      const wave1 = Math.sin(x * 3.2 - t * 4.5) * 0.16;
      const wave2 = Math.cos(y * 2.5 - t * 3.0) * 0.05;

      pos.setZ(i, (wave1 + wave2) * distFromPole);
    }

    pos.needsUpdate = true;
    geo.computeVertexNormals();
  });

  return (
    <group position={position} scale={scale}>
      {/* Stone Base */}
      <mesh position={[0, 0.18, 0]} castShadow>
        <cylinderGeometry args={[0.35, 0.45, 0.36, 16]} />
        <meshStandardMaterial color="#1d2022" roughness={0.9} />
      </mesh>

      {/* Flagpole */}
      <mesh position={[0, 3.2, 0]} castShadow>
        <cylinderGeometry args={[0.045, 0.065, 6.4, 12]} />
        <meshStandardMaterial color="#9aa4ad" metalness={0.75} roughness={0.3} />
      </mesh>

      {/* Gold Finial Top */}
      <mesh position={[0, 6.45, 0]}>
        <sphereGeometry args={[0.1, 12, 12]} />
        <meshStandardMaterial color="#d4af37" metalness={0.85} roughness={0.2} />
      </mesh>

      {/* Waving Tricolour Fabric */}
      <mesh ref={flagMeshRef} position={[flagWidth / 2 + 0.04, 5.45, 0]} castShadow>
        <planeGeometry args={[flagWidth, flagHeight, 24, 16]} />
        <meshStandardMaterial
          map={texture}
          side={THREE.DoubleSide}
          roughness={0.65}
          metalness={0.05}
        />
      </mesh>

      {/* Subtle upward spotlight so the flag stays visible in night fog */}
      <pointLight position={[0.8, 4.5, 1.2]} intensity={3.5} distance={7} color="#dbe8ff" />
    </group>
  );
}

// 2. Eternal Flame (Amar Jawan style brazier + flickering light + rising embers)
export function EternalFlame({ position = [0, 0, -19.5], scale = 1 }) {
  const outerFlameRef = useRef();
  const innerFlameRef = useRef();
  const lightRef = useRef();
  const embersRef = useRef([]);

  // Fixed seed positions for 10 rising embers
  const emberSeeds = useMemo(
    () =>
      Array.from({ length: 10 }, (_, i) => ({
        x: (Math.sin(i * 12.7) * 0.14),
        z: (Math.cos(i * 19.3) * 0.14),
        speed: 0.45 + (i % 4) * 0.15,
        offset: i * 0.7,
      })),
    []
  );

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();

    // Organic flame flicker
    const flicker = 1 + Math.sin(t * 14) * 0.08 + Math.sin(t * 23) * 0.05;

    if (outerFlameRef.current) {
      outerFlameRef.current.scale.set(0.95 + Math.sin(t * 10) * 0.06, flicker, 0.95 + Math.cos(t * 11) * 0.06);
      outerFlameRef.current.rotation.y = t * 1.5;
    }

    if (innerFlameRef.current) {
      innerFlameRef.current.scale.set(1, flicker * 1.05, 1);
    }

    // Cast warm flickering light onto the saluting soldier & monolith
    if (lightRef.current) {
      lightRef.current.intensity = 6 + Math.sin(t * 16) * 1.2 + Math.cos(t * 9) * 0.6;
    }

    // Float embers upward and recycle them
    embersRef.current.forEach((mesh, i) => {
      if (!mesh) return;
      const seed = emberSeeds[i];
      const progress = (t * seed.speed + seed.offset) % 1;
      mesh.position.y = 0.85 + progress * 1.5;
      mesh.position.x = seed.x + Math.sin(t * 3 + seed.offset) * 0.08;
      mesh.position.z = seed.z + Math.cos(t * 2.5 + seed.offset) * 0.08;
      const s = (1 - progress) * 0.035;
      mesh.scale.set(s, s, s);
    });
  });

  return (
    <group position={position} scale={scale}>
      {/* Dark Memorial Pedestal */}
      <mesh position={[0, 0.3, 0]} castShadow>
        <boxGeometry args={[0.9, 0.6, 0.9]} />
        <meshStandardMaterial color="#181b1d" roughness={0.85} metalness={0.2} />
      </mesh>

      {/* Metal Brazier Bowl */}
      <mesh position={[0, 0.68, 0]} castShadow>
        <cylinderGeometry args={[0.32, 0.2, 0.22, 16]} />
        <meshStandardMaterial color="#2b2623" roughness={0.5} metalness={0.7} />
      </mesh>

      {/* Outer Orange Flame (toneMapped={false} triggers Bloom glow) */}
      <mesh ref={outerFlameRef} position={[0, 1.02, 0]}>
        <coneGeometry args={[0.17, 0.58, 12]} />
        <meshBasicMaterial color={[2.5, 0.8, 0.15]} toneMapped={false} transparent opacity={0.88} />
      </mesh>

      {/* Inner Hot Core */}
      <mesh ref={innerFlameRef} position={[0, 0.93, 0]}>
        <coneGeometry args={[0.09, 0.34, 10]} />
        <meshBasicMaterial color={[3.5, 2.4, 0.9]} toneMapped={false} />
      </mesh>

      {/* Rising Glowing Embers */}
      {emberSeeds.map((_, i) => (
        <mesh key={i} ref={(el) => (embersRef.current[i] = el)}>
          <sphereGeometry args={[1, 6, 6]} />
          <meshBasicMaterial color={[3.0, 1.1, 0.2]} toneMapped={false} />
        </mesh>
      ))}

      {/* Warm Flickering Rim Light */}
      <pointLight
        ref={lightRef}
        position={[0, 1.35, 0]}
        color="#ff7b29"
        intensity={6}
        distance={14}
        decay={1.8}
      />
    </group>
  );
}

// Combined centerpiece dropped right behind your saluting soldier
export default function MemorialCenterpiece() {
  return (
    <group name="memorial-centerpiece">
      <EternalFlame position={[0, 0, -19.5]} />
      <IndianFlag position={[2.6, 0, -19.5]} />
    </group>
  );
}