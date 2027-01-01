import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const DAM_Z = -18.0;

function ridgedRiverY(x, z) {
  const riverCenter = Math.sin(z * 0.035) * 8;
  const distFromRiver = Math.abs(x - riverCenter);
  const valleyFloor = Math.max(0, distFromRiver - 7);
  const baseWalls = Math.pow(valleyFloor, 1.22) * 0.35;
  const distToMemorial = Math.hypot(x, z + 48);
  const plateauBlend = THREE.MathUtils.smoothstep(distToMemorial, 12, 28);
  const groundY = Math.max(0, THREE.MathUtils.lerp(2.2, baseWalls, plateauBlend));

  const channelMask = 1.0 - THREE.MathUtils.smoothstep(distFromRiver, 5.5, 11.5);
  const apronLift = THREE.MathUtils.smoothstep(z, -43, -51) * 0.65;
  return groundY + 0.42 - channelMask * 0.32 + apronLift;
}

/* Rock & ice barrier across the river channel at DAM_Z (no water past it) */
function RiverBlockade() {
  const damCenterX = Math.sin(DAM_Z * 0.035) * 8;

  const blocks = useMemo(() => {
    const items = [];
    const count = 18;
    for (let i = 0; i < count; i++) {
      const u = i / (count - 1) - 0.5;
      const x = damCenterX + u * 15.5 + Math.sin(i * 5.1) * 0.45;
      const z = DAM_Z + Math.cos(i * 3.7) * 0.9;
      const baseY = ridgedRiverY(x, z);
      const isIce = i % 4 === 2;
      const sx = 1.2 + ((i * 7) % 5) * 0.25;
      const sy = isIce ? 0.72 + (i % 3) * 0.22 : 0.95 + ((i * 3) % 4) * 0.3;
      const sz = 1.1 + ((i * 11) % 4) * 0.28;

      items.push({
        x,
        y: baseY + sy * 0.25,
        z,
        sx,
        sy,
        sz,
        rotY: i * 0.75,
        rotZ: Math.sin(i * 2.1) * 0.16,
        isIce,
      });
    }
    return items;
  }, [damCenterX]);

  return (
    <group name="galwan-river-blockade">
      {blocks.map((b, i) => (
        <mesh
          key={i}
          position={[b.x, b.y, b.z]}
          rotation={[0.12, b.rotY, b.rotZ]}
          scale={[b.sx, b.sy, b.sz]}
          castShadow
          receiveShadow
        >
          <dodecahedronGeometry args={[1, 0]} />
          <meshStandardMaterial
            color={b.isIce ? '#88adc4' : '#25292e'}
            roughness={b.isIce ? 0.3 : 0.92}
            metalness={b.isIce ? 0.24 : 0.12}
          />
        </mesh>
      ))}
    </group>
  );
}

/* 1. Glacial Galwan River: flows in the valley before DAM_Z, completely absent past DAM_Z */
export function GalwanRiver({ scrollProgress }) {
  const matRef = useRef();

  const geometry = useMemo(() => {
    const geo = new THREE.PlaneGeometry(24, 240, 28, 200);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const z = pos.getZ(i) - 6;
      const riverCenter = Math.sin(z * 0.035) * 8;
      const x = pos.getX(i) + riverCenter;
      pos.setX(i, x);
      pos.setZ(i, z);
      pos.setY(i, ridgedRiverY(x, z));
    }
    geo.computeVertexNormals();
    return geo;
  }, []);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uDarkness: { value: 0 },
      uDamZ: { value: DAM_Z },
    }),
    []
  );

  useFrame((_, delta) => {
    if (!matRef.current) return;
    matRef.current.uniforms.uTime.value += delta;
    const t = scrollProgress.current;
    matRef.current.uniforms.uDarkness.value = THREE.MathUtils.smoothstep(t, 0.25, 0.65);
  });

  return (
    <group name="galwan-river-system">
      <mesh geometry={geometry}>
        <shaderMaterial
          ref={matRef}
          transparent
          depthWrite={false}
          uniforms={uniforms}
          vertexShader={`
            varying vec2 vUv;
            varying float vDepth;
            varying vec3 vWorldPos;
            void main() {
              vUv = uv;
              vec4 worldPos = modelMatrix * vec4(position, 1.0);
              vWorldPos = worldPos.xyz;
              vec4 mvPosition = viewMatrix * worldPos;
              vDepth = -mvPosition.z;
              gl_Position = projectionMatrix * mvPosition;
            }
          `}
          fragmentShader={`
            uniform float uTime;
            uniform float uDarkness;
            uniform float uDamZ;
            varying vec2 vUv;
            varying float vDepth;
            varying vec3 vWorldPos;

            void main() {
              // Cut water completely past the rocks so the memorial basin stays dry
              if (vWorldPos.z <= uDamZ) discard;

              float upstreamMask = smoothstep(uDamZ, uDamZ + 2.2, vWorldPos.z);
              float wave1 = sin(vUv.y * 140.0 - uTime * 2.4 + sin(vUv.x * 12.0)) * 0.5 + 0.5;
              float wave2 = cos(vUv.y * 90.0 - uTime * 1.56 - vUv.x * 8.0) * 0.5 + 0.5;
              float shimmer = pow(wave1 * wave2, 2.5);

              float damFoam = exp(-pow((vWorldPos.z - (uDamZ + 1.2)) * 1.1, 2.0));

              vec3 duskWater = vec3(0.14, 0.36, 0.45);
              vec3 nightWater = vec3(0.05, 0.14, 0.22);
              vec3 base = mix(duskWater, nightWater, uDarkness);

              vec3 foam = vec3(0.82, 0.92, 0.98);
              vec3 color = mix(base, foam, clamp(shimmer * 0.5 + damFoam * 0.65, 0.0, 1.0));

              float edge = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.84, vUv.x);
              float endFade = smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.86, vUv.y);
              float distFade = 1.0 - smoothstep(75.0, 165.0, vDepth);

              gl_FragColor = vec4(color, edge * endFade * distFade * upstreamMask * 0.88);
            }
          `}
        />
      </mesh>
      <RiverBlockade />
    </group>
  );
}

/* 2. Forward Army Outpost (Tents, Warm Lanterns, Blinking Radio Mast) */
export function ForwardCamp() {
  const beaconRef = useRef();
  const zPos = 26;
  const xBase = Math.sin(zPos * 0.035) * 8 + 7.2;

  useFrame((state) => {
    if (!beaconRef.current) return;
    const blink = Math.sin(state.clock.elapsedTime * 3.5) > 0.3 ? 1.8 : 0.1;
    beaconRef.current.material.emissiveIntensity = blink;
  });

  const tents = [
    [0, 0, 0, 0.2],
    [2.6, 0.2, -3.2, -0.35],
    [-1.4, -0.1, -5.0, 0.1],
  ];

  return (
    <group position={[xBase, 1.0, zPos]}>
      {tents.map(([x, y, z, rot], i) => (
        <group key={i} position={[x, y, z]} rotation={[0, rot, 0]}>
          <mesh position={[0, 0.65, 0]} rotation={[0, Math.PI / 4, 0]}>
            <coneGeometry args={[1.35, 1.3, 4]} />
            <meshStandardMaterial color="#3b4732" roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.4, 0.72]}>
            <planeGeometry args={[0.38, 0.65]} />
            <meshBasicMaterial color="#ffb85c" />
          </mesh>
        </group>
      ))}

      <pointLight position={[0.5, 1.6, -1.8]} color="#ff9d3b" intensity={10} distance={18} />

      <mesh position={[3.2, 3.2, -1.2]}>
        <cylinderGeometry args={[0.04, 0.07, 6.4, 6]} />
        <meshStandardMaterial color="#556068" metalness={0.6} roughness={0.4} />
      </mesh>
      <mesh ref={beaconRef} position={[3.2, 6.5, -1.2]}>
        <sphereGeometry args={[0.12, 8, 8]} />
        <meshStandardMaterial color="#ff2a2a" emissive="#ff2a2a" emissiveIntensity={1.5} />
      </mesh>
    </group>
  );
}

/* 3. Act II Nightfall: Sweeping Searchlights, Signal Flare & Rising Embers */
export function IncidentAtmosphere() {
  const beam1Ref = useRef();
  const beam2Ref = useRef();
  const flareRef = useRef();
  const embersRef = useRef();

  const emberCount = 160;
  const emberPositions = useMemo(() => {
    const arr = new Float32Array(emberCount * 3);
    for (let i = 0; i < emberCount; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 28;
      arr[i * 3 + 1] = Math.random() * 14;
      arr[i * 3 + 2] = -6 - Math.random() * 24;
    }
    return arr;
  }, []);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;

    if (beam1Ref.current) {
      beam1Ref.current.rotation.z = Math.sin(t * 0.45) * 0.45 - 0.35;
      beam1Ref.current.rotation.x = Math.cos(t * 0.3) * 0.2;
    }
    if (beam2Ref.current) {
      beam2Ref.current.rotation.z = Math.cos(t * 0.38) * 0.4 + 0.35;
    }

    if (flareRef.current) {
      flareRef.current.position.y = 11.5 + Math.sin(t * 0.8) * 1.4;
      flareRef.current.position.x = -3 + Math.cos(t * 0.5) * 1.2;
    }

    if (embersRef.current) {
      const pos = embersRef.current.geometry.attributes.position.array;
      for (let i = 0; i < emberCount; i++) {
        pos[i * 3] += Math.sin(t + i) * delta * 0.35;
        pos[i * 3 + 1] += delta * 0.85;
        if (pos[i * 3 + 1] > 16) pos[i * 3 + 1] = 0.5;
      }
      embersRef.current.geometry.attributes.position.needsUpdate = true;
    }
  });

  return (
    <group>
      <group ref={beam1Ref} position={[-11, 5.5, -10]}>
        <mesh position={[0, -9, 0]}>
          <coneGeometry args={[5.5, 22, 16, 1, true]} />
          <meshBasicMaterial
            color="#a8d5f0"
            transparent
            opacity={0.075}
            side={THREE.DoubleSide}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      </group>

      <group ref={beam2Ref} position={[12, 7.0, -20]}>
        <mesh position={[0, -10, 0]}>
          <coneGeometry args={[6.0, 24, 16, 1, true]} />
          <meshBasicMaterial
            color="#a8d5f0"
            transparent
            opacity={0.065}
            side={THREE.DoubleSide}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      </group>

      <group ref={flareRef} position={[-3, 11.5, -16]}>
        <mesh>
          <sphereGeometry args={[0.28, 12, 12]} />
          <meshBasicMaterial color="#ff6b35" />
        </mesh>
        <pointLight color="#ff5e2b" intensity={32} distance={42} />
      </group>

      <points ref={embersRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={emberCount}
            array={emberPositions}
            itemSize={3}
          />
        </bufferGeometry>
        <pointsMaterial
          color="#ff9b42"
          size={0.18}
          transparent
          opacity={0.85}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </group>
  );
}