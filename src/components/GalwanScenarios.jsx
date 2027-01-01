import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

function hash2D(x, z) {
  const n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function noise2D(x, z) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3.0 - 2.0 * fx);
  const uz = fz * fz * (3.0 - 2.0 * fz);
  const a = hash2D(ix, iz);
  const b = hash2D(ix + 1, iz);
  const c = hash2D(ix, iz + 1);
  const d = hash2D(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

function ridgedFBM(x, z) {
  let value = 0;
  let amp = 0.55;
  let freq = 0.04;
  for (let i = 0; i < 6; i++) {
    const n = noise2D(x * freq, z * freq);
    const ridge = 1.0 - Math.abs(n * 2.0 - 1.0);
    value += ridge * ridge * amp;
    freq *= 2.1;
    amp *= 0.48;
  }
  return value;
}

function riverX(z) {
  return Math.sin(z * 0.035) * 8;
}

function getTerrainY(x, z) {
  const distFromRiver = Math.abs(x - riverX(z));
  const valleyFloor = Math.max(0, distFromRiver - 7);
  const baseWalls = Math.pow(valleyFloor, 1.22) * 0.35;
  const peaks = ridgedFBM(x + 15.2, z - 9.4) * 34.0 * Math.min(1, valleyFloor / 14);
  const distToMemorial = Math.hypot(x, z + 48);
  const plateauBlend = THREE.MathUtils.smoothstep(distToMemorial, 12, 28);
  return Math.max(0, THREE.MathUtils.lerp(2.2, baseWalls + peaks, plateauBlend));
}

// Gates each scenario so it only appears and runs when scrolled into its chapter window
function ScenarioStage({ scrollProgress, start, end, children }) {
  const groupRef = useRef();

  useFrame(() => {
    if (!groupRef.current) return;
    const t = scrollProgress?.current ?? 0;
    const active = t >= start && t <= end;
    groupRef.current.visible = active;
  });

  return (
    <group ref={groupRef} visible={false}>
      {children}
    </group>
  );
}

// Differentiated Indian Army vs. Chinese PLA Soldier Component
function TacticalSoldier({
  x = 0,
  z = 0,
  yOffset = 0,
  rotationY = 0,
  scale = 1,
  faction = 'india', // 'india' | 'china'
  pose = 'stance', // 'march' | 'stance' | 'combat' | 'guard' | 'salute'
  isOfficer = false,
  hasShield = false,
  scrollProgress = null,
  activeStart = 0,
  activeEnd = 1,
  advanceZ = 0, // Moves soldier forward sequentially as user scrolls through chapter
}) {
  const groupRef = useRef();
  const upperRef = useRef();
  const leftLegRef = useRef();
  const rightLegRef = useRef();
  const saluteArmRef = useRef();
  const combatArmRef = useRef();

  const baseY = useMemo(() => getTerrainY(x, z) + yOffset, [x, z, yOffset]);
  const isIndia = faction === 'india';

  // Distinct color palettes for instant visual recognition
  const jacketColor = isIndia ? '#2f4529' : '#434e59'; // Olive Green vs Slate Grey
  const vestColor = isIndia ? '#1d2b1a' : '#20262c';
  const helmetColor = isIndia ? '#3b5432' : '#2d353e';
  const bootColor = '#111412';

  useFrame(({ clock }) => {
    const elapsed = clock.getElapsedTime();
    const t = scrollProgress?.current ?? 0;
    const localT = THREE.MathUtils.clamp(
      (t - activeStart) / Math.max(0.001, activeEnd - activeStart),
      0,
      1
    );

    // Subtle breathing / combat lean
    if (upperRef.current) {
      upperRef.current.position.y = 1.15 + Math.sin(elapsed * 2.1 + x + z) * 0.014;
      if (pose === 'combat') {
        upperRef.current.rotation.x = 0.2 + Math.sin(elapsed * 4.0 + x) * 0.09;
      } else {
        upperRef.current.rotation.y = Math.sin(elapsed * 0.65 + z) * 0.08;
      }
    }

    // Sequential scroll-driven march (Chapter 2 patrol walks forward as you scroll)
    if (pose === 'march' && groupRef.current) {
      const currentZ = z + advanceZ * localT;
      const currentX = riverX(currentZ) + (x - riverX(z));
      groupRef.current.position.x = currentX;
      groupRef.current.position.z = currentZ;
      groupRef.current.position.y = getTerrainY(currentX, currentZ) + yOffset;

      const stride = Math.sin(elapsed * 4.2 + z) * 0.3;
      if (leftLegRef.current) leftLegRef.current.rotation.x = stride;
      if (rightLegRef.current) rightLegRef.current.rotation.x = -stride;
    }

    // Active combat club/staff swing motion (Chapters 4 & 5)
    if (pose === 'combat' && combatArmRef.current) {
      combatArmRef.current.rotation.x = -1.15 + Math.sin(elapsed * 5.2 + x) * 0.35;
    }

    // Sequential salute raise as camera arrives at the Eternal Flame (Chapter 8)
    if (pose === 'salute' && saluteArmRef.current) {
      const saluteBlend = THREE.MathUtils.smoothstep(localT, 0.25, 0.7);
      saluteArmRef.current.rotation.z = THREE.MathUtils.lerp(0.9, 0, saluteBlend);
      saluteArmRef.current.rotation.x = THREE.MathUtils.lerp(0.8, 0, saluteBlend);
    }
  });

  const jacketMat = (
    <meshStandardMaterial color={jacketColor} roughness={0.82} metalness={0.1} />
  );
  const vestMat = (
    <meshStandardMaterial color={vestColor} roughness={0.7} metalness={0.25} />
  );
  const bootMat = (
    <meshStandardMaterial color={bootColor} roughness={0.65} metalness={0.3} />
  );

  return (
    <group
      ref={groupRef}
      position={[x, baseY, z]}
      rotation={[0, rotationY, 0]}
      scale={scale}
    >
      {/* Left Leg */}
      <group ref={leftLegRef} position={[-0.13, 0.85, 0]}>
        <mesh position={[0, -0.4, 0]} castShadow>
          <capsuleGeometry args={[0.095, 0.65, 6, 8]} />
          {jacketMat}
        </mesh>
        <mesh position={[0, -0.8, 0.04]} castShadow>
          <boxGeometry args={[0.14, 0.12, 0.24]} />
          {bootMat}
        </mesh>
      </group>

      {/* Right Leg */}
      <group ref={rightLegRef} position={[0.13, 0.85, 0]}>
        <mesh position={[0, -0.4, 0]} castShadow>
          <capsuleGeometry args={[0.095, 0.65, 6, 8]} />
          {jacketMat}
        </mesh>
        <mesh position={[0, -0.8, 0.04]} castShadow>
          <boxGeometry args={[0.14, 0.12, 0.24]} />
          {bootMat}
        </mesh>
      </group>

      {/* Upper Body */}
      <group ref={upperRef} position={[0, 1.15, 0]}>
        {/* Winter Jacket Torso */}
        <mesh position={[0, 0.1, 0]} castShadow>
          <capsuleGeometry args={[0.215, 0.42, 6, 10]} />
          {jacketMat}
        </mesh>

        {/* Tactical Vest / Body Armor */}
        <mesh position={[0, 0.13, 0.02]} castShadow>
          <boxGeometry args={[0.38, 0.42, 0.27]} />
          {vestMat}
        </mesh>

        {/* High-Altitude Rucksack */}
        <mesh position={[0, 0.15, -0.22]} castShadow>
          <boxGeometry args={[0.34, 0.46, 0.19]} />
          {vestMat}
        </mesh>

        {/* Officer Shoulder Rank Tabs (Col. B. Santosh Babu) */}
        {isOfficer && (
          <>
            <mesh position={[-0.22, 0.35, 0]}>
              <boxGeometry args={[0.11, 0.035, 0.09]} />
              <meshBasicMaterial color={[1.9, 1.45, 0.4]} toneMapped={false} />
            </mesh>
            <mesh position={[0.22, 0.35, 0]}>
              <boxGeometry args={[0.11, 0.035, 0.09]} />
              <meshBasicMaterial color={[1.9, 1.45, 0.4]} toneMapped={false} />
            </mesh>
          </>
        )}

        {/* FACTION SHOULDER INSIGNIA (Readable in Night Fog) */}
        {isIndia ? (
          // Indian Army: Crisp Tricolour Arm Patch (Saffron / White / Green)
          <group position={[-0.29, 0.24, 0.02]}>
            <mesh position={[0, 0.045, 0]}>
              <boxGeometry args={[0.04, 0.038, 0.1]} />
              <meshBasicMaterial color={[2.2, 1.0, 0.2]} toneMapped={false} />
            </mesh>
            <mesh position={[0, 0.005, 0]}>
              <boxGeometry args={[0.04, 0.038, 0.1]} />
              <meshBasicMaterial color={[1.5, 1.5, 1.5]} toneMapped={false} />
            </mesh>
            <mesh position={[0, -0.035, 0]}>
              <boxGeometry args={[0.04, 0.038, 0.1]} />
              <meshBasicMaterial color={[0.25, 1.5, 0.35]} toneMapped={false} />
            </mesh>
          </group>
        ) : (
          // Chinese PLA: Crimson Shoulder Patch + Red Collar Tab
          <group>
            <mesh position={[-0.29, 0.24, 0.02]}>
              <boxGeometry args={[0.04, 0.11, 0.1]} />
              <meshBasicMaterial color={[2.4, 0.22, 0.18]} toneMapped={false} />
            </mesh>
            <mesh position={[0, 0.34, 0.14]}>
              <boxGeometry args={[0.14, 0.04, 0.03]} />
              <meshBasicMaterial color={[2.0, 0.2, 0.18]} toneMapped={false} />
            </mesh>
          </group>
        )}

        {/* Head */}
        <mesh position={[0, 0.54, 0]} castShadow>
          <sphereGeometry args={[0.125, 10, 10]} />
          <meshStandardMaterial color="#1f2321" roughness={0.85} />
        </mesh>

        {/* FACTION HELMET DESIGN */}
        {isIndia ? (
          // Indian Army Patka Helmet (distinctive armored cylindrical brow band + olive dome)
          <group position={[0, 0.58, 0]}>
            <mesh castShadow>
              <sphereGeometry
                args={[0.15, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.58]}
              />
              <meshStandardMaterial color={helmetColor} roughness={0.7} />
            </mesh>
            <mesh position={[0, -0.01, 0]} castShadow>
              <cylinderGeometry args={[0.165, 0.165, 0.095, 14]} />
              <meshStandardMaterial color="#48633d" roughness={0.75} />
            </mesh>
          </group>
        ) : (
          // Chinese PLA Wider QGF / Riot Helmet with Dark Front Visor
          <group position={[0, 0.58, 0]}>
            <mesh castShadow>
              <sphereGeometry
                args={[0.165, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.65]}
              />
              <meshStandardMaterial color={helmetColor} roughness={0.55} metalness={0.25} />
            </mesh>
            {/* Riot Visor Strip */}
            <mesh position={[0, -0.03, 0.14]}>
              <boxGeometry args={[0.22, 0.09, 0.05]} />
              <meshStandardMaterial color="#10151c" roughness={0.2} metalness={0.8} />
            </mesh>
          </group>
        )}

        {/* Left Arm (+ Optional PLA Anti-Riot Shield) */}
        <group
          position={[-0.26, 0.18, 0]}
          rotation={[pose === 'combat' ? -0.85 : pose === 'guard' ? -0.6 : -0.1, 0, 0.15]}
        >
          <mesh position={[0, -0.16, 0.06]} castShadow>
            <capsuleGeometry args={[0.07, 0.42, 6, 8]} />
            {jacketMat}
          </mesh>

          {hasShield && !isIndia && (
            <group position={[-0.08, -0.15, 0.28]} rotation={[0.4, 0.2, 0]}>
              <mesh castShadow>
                <boxGeometry args={[0.52, 0.88, 0.05]} />
                <meshStandardMaterial color="#1d2228" roughness={0.45} metalness={0.55} />
              </mesh>
              <mesh position={[0, 0.22, 0.03]}>
                <boxGeometry args={[0.46, 0.06, 0.02]} />
                <meshBasicMaterial color={[2.0, 0.25, 0.2]} toneMapped={false} />
              </mesh>
            </group>
          )}
        </group>

        {/* Right Arm (Salute / Combat Swing / Guard / March) */}
        {pose === 'salute' ? (
          <group ref={saluteArmRef} position={[0.24, 0.24, 0.05]}>
            <mesh position={[0.06, 0.06, 0.04]} rotation={[0, 0, -0.9]} castShadow>
              <capsuleGeometry args={[0.065, 0.22, 6, 8]} />
              {jacketMat}
            </mesh>
            <mesh position={[-0.02, 0.24, 0.1]} rotation={[0.2, 0, 0.75]} castShadow>
              <capsuleGeometry args={[0.06, 0.22, 6, 8]} />
              {jacketMat}
            </mesh>
          </group>
        ) : (
          <group
            ref={combatArmRef}
            position={[0.26, 0.2, 0]}
            rotation={[pose === 'combat' ? -1.2 : pose === 'guard' ? -0.75 : -0.1, 0, -0.15]}
          >
            <mesh position={[0, -0.18, 0.08]} castShadow>
              <capsuleGeometry args={[0.07, 0.42, 6, 8]} />
              {jacketMat}
            </mesh>

            {/* Hand-to-Hand Club / Baton (Zero Firearms at Galwan) */}
            {pose === 'combat' && (
              <mesh position={[0.02, -0.35, 0.26]} rotation={[1.25, 0, 0]} castShadow>
                <cylinderGeometry args={[0.024, 0.028, 1.15, 8]} />
                <meshStandardMaterial
                  color={isIndia ? '#5c4b37' : '#252a30'}
                  roughness={0.6}
                  metalness={isIndia ? 0.15 : 0.7}
                />
              </mesh>
            )}
          </group>
        )}

        {/* Rifle (Only for Post-Clash Dawn Watch LAC Sentinels in Chapter 7) */}
        {pose === 'guard' && (
          <group position={[0.04, 0.05, 0.28]} rotation={[0.15, -0.35, -0.85]}>
            <mesh castShadow>
              <boxGeometry args={[0.045, 0.95, 0.06]} />
              {bootMat}
            </mesh>
            <mesh position={[0, -0.05, 0.07]} rotation={[0.25, 0, 0]} castShadow>
              <boxGeometry args={[0.035, 0.18, 0.07]} />
              {bootMat}
            </mesh>
          </group>
        )}
      </group>
    </group>
  );
}

// CH 1: DS-DBO Strategic Road Markers
function StrategicRoadMarkers() {
  const markers = useMemo(() => {
    const list = [];
    for (let z = 58; z >= 40; z -= 4.5) {
      const x = riverX(z) - 5.8;
      list.push({ x, y: getTerrainY(x, z), z });
    }
    return list;
  }, []);

  return (
    <group name="ds-dbo-road">
      {markers.map((m, idx) => (
        <group key={idx} position={[m.x, m.y, m.z]}>
          <mesh position={[0, 0.35, 0]}>
            <boxGeometry args={[0.12, 0.7, 0.12]} />
            <meshStandardMaterial color="#cfd6db" roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.62, 0]}>
            <boxGeometry args={[0.14, 0.12, 0.14]} />
            <meshBasicMaterial color={[1.8, 0.95, 0.2]} toneMapped={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

// CH 3: Unremoved PLA Tent that physically collapses as you scroll through Chapter 3
function ContestedTentPP14({ scrollProgress }) {
  const tentMeshRef = useRef();
  const poleRef = useRef();
  const lightRef = useRef();

  const z = 11.5;
  const x = riverX(z) + 4.8;
  const y = getTerrainY(x, z);

  useFrame(() => {
    const t = scrollProgress?.current ?? 0;
    // Collapses progressively between scroll 0.25 and 0.38
    const collapse = THREE.MathUtils.smoothstep(t, 0.25, 0.38);

    if (tentMeshRef.current) {
      tentMeshRef.current.rotation.z = THREE.MathUtils.lerp(0, -0.45, collapse);
      tentMeshRef.current.rotation.x = THREE.MathUtils.lerp(0, 0.22, collapse);
      tentMeshRef.current.scale.y = THREE.MathUtils.lerp(1.0, 0.55, collapse);
      tentMeshRef.current.position.y = THREE.MathUtils.lerp(1.0, 0.55, collapse);
    }

    if (poleRef.current) {
      poleRef.current.rotation.z = THREE.MathUtils.lerp(0.05, 1.05, collapse);
    }

    if (lightRef.current) {
      const vis =
        THREE.MathUtils.smoothstep(t, 0.2, 0.26) *
        (1 - THREE.MathUtils.smoothstep(t, 0.4, 0.46));
      lightRef.current.intensity = 5.5 * vis;
    }
  });

  return (
    <group position={[x, y, z]} rotation={[0, -0.4, 0]}>
      {/* Slate-grey PLA observation tent */}
      <mesh ref={tentMeshRef} position={[0, 1.0, 0]} castShadow>
        <coneGeometry args={[2.1, 2.0, 4]} />
        <meshStandardMaterial color="#3b444d" roughness={0.9} />
      </mesh>
      {/* Red PLA post marker flag */}
      <mesh ref={poleRef} position={[-1.2, 0.9, 0.5]} castShadow>
        <cylinderGeometry args={[0.04, 0.04, 2.3, 8]} />
        <meshStandardMaterial color="#4b473f" roughness={0.85} />
      </mesh>
      {/* Standoff warning flare */}
      <mesh position={[-0.8, 0.18, 1.1]}>
        <sphereGeometry args={[0.13, 8, 8]} />
        <meshBasicMaterial color={[2.5, 0.55, 0.15]} toneMapped={false} />
      </mesh>
      <pointLight ref={lightRef} position={[-0.8, 1.2, 1.1]} color="#ff632b" intensity={0} distance={14} />
    </group>
  );
}

// CH 4: Falling Rocks & Crimson Ambush Flare (Only Active in Chapter 4)
function AmbushRockfall({ scrollProgress }) {
  const rocksRef = useRef([]);
  const flareLightRef = useRef();

  const rocks = useMemo(
    () =>
      Array.from({ length: 20 }, (_, i) => {
        const side = i % 2 === 0 ? -1 : 1;
        const z = -6 - (i % 9) * 1.15;
        const startX = riverX(z) + side * (11.5 + (i % 3) * 1.5);
        const endX = riverX(z) + side * (3.5 + (i % 4) * 0.7);
        return {
          startX,
          endX,
          z,
          startY: getTerrainY(startX, z) + 0.6,
          endY: getTerrainY(endX, z) + 0.2,
          speed: 0.34 + (i % 5) * 0.09,
          offset: i * 0.37,
          size: 0.2 + (i % 3) * 0.1,
        };
      }),
    []
  );

  useFrame(({ clock }) => {
    const t = scrollProgress?.current ?? 0;
    const activeIntensity =
      THREE.MathUtils.smoothstep(t, 0.36, 0.42) *
      (1 - THREE.MathUtils.smoothstep(t, 0.55, 0.61));

    const elapsed = clock.getElapsedTime();

    if (activeIntensity > 0.01) {
      rocksRef.current.forEach((mesh, i) => {
        if (!mesh) return;
        const r = rocks[i];
        const p = (elapsed * r.speed + r.offset) % 1;
        const ease = p * p;
        mesh.position.x = THREE.MathUtils.lerp(r.startX, r.endX, p);
        mesh.position.y = THREE.MathUtils.lerp(r.startY, r.endY, ease);
        mesh.position.z = r.z + Math.sin(p * 6 + r.offset) * 0.35;
        mesh.rotation.x = elapsed * 4.5 + r.offset;
        mesh.rotation.z = elapsed * 3.2;
      });
    }

    if (flareLightRef.current) {
      flareLightRef.current.intensity =
        (9.5 + Math.sin(elapsed * 12) * 2.5) * activeIntensity;
    }
  });

  return (
    <group name="ambush-rockfall">
      {rocks.map((r, i) => (
        <mesh key={i} ref={(el) => (rocksRef.current[i] = el)} scale={r.size}>
          <dodecahedronGeometry args={[1, 0]} />
          <meshStandardMaterial color="#454a4f" roughness={0.95} />
        </mesh>
      ))}
      <pointLight
        ref={flareLightRef}
        position={[riverX(-10), 10.5, -10]}
        color="#ff3b1f"
        intensity={0}
        distance={28}
      />
    </group>
  );
}

// CH 5: Counterattack Tactical Rim Light (Illuminates 16 Bihar & 3 Punjab push)
function CounterattackLight({ scrollProgress }) {
  const lightRef = useRef();

  useFrame(({ clock }) => {
    const t = scrollProgress?.current ?? 0;
    const vis =
      THREE.MathUtils.smoothstep(t, 0.5, 0.56) *
      (1 - THREE.MathUtils.smoothstep(t, 0.69, 0.75));
    if (lightRef.current) {
      lightRef.current.intensity =
        (7.5 + Math.sin(clock.getElapsedTime() * 8) * 1.4) * vis;
    }
  });

  return (
    <pointLight
      ref={lightRef}
      position={[riverX(-20), 8.5, -20]}
      color="#ffaa52"
      intensity={0}
      distance={26}
    />
  );
}

// CH 6: Freezing Glacial River Mist & Jagged Boulders
function GlacialRiverMist({ scrollProgress }) {
  const puffsRef = useRef([]);
  const lightRef = useRef();

  const puffs = useMemo(
    () =>
      Array.from({ length: 16 }, (_, i) => {
        const z = -24 - i * 0.9;
        return {
          baseX: riverX(z) + Math.sin(i * 2.3) * 2.8,
          baseY: 0.7 + (i % 3) * 0.65,
          z,
          scale: 2.2 + (i % 4) * 0.9,
          speed: 0.25 + (i % 3) * 0.12,
        };
      }),
    []
  );

  const boulders = useMemo(
    () =>
      Array.from({ length: 12 }, (_, i) => {
        const side = i % 2 === 0 ? -1 : 1;
        const z = -25 - i * 0.85;
        const x = riverX(z) + side * (4.4 + (i % 3) * 0.9);
        return { x, y: getTerrainY(x, z), z, s: 0.45 + (i % 3) * 0.3 };
      }),
    []
  );

  useFrame(({ clock }) => {
    const t = scrollProgress?.current ?? 0;
    const vis =
      THREE.MathUtils.smoothstep(t, 0.63, 0.7) *
      (1 - THREE.MathUtils.smoothstep(t, 0.82, 0.88));
    const elapsed = clock.getElapsedTime();

    puffsRef.current.forEach((mesh, i) => {
      if (!mesh) return;
      const p = puffs[i];
      mesh.position.x = p.baseX + Math.sin(elapsed * p.speed + i) * 1.6;
      mesh.position.y = p.baseY + Math.cos(elapsed * 0.4 + i) * 0.25;
    });

    if (lightRef.current) {
      lightRef.current.intensity = 7.0 * vis;
    }
  });

  return (
    <group name="glacial-river-mist">
      {puffs.map((p, i) => (
        <mesh
          key={i}
          ref={(el) => (puffsRef.current[i] = el)}
          position={[p.baseX, p.baseY, p.z]}
          scale={[p.scale * 1.6, p.scale * 0.45, p.scale]}
        >
          <sphereGeometry args={[1, 8, 8]} />
          <meshBasicMaterial
            color="#9bc3d9"
            transparent
            opacity={0.13}
            depthWrite={false}
          />
        </mesh>
      ))}

      {boulders.map((b, i) => (
        <mesh key={i} position={[b.x, b.y + 0.15, b.z]} scale={b.s} castShadow>
          <dodecahedronGeometry args={[1, 0]} />
          <meshStandardMaterial color="#2a3338" roughness={0.88} />
        </mesh>
      ))}

      <pointLight
        ref={lightRef}
        position={[riverX(-29), 4.5, -29]}
        color="#6fb7e6"
        intensity={0}
        distance={24}
      />
    </group>
  );
}

// CH 7: Stone Sangar Watchpost
function DawnWatchPost() {
  const z = -37.5;
  const x = riverX(z) - 5.2;
  const y = getTerrainY(x, z);

  return (
    <group position={[x, y, z]} rotation={[0, 0.35, 0]}>
      <mesh position={[0, 0.45, 0]} castShadow>
        <boxGeometry args={[2.8, 0.9, 0.55]} />
        <meshStandardMaterial color="#3c4240" roughness={0.95} />
      </mesh>
      <mesh position={[-1.3, 0.45, -0.7]} rotation={[0, Math.PI / 2, 0]} castShadow>
        <boxGeometry args={[1.4, 0.9, 0.5]} />
        <meshStandardMaterial color="#353b39" roughness={0.95} />
      </mesh>
    </group>
  );
}

export default function GalwanScenarios({ scrollProgress }) {
  return (
    <group name="galwan-sequential-scenarios">
      {/* CHAPTER 1 (0.00 -> 0.20): THE BUILDUP — DS-DBO Road & Indian Lookout */}
      <ScenarioStage scrollProgress={scrollProgress} start={0.0} end={0.21}>
        <StrategicRoadMarkers />
        <TacticalSoldier
          faction="india"
          x={riverX(46) - 5.0}
          z={46}
          rotationY={0.4}
          pose="stance"
        />
      </ScenarioStage>

      {/* CHAPTER 2 (0.07 -> 0.33): VERIFICATION PATROL — Col. Santosh Babu & 16 Bihar walking forward */}
      <ScenarioStage scrollProgress={scrollProgress} start={0.07} end={0.33}>
        <TacticalSoldier
          faction="india"
          isOfficer
          x={riverX(30) - 4.4}
          z={30}
          rotationY={Math.PI}
          pose="march"
          scale={1.08}
          scrollProgress={scrollProgress}
          activeStart={0.09}
          activeEnd={0.28}
          advanceZ={-9.5}
        />
        <TacticalSoldier
          faction="india"
          x={riverX(32.5) - 5.0}
          z={32.5}
          rotationY={Math.PI}
          pose="march"
          scrollProgress={scrollProgress}
          activeStart={0.09}
          activeEnd={0.28}
          advanceZ={-9.5}
        />
        <TacticalSoldier
          faction="india"
          x={riverX(34.5) - 4.1}
          z={34.5}
          rotationY={Math.PI}
          pose="march"
          scrollProgress={scrollProgress}
          activeStart={0.09}
          activeEnd={0.28}
          advanceZ={-9.5}
        />
        <TacticalSoldier
          faction="india"
          x={riverX(36.8) - 4.8}
          z={36.8}
          rotationY={Math.PI}
          pose="march"
          scrollProgress={scrollProgress}
          activeStart={0.09}
          activeEnd={0.28}
          advanceZ={-9.5}
        />
      </ScenarioStage>

      {/* CHAPTER 3 (0.20 -> 0.46): CONFRONTATION AT THE UNREMOVED POST */}
      <ScenarioStage scrollProgress={scrollProgress} start={0.2} end={0.46}>
        <ContestedTentPP14 scrollProgress={scrollProgress} />
        {/* Indian Army Verification Patrol (Olive Green + Tricolour Patch) */}
        <TacticalSoldier faction="india" isOfficer x={riverX(13.5) + 1.8} z={13.5} rotationY={2.5} pose="stance" scale={1.06} />
        <TacticalSoldier faction="india" x={riverX(13.8) + 3.1} z={13.8} rotationY={2.7} pose="stance" />
        <TacticalSoldier faction="india" x={riverX(14.5) + 2.3} z={14.5} rotationY={2.6} pose="stance" />
        {/* Opposing Chinese PLA Troops (Slate Grey + Visor Helmet + Riot Shield + Red Insignia) */}
        <TacticalSoldier faction="china" hasShield x={riverX(10.2) + 3.2} z={10.2} rotationY={-0.4} pose="stance" />
        <TacticalSoldier faction="china" hasShield x={riverX(9.6) + 4.4} z={9.6} rotationY={-0.5} pose="stance" />
        <TacticalSoldier faction="china" x={riverX(9.0) + 2.6} z={9.0} rotationY={-0.3} pose="stance" />
      </ScenarioStage>

      {/* CHAPTER 4 (0.35 -> 0.61): AMBUSH FROM HIGH RIDGES */}
      <ScenarioStage scrollProgress={scrollProgress} start={0.35} end={0.61}>
        <AmbushRockfall scrollProgress={scrollProgress} />
        {/* PLA Ambushers on Higher Ridges (Slate Grey + Crimson + Shields/Clubs) */}
        <TacticalSoldier faction="china" hasShield x={riverX(-8) - 11.5} z={-8} rotationY={1.3} pose="combat" scale={1.15} />
        <TacticalSoldier faction="china" x={riverX(-10.5) - 12.2} z={-10.5} rotationY={1.4} pose="combat" scale={1.15} />
        <TacticalSoldier faction="china" hasShield x={riverX(-13) - 11.0} z={-13} rotationY={1.2} pose="combat" scale={1.15} />
        <TacticalSoldier faction="china" hasShield x={riverX(-9.5) + 11.8} z={-9.5} rotationY={-1.4} pose="combat" scale={1.15} />
        <TacticalSoldier faction="china" x={riverX(-12.5) + 12.0} z={-12.5} rotationY={-1.3} pose="combat" scale={1.15} />
        {/* Outnumbered Indian Patrol Holding the Gorge Trail Below (Olive Green + Tricolour) */}
        <TacticalSoldier faction="india" isOfficer x={riverX(-10) - 3.6} z={-10} rotationY={2.8} pose="combat" scale={1.08} />
        <TacticalSoldier faction="india" x={riverX(-11.5) - 4.6} z={-11.5} rotationY={3.0} pose="combat" />
        <TacticalSoldier faction="india" x={riverX(-12.8) - 3.2} z={-12.8} rotationY={2.5} pose="combat" />
      </ScenarioStage>

      {/* CHAPTER 5 (0.49 -> 0.75): THE COUNTERATTACK — 16 Bihar & 3 Punjab Reinforcements */}
      <ScenarioStage scrollProgress={scrollProgress} start={0.49} end={0.75}>
        <CounterattackLight scrollProgress={scrollProgress} />
        {/* Indian Army Counterattacking up Both Steep Ledges */}
        <TacticalSoldier faction="india" x={riverX(-18.5) - 7.8} z={-18.5} rotationY={2.4} pose="combat" scale={1.12} />
        <TacticalSoldier faction="india" x={riverX(-19.8) - 8.6} z={-19.8} rotationY={2.2} pose="combat" scale={1.12} />
        <TacticalSoldier faction="india" x={riverX(-21.2) - 7.4} z={-21.2} rotationY={2.5} pose="combat" scale={1.12} />
        <TacticalSoldier faction="india" x={riverX(-19.4) + 7.8} z={-19.4} rotationY={-2.4} pose="combat" scale={1.12} />
        {/* PLA Troops Pushed Back Along Upper Cliff Edge */}
        <TacticalSoldier faction="china" hasShield x={riverX(-21.0) - 10.6} z={-21.0} rotationY={-0.6} pose="combat" scale={1.1} />
        <TacticalSoldier faction="china" hasShield x={riverX(-21.8) + 10.2} z={-21.8} rotationY={0.7} pose="combat" scale={1.1} />
      </ScenarioStage>

      {/* CHAPTER 6 (0.62 -> 0.88): ICE & ALTITUDE — FREEZING GALWAN RIVER */}
      <ScenarioStage scrollProgress={scrollProgress} start={0.62} end={0.88}>
        <GlacialRiverMist scrollProgress={scrollProgress} />
      </ScenarioStage>

      {/* CHAPTER 7 (0.76 -> 0.96): DAWN & STRATEGIC SHIFT — Armed Indian Sentinels */}
      <ScenarioStage scrollProgress={scrollProgress} start={0.76} end={0.96}>
        <DawnWatchPost />
        <TacticalSoldier faction="india" x={riverX(-37.5) - 5.6} z={-38.1} rotationY={0.25} pose="guard" scale={1.06} />
        <TacticalSoldier faction="india" x={riverX(-37.5) - 4.4} z={-38.3} rotationY={-0.2} pose="guard" scale={1.06} />
      </ScenarioStage>

      {/* CHAPTER 8 (0.84 -> 1.00): ETERNAL GUARD — Honour Guard Raising Salute */}
      <ScenarioStage scrollProgress={scrollProgress} start={0.84} end={1.01}>
        <TacticalSoldier
          faction="india"
          x={-2.6}
          z={-43.2}
          rotationY={Math.PI - 0.25}
          pose="salute"
          scale={1.12}
          scrollProgress={scrollProgress}
          activeStart={0.86}
          activeEnd={0.99}
        />
        <TacticalSoldier
          faction="india"
          x={2.6}
          z={-43.2}
          rotationY={Math.PI + 0.25}
          pose="salute"
          scale={1.12}
          scrollProgress={scrollProgress}
          activeStart={0.86}
          activeEnd={0.99}
        />
      </ScenarioStage>
    </group>
  );
}