import React, { useEffect, useMemo, useRef } from 'react';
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

function useFactionTextures() {
  const textures = useMemo(() => {
    const indCanvas = document.createElement('canvas');
    indCanvas.width = 256;
    indCanvas.height = 256;
    const ictx = indCanvas.getContext('2d');
    ictx.fillStyle = '#4e6339';
    ictx.fillRect(0, 0, 256, 256);

    const indColors = ['#354527', '#735b3f', '#8d7d5c', '#3f5230', '#5e4b34'];
    for (let i = 0; i < 85; i++) {
      const px = hash2D(i * 1.7, 3.1) * 256;
      const py = hash2D(i * 2.9, 7.4) * 256;
      const rx = 14 + hash2D(i, 11.2) * 30;
      const ry = 10 + hash2D(i, 19.8) * 22;
      const rot = hash2D(i, 23.5) * Math.PI;
      ictx.fillStyle = indColors[i % indColors.length];
      ictx.beginPath();
      ictx.ellipse(px, py, rx, ry, rot, 0, Math.PI * 2);
      ictx.fill();
    }
    const indianCamo = new THREE.CanvasTexture(indCanvas);
    indianCamo.colorSpace = THREE.SRGBColorSpace;
    indianCamo.wrapS = indianCamo.wrapT = THREE.RepeatWrapping;

    const plaCanvas = document.createElement('canvas');
    plaCanvas.width = 256;
    plaCanvas.height = 256;
    const pctx = plaCanvas.getContext('2d');
    pctx.fillStyle = '#6c7c8c';
    pctx.fillRect(0, 0, 256, 256);

    const plaColors = ['#909fad', '#404c59', '#566575', '#b0bcc7', '#787d7a'];
    const cell = 12;
    for (let y = 0; y < 256; y += cell) {
      for (let x = 0; x < 256; x += cell) {
        const r = hash2D(x * 0.17, y * 0.31);
        if (r > 0.25) {
          const idx = Math.floor(r * 10) % plaColors.length;
          pctx.fillStyle = plaColors[idx];
          pctx.fillRect(x, y, cell, cell);
        }
      }
    }
    const plaCamo = new THREE.CanvasTexture(plaCanvas);
    plaCamo.colorSpace = THREE.SRGBColorSpace;
    plaCamo.wrapS = plaCamo.wrapT = THREE.RepeatWrapping;

    const patchCanvas = document.createElement('canvas');
    patchCanvas.width = 96;
    patchCanvas.height = 64;
    const fctx = patchCanvas.getContext('2d');
    fctx.fillStyle = '#e88824';
    fctx.fillRect(0, 0, 96, 21);
    fctx.fillStyle = '#eef2f5';
    fctx.fillRect(0, 21, 96, 22);
    fctx.fillStyle = '#157d10';
    fctx.fillRect(0, 43, 96, 21);
    fctx.fillStyle = '#122773';
    fctx.beginPath();
    fctx.arc(48, 32, 6, 0, Math.PI * 2);
    fctx.fill();
    const tricolourPatch = new THREE.CanvasTexture(patchCanvas);
    tricolourPatch.colorSpace = THREE.SRGBColorSpace;

    return { indianCamo, plaCamo, tricolourPatch };
  }, []);

  useEffect(() => {
    return () => {
      textures.indianCamo.dispose();
      textures.plaCamo.dispose();
      textures.tricolourPatch.dispose();
    };
  }, [textures]);

  return textures;
}

function ScenarioStage({ scrollProgress, start, end, children }) {
  const groupRef = useRef();

  useFrame(() => {
    if (!groupRef.current) return;
    const t = scrollProgress?.current ?? 0;
    groupRef.current.visible = t >= start && t <= end;
  });

  return (
    <group ref={groupRef} visible={false}>
      {children}
    </group>
  );
}

function TacticalSoldier({
  x = 0,
  z = 0,
  yOffset = 0,
  rotationY = 0,
  scale = 1,
  faction = 'india',
  variant = 'patka',
  pose = 'stance',
  hasShield = false,
  textures,
  scrollProgress = null,
  activeStart = 0,
  activeEnd = 1,
  advanceZ = 0,
}) {
  const groupRef = useRef();
  const upperRef = useRef();
  const leftLegRef = useRef();
  const rightLegRef = useRef();
  const saluteArmRef = useRef();
  const combatArmRef = useRef();

  const baseY = useMemo(() => getTerrainY(x, z) + yOffset, [x, z, yOffset]);
  const isIndia = faction === 'india';
  const isOfficer = isIndia && variant === 'officer';
  const isSikh = isIndia && variant === 'sikh';

  const torsoWidth = isIndia ? 1.0 : 1.12;
  const skinColor = isIndia ? '#b87f5a' : '#d2b49c';

  useFrame(({ clock }) => {
    const elapsed = clock.getElapsedTime();
    const t = scrollProgress?.current ?? 0;
    const localT = THREE.MathUtils.clamp(
      (t - activeStart) / Math.max(0.001, activeEnd - activeStart),
      0,
      1
    );

    if (upperRef.current) {
      upperRef.current.position.y = 1.15 + Math.sin(elapsed * 2.1 + x + z) * 0.014;
      if (pose === 'combat') {
        upperRef.current.rotation.x = 0.2 + Math.sin(elapsed * 4.0 + x) * 0.09;
      } else {
        upperRef.current.rotation.y = Math.sin(elapsed * 0.65 + z) * 0.08;
      }
    }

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

    if (pose === 'combat' && combatArmRef.current) {
      combatArmRef.current.rotation.x = -1.15 + Math.sin(elapsed * 5.2 + x) * 0.35;
    }

    if (pose === 'salute' && saluteArmRef.current) {
      const saluteBlend = THREE.MathUtils.smoothstep(localT, 0.25, 0.7);
      saluteArmRef.current.rotation.z = THREE.MathUtils.lerp(0.9, 0, saluteBlend);
      saluteArmRef.current.rotation.x = THREE.MathUtils.lerp(0.8, 0, saluteBlend);
    }
  });

  const uniformMat = (
    <meshStandardMaterial
      map={isIndia ? textures.indianCamo : textures.plaCamo}
      roughness={0.86}
      metalness={0.05}
    />
  );

  const vestMat = (
    <meshStandardMaterial
      color={isIndia ? '#4a5739' : '#1b1f24'}
      roughness={isIndia ? 0.85 : 0.45}
      metalness={isIndia ? 0.08 : 0.35}
    />
  );

  const bootMat = (
    <meshStandardMaterial
      color={isIndia ? '#3a2c20' : '#14171a'}
      roughness={0.75}
      metalness={0.18}
    />
  );

  return (
    <group
      ref={groupRef}
      position={[x, baseY, z]}
      rotation={[0, rotationY, 0]}
      scale={scale}
    >
      <group ref={leftLegRef} position={[-0.13, 0.85, 0]}>
        <mesh position={[0, -0.4, 0]} castShadow>
          <capsuleGeometry args={[0.098, 0.65, 6, 8]} />
          {uniformMat}
        </mesh>
        {!isIndia && (
          <mesh position={[0, -0.36, 0.09]}>
            <boxGeometry args={[0.13, 0.16, 0.06]} />
            <meshStandardMaterial color="#181c20" roughness={0.4} metalness={0.35} />
          </mesh>
        )}
        <mesh position={[0, -0.8, 0.04]} castShadow>
          <boxGeometry args={[0.145, 0.13, 0.25]} />
          {bootMat}
        </mesh>
      </group>

      <group ref={rightLegRef} position={[0.13, 0.85, 0]}>
        <mesh position={[0, -0.4, 0]} castShadow>
          <capsuleGeometry args={[0.098, 0.65, 6, 8]} />
          {uniformMat}
        </mesh>
        {!isIndia && (
          <mesh position={[0, -0.36, 0.09]}>
            <boxGeometry args={[0.13, 0.16, 0.06]} />
            <meshStandardMaterial color="#181c20" roughness={0.4} metalness={0.35} />
          </mesh>
        )}
        <mesh position={[0, -0.8, 0.04]} castShadow>
          <boxGeometry args={[0.145, 0.13, 0.25]} />
          {bootMat}
        </mesh>
      </group>

      <group ref={upperRef} position={[0, 1.15, 0]}>
        <mesh position={[0, 0.1, 0]} scale={[torsoWidth, 1, 1]} castShadow>
          <capsuleGeometry args={[0.22, 0.44, 6, 10]} />
          {uniformMat}
        </mesh>

        {isIndia ? (
          <>
            <mesh position={[0, 0.11, 0.02]} castShadow>
              <boxGeometry args={[0.37, 0.38, 0.26]} />
              {vestMat}
            </mesh>
            <mesh position={[0, -0.1, 0.01]}>
              <boxGeometry args={[0.42, 0.075, 0.28]} />
              <meshStandardMaterial color="#6e5c40" roughness={0.85} />
            </mesh>
            <mesh position={[0, 0.37, 0.01]}>
              <cylinderGeometry args={[0.145, 0.16, 0.11, 12]} />
              <meshStandardMaterial color="#596b45" roughness={0.92} />
            </mesh>
            <mesh position={[0, 0.14, -0.23]} castShadow>
              <boxGeometry args={[0.34, 0.46, 0.19]} />
              <meshStandardMaterial color="#3c4b2e" roughness={0.88} />
            </mesh>
            <mesh position={[-0.295, 0.2, 0.02]} rotation={[0, -Math.PI / 2, 0]}>
              <planeGeometry args={[0.11, 0.075]} />
              <meshStandardMaterial map={textures.tricolourPatch} roughness={0.75} />
            </mesh>
            {isOfficer && (
              <>
                <mesh position={[-0.21, 0.35, 0]}>
                  <boxGeometry args={[0.12, 0.032, 0.085]} />
                  <meshStandardMaterial color="#d4af37" metalness={0.75} roughness={0.3} />
                </mesh>
                <mesh position={[0.21, 0.35, 0]}>
                  <boxGeometry args={[0.12, 0.032, 0.085]} />
                  <meshStandardMaterial color="#d4af37" metalness={0.75} roughness={0.3} />
                </mesh>
                <mesh position={[0.14, 0.62, -0.24]}>
                  <cylinderGeometry args={[0.008, 0.01, 0.62, 6]} />
                  <meshStandardMaterial color="#25282a" metalness={0.6} roughness={0.4} />
                </mesh>
              </>
            )}
          </>
        ) : (
          <>
            <mesh position={[0, 0.13, 0.03]} castShadow>
              <boxGeometry args={[0.45, 0.46, 0.31]} />
              {vestMat}
            </mesh>
            <mesh position={[-0.28, 0.27, 0.01]} rotation={[0, 0, 0.25]} castShadow>
              <boxGeometry args={[0.15, 0.22, 0.22]} />
              <meshStandardMaterial color="#1f2429" roughness={0.4} metalness={0.4} />
            </mesh>
            <mesh position={[0.28, 0.27, 0.01]} rotation={[0, 0, -0.25]} castShadow>
              <boxGeometry args={[0.15, 0.22, 0.22]} />
              <meshStandardMaterial color="#1f2429" roughness={0.4} metalness={0.4} />
            </mesh>
            <mesh position={[0, -0.18, 0]} scale={[torsoWidth, 1, 1]}>
              <cylinderGeometry args={[0.22, 0.26, 0.24, 10]} />
              {uniformMat}
            </mesh>
            <mesh position={[0, 0.14, -0.24]} castShadow>
              <boxGeometry args={[0.36, 0.44, 0.18]} />
              <meshStandardMaterial color="#37414b" roughness={0.8} />
            </mesh>
          </>
        )}

        <group position={[0, 0.54, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[0.125, 12, 12]} />
            <meshStandardMaterial color={skinColor} roughness={0.78} />
          </mesh>

          {isIndia ? (
            <>
              <mesh position={[-0.04, 0.015, 0.115]}>
                <sphereGeometry args={[0.012, 6, 6]} />
                <meshStandardMaterial color="#1d1815" />
              </mesh>
              <mesh position={[0.04, 0.015, 0.115]}>
                <sphereGeometry args={[0.012, 6, 6]} />
                <meshStandardMaterial color="#1d1815" />
              </mesh>

              {isOfficer && (
                <mesh position={[0, -0.032, 0.12]}>
                  <boxGeometry args={[0.068, 0.016, 0.018]} />
                  <meshStandardMaterial color="#1a1512" roughness={0.95} />
                </mesh>
              )}
              {isSikh && (
                <mesh position={[0, -0.065, 0.065]} scale={[1.0, 1.05, 0.85]}>
                  <sphereGeometry args={[0.095, 10, 8]} />
                  <meshStandardMaterial color="#1b1613" roughness={0.95} />
                </mesh>
              )}

              {isSikh ? (
                <group position={[0, 0.055, -0.005]}>
                  <mesh scale={[1.06, 0.96, 1.12]} castShadow>
                    <sphereGeometry args={[0.155, 14, 12]} />
                    <meshStandardMaterial color="#3c542e" roughness={0.85} />
                  </mesh>
                  <mesh position={[0, -0.02, 0.015]} rotation={[0.35, 0, 0.25]} castShadow>
                    <torusGeometry args={[0.12, 0.042, 8, 16]} />
                    <meshStandardMaterial color="#4b683a" roughness={0.82} />
                  </mesh>
                  <mesh position={[0, -0.02, 0.015]} rotation={[0.35, 0, -0.25]} castShadow>
                    <torusGeometry args={[0.12, 0.042, 8, 16]} />
                    <meshStandardMaterial color="#364c29" roughness={0.82} />
                  </mesh>
                </group>
              ) : (
                <group position={[0, 0.04, 0]}>
                  <mesh castShadow>
                    <sphereGeometry
                      args={[0.146, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56]}
                    />
                    <meshStandardMaterial color="#4b613a" roughness={0.78} />
                  </mesh>
                  <mesh position={[0, -0.005, 0]} castShadow>
                    <cylinderGeometry args={[0.168, 0.172, 0.11, 16]} />
                    <meshStandardMaterial
                      map={textures.indianCamo}
                      roughness={0.82}
                    />
                  </mesh>
                </group>
              )}
            </>
          ) : (
            <>
              <mesh position={[0, -0.035, 0.02]}>
                <cylinderGeometry args={[0.128, 0.126, 0.115, 12]} />
                <meshStandardMaterial color="#181b1f" roughness={0.9} />
              </mesh>

              <group position={[0, 0.04, -0.01]}>
                <mesh castShadow>
                  <sphereGeometry
                    args={[0.172, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.68]}
                  />
                  <meshStandardMaterial
                    color="#586775"
                    roughness={0.42}
                    metalness={0.32}
                  />
                </mesh>
                <mesh position={[0, -0.045, 0.045]} rotation={[0.08, 0, 0]}>
                  <cylinderGeometry
                    args={[0.168, 0.162, 0.135, 16, 1, true, -Math.PI * 0.38, Math.PI * 0.76]}
                  />
                  <meshStandardMaterial
                    color="#1a2430"
                    roughness={0.12}
                    metalness={0.75}
                    transparent
                    opacity={0.78}
                    side={THREE.DoubleSide}
                  />
                </mesh>
              </group>
            </>
          )}
        </group>

        <group
          position={[-0.27 * torsoWidth, 0.18, 0]}
          rotation={[pose === 'combat' ? -0.85 : pose === 'guard' ? -0.6 : -0.1, 0, 0.15]}
        >
          <mesh position={[0, -0.16, 0.06]} castShadow>
            <capsuleGeometry args={[0.072, 0.42, 6, 8]} />
            {uniformMat}
          </mesh>

          {hasShield && !isIndia && (
            <group position={[-0.08, -0.14, 0.29]} rotation={[0.42, 0.2, 0]}>
              <mesh castShadow>
                <boxGeometry args={[0.56, 0.94, 0.04]} />
                <meshStandardMaterial
                  color="#2c3945"
                  roughness={0.18}
                  metalness={0.5}
                  transparent
                  opacity={0.68}
                />
              </mesh>
              <mesh position={[0, 0.45, 0.01]}>
                <boxGeometry args={[0.58, 0.05, 0.055]} />
                <meshStandardMaterial color="#181c20" roughness={0.5} metalness={0.6} />
              </mesh>
              <mesh position={[0, -0.45, 0.01]}>
                <boxGeometry args={[0.58, 0.05, 0.055]} />
                <meshStandardMaterial color="#181c20" roughness={0.5} metalness={0.6} />
              </mesh>
              <mesh position={[0, 0.12, 0.01]}>
                <boxGeometry args={[0.54, 0.08, 0.055]} />
                <meshStandardMaterial color="#20262c" roughness={0.45} metalness={0.5} />
              </mesh>
            </group>
          )}
        </group>

        {pose === 'salute' ? (
          <group ref={saluteArmRef} position={[0.24, 0.24, 0.05]}>
            <mesh position={[0.06, 0.06, 0.04]} rotation={[0, 0, -0.9]} castShadow>
              <capsuleGeometry args={[0.068, 0.22, 6, 8]} />
              {uniformMat}
            </mesh>
            <mesh position={[-0.02, 0.24, 0.1]} rotation={[0.2, 0, 0.75]} castShadow>
              <capsuleGeometry args={[0.062, 0.22, 6, 8]} />
              {uniformMat}
            </mesh>
          </group>
        ) : (
          <group
            ref={combatArmRef}
            position={[0.27 * torsoWidth, 0.2, 0]}
            rotation={[pose === 'combat' ? -1.2 : pose === 'guard' ? -0.75 : -0.1, 0, -0.15]}
          >
            <mesh position={[0, -0.18, 0.08]} castShadow>
              <capsuleGeometry args={[0.072, 0.42, 6, 8]} />
              {uniformMat}
            </mesh>

            {pose === 'combat' && (
              <mesh position={[0.02, -0.35, 0.28]} rotation={[1.25, 0, 0]} castShadow>
                <cylinderGeometry
                  args={[isIndia ? 0.028 : 0.022, isIndia ? 0.032 : 0.024, isIndia ? 1.05 : 1.32, 8]}
                />
                <meshStandardMaterial
                  color={isIndia ? '#6e563b' : '#2a3038'}
                  roughness={isIndia ? 0.85 : 0.35}
                  metalness={isIndia ? 0.05 : 0.82}
                />
              </mesh>
            )}
          </group>
        )}

        {pose === 'guard' && (
          <group position={[0.04, 0.05, 0.28]} rotation={[0.15, -0.35, -0.85]}>
            <mesh castShadow>
              <boxGeometry args={[0.045, 0.95, 0.06]} />
              <meshStandardMaterial color="#181b1e" roughness={0.5} metalness={0.55} />
            </mesh>
            <mesh position={[0, -0.05, 0.07]} rotation={[0.25, 0, 0]} castShadow>
              <boxGeometry args={[0.035, 0.18, 0.07]} />
              <meshStandardMaterial color="#181b1e" roughness={0.5} metalness={0.55} />
            </mesh>
          </group>
        )}
      </group>
    </group>
  );
}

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

function ContestedTentPP14({ scrollProgress }) {
  const tentMeshRef = useRef();
  const poleRef = useRef();
  const lightRef = useRef();

  const z = 11.5;
  const x = riverX(z) + 4.8;
  const y = getTerrainY(x, z);

  useFrame(() => {
    const t = scrollProgress?.current ?? 0;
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
      lightRef.current.intensity = 6.5 * vis;
    }
  });

  return (
    <group position={[x, y, z]} rotation={[0, -0.4, 0]}>
      <mesh ref={tentMeshRef} position={[0, 1.0, 0]} castShadow>
        <coneGeometry args={[2.1, 2.0, 4]} />
        <meshStandardMaterial color="#46525e" roughness={0.88} />
      </mesh>
      <mesh ref={poleRef} position={[-1.2, 0.9, 0.5]} castShadow>
        <cylinderGeometry args={[0.04, 0.04, 2.3, 8]} />
        <meshStandardMaterial color="#4b473f" roughness={0.85} />
      </mesh>
      <mesh position={[-0.8, 0.18, 1.1]}>
        <sphereGeometry args={[0.13, 8, 8]} />
        <meshBasicMaterial color={[2.5, 0.65, 0.2]} toneMapped={false} />
      </mesh>
      <pointLight ref={lightRef} position={[-1.2, 2.2, 2.4]} color="#ffd5a6" intensity={0} distance={16} />
    </group>
  );
}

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
        (8.0 + Math.sin(elapsed * 12) * 2.0) * activeIntensity;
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
        color="#ff5a36"
        intensity={0}
        distance={26}
      />
    </group>
  );
}

function CounterattackLight({ scrollProgress }) {
  const lightRef = useRef();

  useFrame(({ clock }) => {
    const t = scrollProgress?.current ?? 0;
    const vis =
      THREE.MathUtils.smoothstep(t, 0.5, 0.56) *
      (1 - THREE.MathUtils.smoothstep(t, 0.69, 0.75));
    if (lightRef.current) {
      lightRef.current.intensity =
        (8.5 + Math.sin(clock.getElapsedTime() * 8) * 1.2) * vis;
    }
  });

  return (
    <pointLight
      ref={lightRef}
      position={[riverX(-20), 7.5, -19.5]}
      color="#d6e6f5"
      intensity={0}
      distance={26}
    />
  );
}

// CH 6: Smooth Feathered Glacial Mist Vapor + Riverbank Boulders (No Blocky Spheres)
function GlacialRiverMist({ scrollProgress }) {
  const pointsRef = useRef();
  const matRef = useRef();
  const lightRef = useRef();
  const count = 85;

  // Soft radial-gradient mist texture so every wisp fades out smoothly with zero hard edges
  const mistTexture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    grad.addColorStop(0, 'rgba(186, 218, 238, 0.55)');
    grad.addColorStop(0.45, 'rgba(155, 195, 217, 0.22)');
    grad.addColorStop(1, 'rgba(155, 195, 217, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);

  useEffect(() => () => mistTexture.dispose(), [mistTexture]);

  const { positions, seeds } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const s = [];
    for (let i = 0; i < count; i++) {
      const z = -22.5 - hash2D(i * 3.1, 1.7) * 14.5;
      const xOffset = (hash2D(i * 7.3, 4.2) - 0.5) * 8.5;
      const y = 0.45 + hash2D(i * 2.1, 9.5) * 1.45;
      pos[i * 3] = riverX(z) + xOffset;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = z;
      s.push({
        baseX: riverX(z) + xOffset,
        baseY: y,
        baseZ: z,
        speed: 0.35 + hash2D(i, 5.5) * 0.45,
        phase: i * 1.37,
      });
    }
    return { positions: pos, seeds: s };
  }, []);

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

    if (pointsRef.current) {
      const arr = pointsRef.current.geometry.attributes.position.array;
      for (let i = 0; i < count; i++) {
        const sd = seeds[i];
        arr[i * 3] = sd.baseX + Math.sin(elapsed * sd.speed + sd.phase) * 0.9;
        arr[i * 3 + 1] = sd.baseY + Math.cos(elapsed * 0.45 + sd.phase) * 0.18;
      }
      pointsRef.current.geometry.attributes.position.needsUpdate = true;
    }

    if (matRef.current) {
      matRef.current.opacity = 0.28 * vis;
    }

    if (lightRef.current) {
      lightRef.current.intensity = 6.5 * vis;
    }
  });

  return (
    <group name="glacial-river-mist">
      <points ref={pointsRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={count}
            array={positions}
            itemSize={3}
          />
        </bufferGeometry>
        <pointsMaterial
          ref={matRef}
          map={mistTexture}
          size={3.8}
          sizeAttenuation
          transparent
          opacity={0}
          depthWrite={false}
          blending={THREE.NormalBlending}
        />
      </points>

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

function DawnWatchPost() {
  const z = -37.5;
  const x = riverX(z) - 5.2;
  const y = getTerrainY(x, z);

  return (
    <group position={[x, y, z]} rotation={[0, 0.35, 0]}>
      <mesh position={[0, 0.45, 0]} castShadow>
        <boxGeometry args={[2.8, 0.9, 0.55]} />
        <meshStandardMaterial color="#4b4741" roughness={0.95} />
      </mesh>
      <mesh position={[-1.3, 0.45, -0.7]} rotation={[0, Math.PI / 2, 0]} castShadow>
        <boxGeometry args={[1.4, 0.9, 0.5]} />
        <meshStandardMaterial color="#3f3b36" roughness={0.95} />
      </mesh>
    </group>
  );
}

export default function GalwanScenarios({ scrollProgress }) {
  const textures = useFactionTextures();

  return (
    <group name="galwan-sequential-scenarios">
      {/* CHAPTER 1 (0.00 -> 0.21): THE BUILDUP — DS-DBO Road & Indian Lookout */}
      <ScenarioStage scrollProgress={scrollProgress} start={0.0} end={0.21}>
        <StrategicRoadMarkers />
        <TacticalSoldier
          faction="india"
          variant="patka"
          textures={textures}
          x={riverX(46) - 5.0}
          z={46}
          rotationY={0.4}
          pose="stance"
        />
      </ScenarioStage>

      {/* CHAPTER 2 (0.07 -> 0.33): VERIFICATION PATROL — Col. Santosh Babu & 16 Bihar walking forward */}
      <ScenarioStage scrollProgress={scrollProgress} start={0.07} end={0.33}>
        <pointLight position={[riverX(28) - 2, 5.5, 29]} color="#ffe1be" intensity={4.5} distance={18} />
        <TacticalSoldier
          faction="india"
          variant="officer"
          textures={textures}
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
          variant="patka"
          textures={textures}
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
          variant="patka"
          textures={textures}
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
          variant="patka"
          textures={textures}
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
        <TacticalSoldier faction="india" variant="officer" textures={textures} x={riverX(13.5) + 1.8} z={13.5} rotationY={2.5} pose="stance" scale={1.07} />
        <TacticalSoldier faction="india" variant="patka" textures={textures} x={riverX(13.8) + 3.1} z={13.8} rotationY={2.7} pose="stance" />
        <TacticalSoldier faction="india" variant="patka" textures={textures} x={riverX(14.5) + 2.3} z={14.5} rotationY={2.6} pose="stance" />
        <TacticalSoldier faction="china" variant="riot" hasShield textures={textures} x={riverX(10.2) + 3.2} z={10.2} rotationY={-0.4} pose="stance" />
        <TacticalSoldier faction="china" variant="riot" hasShield textures={textures} x={riverX(9.6) + 4.4} z={9.6} rotationY={-0.5} pose="stance" />
        <TacticalSoldier faction="china" variant="trooper" textures={textures} x={riverX(9.0) + 2.6} z={9.0} rotationY={-0.3} pose="stance" />
      </ScenarioStage>

      {/* CHAPTER 4 (0.35 -> 0.61): AMBUSH FROM HIGH RIDGES */}
      <ScenarioStage scrollProgress={scrollProgress} start={0.35} end={0.61}>
        <AmbushRockfall scrollProgress={scrollProgress} />
        <pointLight position={[riverX(-11) - 2, 4.5, -10.5]} color="#b8d0e8" intensity={4.0} distance={16} />
        <TacticalSoldier faction="china" variant="riot" hasShield textures={textures} x={riverX(-8) - 11.5} z={-8} rotationY={1.3} pose="combat" scale={1.15} />
        <TacticalSoldier faction="china" variant="riot" textures={textures} x={riverX(-10.5) - 12.2} z={-10.5} rotationY={1.4} pose="combat" scale={1.15} />
        <TacticalSoldier faction="china" variant="riot" hasShield textures={textures} x={riverX(-13) - 11.0} z={-13} rotationY={1.2} pose="combat" scale={1.15} />
        <TacticalSoldier faction="china" variant="riot" hasShield textures={textures} x={riverX(-9.5) + 11.8} z={-9.5} rotationY={-1.4} pose="combat" scale={1.15} />
        <TacticalSoldier faction="china" variant="riot" textures={textures} x={riverX(-12.5) + 12.0} z={-12.5} rotationY={-1.3} pose="combat" scale={1.15} />
        <TacticalSoldier faction="india" variant="officer" textures={textures} x={riverX(-10) - 3.6} z={-10} rotationY={2.8} pose="combat" scale={1.08} />
        <TacticalSoldier faction="india" variant="patka" textures={textures} x={riverX(-11.5) - 4.6} z={-11.5} rotationY={3.0} pose="combat" />
        <TacticalSoldier faction="india" variant="patka" textures={textures} x={riverX(-12.8) - 3.2} z={-12.8} rotationY={2.5} pose="combat" />
      </ScenarioStage>

      {/* CHAPTER 5 (0.49 -> 0.75): THE COUNTERATTACK — 16 Bihar & 3 Punjab Reinforcements */}
      <ScenarioStage scrollProgress={scrollProgress} start={0.49} end={0.75}>
        <CounterattackLight scrollProgress={scrollProgress} />
        <TacticalSoldier faction="india" variant="sikh" textures={textures} x={riverX(-18.5) - 7.8} z={-18.5} rotationY={2.4} pose="combat" scale={1.12} />
        <TacticalSoldier faction="india" variant="patka" textures={textures} x={riverX(-19.8) - 8.6} z={-19.8} rotationY={2.2} pose="combat" scale={1.12} />
        <TacticalSoldier faction="india" variant="sikh" textures={textures} x={riverX(-21.2) - 7.4} z={-21.2} rotationY={2.5} pose="combat" scale={1.12} />
        <TacticalSoldier faction="india" variant="sikh" textures={textures} x={riverX(-19.4) + 7.8} z={-19.4} rotationY={-2.4} pose="combat" scale={1.12} />
        <TacticalSoldier faction="china" variant="riot" hasShield textures={textures} x={riverX(-21.0) - 10.6} z={-21.0} rotationY={-0.6} pose="combat" scale={1.1} />
        <TacticalSoldier faction="china" variant="riot" hasShield textures={textures} x={riverX(-21.8) + 10.2} z={-21.8} rotationY={0.7} pose="combat" scale={1.1} />
      </ScenarioStage>

      {/* CHAPTER 6 (0.62 -> 0.88): ICE & ALTITUDE — FREEZING GALWAN RIVER */}
      <ScenarioStage scrollProgress={scrollProgress} start={0.62} end={0.88}>
        <GlacialRiverMist scrollProgress={scrollProgress} />
      </ScenarioStage>

      {/* CHAPTER 7 (0.76 -> 0.96): DAWN & STRATEGIC SHIFT — Armed Indian Sentinels */}
      <ScenarioStage scrollProgress={scrollProgress} start={0.76} end={0.96}>
        <DawnWatchPost />
        <TacticalSoldier faction="india" variant="patka" textures={textures} x={riverX(-37.5) - 5.6} z={-38.1} rotationY={0.25} pose="guard" scale={1.06} />
        <TacticalSoldier faction="india" variant="sikh" textures={textures} x={riverX(-37.5) - 4.4} z={-38.3} rotationY={-0.2} pose="guard" scale={1.06} />
      </ScenarioStage>

      {/* CHAPTER 8 (0.84 -> 1.00): ETERNAL GUARD — Honour Guard Raising Salute */}
      <ScenarioStage scrollProgress={scrollProgress} start={0.84} end={1.01}>
        <TacticalSoldier
          faction="india"
          variant="patka"
          textures={textures}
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
          variant="sikh"
          textures={textures}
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