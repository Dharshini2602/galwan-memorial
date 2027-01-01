import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';

// Single stylized soldier silhouette with helmet, gear pack, rifle, and subtle breathing/patrol motion
export function Soldier({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  pose = 'guard', // 'guard' | 'salute' | 'patrol'
  patrolDistance = 3,
  patrolSpeed = 0.5,
}) {
  const groupRef = useRef();
  const upperBodyRef = useRef();
  const leftLegRef = useRef();
  const rightLegRef = useRef();

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();

    // Subtle breathing / alertness sway so figures feel alive
    if (upperBodyRef.current) {
      upperBodyRef.current.position.y = 1.15 + Math.sin(t * 1.8 + position[0]) * 0.012;
      upperBodyRef.current.rotation.y = Math.sin(t * 0.5 + position[2]) * 0.08;
    }

    // Optional slow patrol movement along the X axis
    if (pose === 'patrol' && groupRef.current) {
      const offset = Math.sin(t * patrolSpeed) * patrolDistance;
      groupRef.current.position.x = position[0] + offset;

      // Turn around at the ends of the patrol path
      const direction = Math.cos(t * patrolSpeed) >= 0 ? Math.PI / 2 : -Math.PI / 2;
      groupRef.current.rotation.y = direction;

      // Subtle walking leg swing
      const swing = Math.sin(t * patrolSpeed * 8) * 0.25;
      if (leftLegRef.current) leftLegRef.current.rotation.x = swing;
      if (rightLegRef.current) rightLegRef.current.rotation.x = -swing;
    }
  });

  // Dark tactical material: stays moody in fog, catches highlights from searchlights & flares
  const uniformMat = (
    <meshStandardMaterial color="#121614" roughness={0.85} metalness={0.15} />
  );
  const gearMat = (
    <meshStandardMaterial color="#0b0d0c" roughness={0.6} metalness={0.35} />
  );

  return (
    <group ref={groupRef} position={position} rotation={rotation} scale={scale}>
      {/* Left Leg & Boot */}
      <group ref={leftLegRef} position={[-0.13, 0.85, 0]}>
        <mesh position={[0, -0.4, 0]} castShadow>
          <capsuleGeometry args={[0.095, 0.65, 6, 10]} />
          {uniformMat}
        </mesh>
        <mesh position={[0, -0.8, 0.04]} castShadow>
          <boxGeometry args={[0.14, 0.12, 0.24]} />
          {gearMat}
        </mesh>
      </group>

      {/* Right Leg & Boot */}
      <group ref={rightLegRef} position={[0.13, 0.85, 0]}>
        <mesh position={[0, -0.4, 0]} castShadow>
          <capsuleGeometry args={[0.095, 0.65, 6, 10]} />
          {uniformMat}
        </mesh>
        <mesh position={[0, -0.8, 0.04]} castShadow>
          <boxGeometry args={[0.14, 0.12, 0.24]} />
          {gearMat}
        </mesh>
      </group>

      {/* Upper Body Group (breathes & scans slowly) */}
      <group ref={upperBodyRef} position={[0, 1.15, 0]}>
        {/* Torso / Winter Jacket */}
        <mesh position={[0, 0.1, 0]} castShadow>
          <capsuleGeometry args={[0.21, 0.42, 6, 12]} />
          {uniformMat}
        </mesh>

        {/* Tactical Rucksack / High-Altitude Pack */}
        <mesh position={[0, 0.14, -0.22]} castShadow>
          <boxGeometry args={[0.34, 0.48, 0.2]} />
          {gearMat}
        </mesh>

        {/* Head */}
        <mesh position={[0, 0.54, 0]} castShadow>
          <sphereGeometry args={[0.13, 12, 12]} />
          {uniformMat}
        </mesh>

        {/* Army Helmet (distinctive dome silhouette) */}
        <mesh position={[0, 0.58, -0.01]} castShadow>
          <sphereGeometry args={[0.155, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6]} />
          {gearMat}
        </mesh>

        {/* Left Arm */}
        <mesh
          position={[-0.25, 0.06, pose === 'salute' ? 0 : 0.12]}
          rotation={[pose === 'salute' ? 0 : -0.6, 0, 0.15]}
          castShadow
        >
          <capsuleGeometry args={[0.07, 0.42, 6, 8]} />
          {uniformMat}
        </mesh>

        {/* Right Arm (Salute vs. Holding Rifle) */}
        {pose === 'salute' ? (
          <group position={[0.24, 0.24, 0.05]}>
            {/* Upper arm raised */}
            <mesh position={[0.06, 0.06, 0.04]} rotation={[0, 0, -0.9]} castShadow>
              <capsuleGeometry args={[0.065, 0.22, 6, 8]} />
              {uniformMat}
            </mesh>
            {/* Forearm angled to brow */}
            <mesh position={[-0.02, 0.24, 0.1]} rotation={[0.2, 0, 0.75]} castShadow>
              <capsuleGeometry args={[0.06, 0.22, 6, 8]} />
              {uniformMat}
            </mesh>
          </group>
        ) : (
          <mesh position={[0.25, 0.05, 0.12]} rotation={[-0.75, 0, -0.15]} castShadow>
            <capsuleGeometry args={[0.07, 0.42, 6, 8]} />
            {uniformMat}
          </mesh>
        )}

        {/* Rifle Silhouette (shown on guard & patrol poses) */}
        {pose !== 'salute' && (
          <group position={[0.04, 0.05, 0.28]} rotation={[0.15, -0.35, -0.85]}>
            {/* Main Barrel & Receiver */}
            <mesh castShadow>
              <boxGeometry args={[0.045, 0.95, 0.06]} />
              {gearMat}
            </mesh>
            {/* Magazine */}
            <mesh position={[0, -0.05, 0.07]} rotation={[0.25, 0, 0]} castShadow>
              <boxGeometry args={[0.035, 0.18, 0.07]} />
              {gearMat}
            </mesh>
          </group>
        )}
      </group>
    </group>
  );
}

// Pre-arranged squad you can drop straight into your Galwan scene
export default function GalwanSoldiers() {
  return (
    <group name="galwan-soldiers">
      {/* 1. Sentry standing watch near the forward camp */}
      <Soldier position={[-4, 0, -6]} rotation={[0, 0.4, 0]} pose="guard" />

      {/* 2. Soldier slowly patrolling along the ridge/camp perimeter */}
      <Soldier
        position={[2, 0, -8]}
        pose="patrol"
        patrolDistance={3.5}
        patrolSpeed={0.35}
      />

      {/* 3. Lookout on higher ground */}
      <Soldier position={[7, 0.8, -12]} rotation={[0, -0.6, 0]} pose="guard" />

      {/* 4. Lone soldier saluting near the memorial monolith */}
      <Soldier position={[0, 0, -18]} rotation={[0, Math.PI, 0]} pose="salute" />
    </group>
  );
}