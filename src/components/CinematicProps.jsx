import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

/* 1. Animated Glacial Galwan River following the canyon floor */
export function GalwanRiver({ scrollProgress }) {
  const matRef = useRef();

  const geometry = useMemo(() => {
    const geo = new THREE.PlaneGeometry(16, 230, 20, 180);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const z = pos.getZ(i);
      const riverCenter = Math.sin(z * 0.035) * 8;
      pos.setX(i, pos.getX(i) + riverCenter);
    }
    geo.computeVertexNormals();
    return geo;
  }, []);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uDarkness: { value: 0 },
    }),
    []
  );

  useFrame((_, delta) => {
    if (!matRef.current) return;
    matRef.current.uniforms.uTime.value += delta;
    const t = scrollProgress.current;
    // River darkens as night falls in Act II
    matRef.current.uniforms.uDarkness.value = THREE.MathUtils.smoothstep(t, 0.25, 0.65);
  });

  return (
    <mesh geometry={geometry} position={[0, 0.35, 0]}>
      <shaderMaterial
        ref={matRef}
        transparent
        uniforms={uniforms}
        vertexShader={`
          varying vec2 vUv;
          varying float vDepth;
          void main() {
            vUv = uv;
            vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
            vDepth = -mvPosition.z;
            gl_Position = projectionMatrix * mvPosition;
          }
        `}
        fragmentShader={`
          uniform float uTime;
          uniform float uDarkness;
          varying vec2 vUv;
          varying float vDepth;

          void main() {
            // Flowing glacial ripples
            float wave1 = sin(vUv.y * 140.0 - uTime * 2.2 + sin(vUv.x * 12.0)) * 0.5 + 0.5;
            float wave2 = cos(vUv.y * 90.0 - uTime * 1.4 - vUv.x * 8.0) * 0.5 + 0.5;
            float shimmer = pow(wave1 * wave2, 2.5);

            vec3 duskWater = vec3(0.14, 0.36, 0.45);
            vec3 nightWater = vec3(0.04, 0.11, 0.18);
            vec3 base = mix(duskWater, nightWater, uDarkness);

            vec3 foam = vec3(0.75, 0.88, 0.95);
            vec3 color = mix(base, foam, shimmer * 0.45);

            // Fade softly at riverbanks
            float edge = smoothstep(0.0, 0.22, vUv.x) * smoothstep(1.0, 0.78, vUv.x);
            float distFade = 1.0 - smoothstep(25.0, 110.0, vDepth);
            gl_FragColor = vec4(color, edge * distFade * 0.85);
          }
        `}
      />
    </mesh>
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
      {/* Olive-drab canvas ridge tents with warm interior glow */}
      {tents.map(([x, y, z, rot], i) => (
        <group key={i} position={[x, y, z]} rotation={[0, rot, 0]}>
          <mesh position={[0, 0.65, 0]} rotation={[0, Math.PI / 4, 0]}>
            <coneGeometry args={[1.35, 1.3, 4]} />
            <meshStandardMaterial color="#3b4732" roughness={0.9} />
          </mesh>
          {/* Glowing tent doorway slit */}
          <mesh position={[0, 0.4, 0.72]}>
            <planeGeometry args={[0.38, 0.65]} />
            <meshBasicMaterial color="#ffb85c" />
          </mesh>
        </group>
      ))}

      {/* Warm camp lantern glow */}
      <pointLight position={[0.5, 1.6, -1.8]} color="#ff9d3b" intensity={10} distance={18} />

      {/* Radio comms mast with blinking red beacon */}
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

    // Slowly sweeping tactical searchlight beams across the canyon walls
    if (beam1Ref.current) {
      beam1Ref.current.rotation.z = Math.sin(t * 0.45) * 0.45 - 0.35;
      beam1Ref.current.rotation.x = Math.cos(t * 0.3) * 0.2;
    }
    if (beam2Ref.current) {
      beam2Ref.current.rotation.z = Math.cos(t * 0.38) * 0.4 + 0.35;
    }

    // Slow drifting signal flare bobbing in the cold wind
    if (flareRef.current) {
      flareRef.current.position.y = 11.5 + Math.sin(t * 0.8) * 1.4;
      flareRef.current.position.x = -3 + Math.cos(t * 0.5) * 1.2;
    }

    // Rising amber embers drifting upward in slow motion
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
      {/* Sweeping Searchlight 1 (Left Ridge) */}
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

      {/* Sweeping Searchlight 2 (Right Ridge) */}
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

      {/* Drifting Signal Flare casting warm amber-red light onto the cliffs */}
      <group ref={flareRef} position={[-3, 11.5, -16]}>
        <mesh>
          <sphereGeometry args={[0.28, 12, 12]} />
          <meshBasicMaterial color="#ff6b35" />
        </mesh>
        <pointLight color="#ff5e2b" intensity={32} distance={42} />
      </group>

      {/* Slow-motion rising embers */}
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