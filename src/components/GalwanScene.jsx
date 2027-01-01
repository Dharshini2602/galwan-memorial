import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Stars } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette, Noise } from '@react-three/postprocessing';
import * as THREE from 'three';
import MemorialMonoliths from './MemorialMonoliths';
import { GalwanRiver, ForwardCamp, IncidentAtmosphere } from './CinematicProps';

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

function GalwanTerrain({ scrollProgress }) {
  const matRef = useRef();

  const geometry = useMemo(() => {
    const geo = new THREE.PlaneGeometry(260, 260, 240, 240);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);

      const riverCenter = Math.sin(z * 0.035) * 8;
      const distFromRiver = Math.abs(x - riverCenter);

      const valleyFloor = Math.max(0, distFromRiver - 7);
      const baseWalls = Math.pow(valleyFloor, 1.22) * 0.35;
      const peaks = ridgedFBM(x + 15.2, z - 9.4) * 34.0 * Math.min(1, valleyFloor / 14);

      const distToMemorial = Math.hypot(x, z + 48);
      const plateauBlend = THREE.MathUtils.smoothstep(distToMemorial, 12, 28);

      const elevation = THREE.MathUtils.lerp(2.2, baseWalls + peaks, plateauBlend);
      pos.setY(i, Math.max(0, elevation));
    }

    geo.computeVertexNormals();
    return geo;
  }, []);

  const duskFog = useMemo(() => new THREE.Color('#3b515e'), []);
  const nightFog = useMemo(() => new THREE.Color('#09101a'), []);
  const dawnFog = useMemo(() => new THREE.Color('#162436'), []);
  const currentFog = useMemo(() => new THREE.Color('#3b515e'), []);

  const uniforms = useMemo(
    () => ({
      uFogColor: { value: new THREE.Color('#3b515e') },
      uGrassDark: { value: new THREE.Color('#253b27') },
      uGrassLight: { value: new THREE.Color('#4f7344') },
      uRockColor: { value: new THREE.Color('#4e5457') },
      uSnowColor: { value: new THREE.Color('#e4edf2') },
      uLightLevel: { value: 1.0 },
    }),
    []
  );

  useFrame(() => {
    if (!matRef.current) return;
    const t = scrollProgress.current;

    // Smoothly transition Dusk (0.0) -> Nightfall at PP-14 (0.55) -> Quiet Dawn (1.0)
    if (t < 0.55) {
      const k = THREE.MathUtils.smoothstep(t, 0.15, 0.55);
      currentFog.copy(duskFog).lerp(nightFog, k);
      matRef.current.uniforms.uLightLevel.value = THREE.MathUtils.lerp(1.0, 0.34, k);
    } else {
      const k = THREE.MathUtils.smoothstep(t, 0.65, 0.95);
      currentFog.copy(nightFog).lerp(dawnFog, k);
      matRef.current.uniforms.uLightLevel.value = THREE.MathUtils.lerp(0.34, 0.55, k);
    }

    matRef.current.uniforms.uFogColor.value.copy(currentFog);
  });

  return (
    <mesh geometry={geometry}>
      <shaderMaterial
        ref={matRef}
        uniforms={uniforms}
        vertexShader={`
          varying float vElevation;
          varying float vDepth;
          varying vec3 vWorldNormal;
          varying vec3 vWorldPos;

          void main() {
            vElevation = position.y;
            vWorldNormal = normalize(mat3(modelMatrix) * normal);
            vec4 worldPosition = modelMatrix * vec4(position, 1.0);
            vWorldPos = worldPosition.xyz;
            vec4 mvPosition = viewMatrix * worldPosition;
            vDepth = -mvPosition.z;
            gl_Position = projectionMatrix * mvPosition;
          }
        `}
        fragmentShader={`
          uniform vec3 uFogColor;
          uniform vec3 uGrassDark;
          uniform vec3 uGrassLight;
          uniform vec3 uRockColor;
          uniform vec3 uSnowColor;
          uniform float uLightLevel;

          varying float vElevation;
          varying float vDepth;
          varying vec3 vWorldNormal;
          varying vec3 vWorldPos;

          float hash(vec2 p) {
            return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
          }

          void main() {
            vec3 normal = normalize(vWorldNormal);
            float grain = hash(floor(vWorldPos.xz * 2.0)) * 0.16;

            // Olive-green slopes transitioning to rocky cliffs and snowy peaks
            vec3 grass = mix(uGrassDark, uGrassLight, clamp(normal.y * 0.9 + grain, 0.0, 1.0));
            float cliffMask = 1.0 - smoothstep(0.55, 0.82, normal.y);
            vec3 surface = mix(grass, uRockColor, cliffMask * 0.8);

            float snowLine = smoothstep(14.0, 26.0, vElevation + grain * 14.0);
            float snowSlope = smoothstep(0.45, 0.8, normal.y);
            surface = mix(surface, uSnowColor, clamp(snowLine * snowSlope * 1.2, 0.0, 1.0));

            // Dynamic sun/moon illumination synced to story chapter
            vec3 lightDir = normalize(vec3(0.6, 0.75, 0.35));
            float diff = max(dot(normal, lightDir), 0.0);
            vec3 lit = surface * (0.45 + diff * 0.95) * uLightLevel;

            // Warm flare bounce light near the PP-14 gorge (z around -16)
            float flareDist = length(vWorldPos - vec3(-3.0, 11.0, -16.0));
            float flareGlow = 1.0 / (1.0 + flareDist * flareDist * 0.008);
            lit += vec3(1.0, 0.42, 0.18) * flareGlow * 0.65;

            float fogFactor = 1.0 - exp(-pow(vDepth * 0.009, 2.0));
            vec3 finalColor = mix(lit, uFogColor, clamp(fogFactor, 0.0, 1.0));

            gl_FragColor = vec4(finalColor, 1.0);
          }
        `}
      />
    </mesh>
  );
}

function MistParticles({ count = 1400 }) {
  const pointsRef = useRef();

  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 110;
      arr[i * 3 + 1] = Math.random() * 28 + 1;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 140;
    }
    return arr;
  }, [count]);

  useFrame((_, delta) => {
    const pos = pointsRef.current.geometry.attributes.position.array;
    for (let i = 0; i < count; i++) {
      pos[i * 3] += delta * 2.2;
      pos[i * 3 + 1] -= delta * 0.45;
      if (pos[i * 3] > 55) pos[i * 3] = -55;
      if (pos[i * 3 + 1] < 0) pos[i * 3 + 1] = 28;
    }
    pointsRef.current.geometry.attributes.position.needsUpdate = true;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} array={positions} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial color="#e8f2f7" size={0.14} transparent opacity={0.5} depthWrite={false} />
    </points>
  );
}

function SkyAtmosphere({ scrollProgress }) {
  const { scene } = useThree();
  const dusk = useMemo(() => new THREE.Color('#3b515e'), []);
  const night = useMemo(() => new THREE.Color('#09101a'), []);
  const dawn = useMemo(() => new THREE.Color('#162436'), []);
  const col = useMemo(() => new THREE.Color('#3b515e'), []);

  useFrame(() => {
    const t = scrollProgress.current;
    if (t < 0.55) {
      col.copy(dusk).lerp(night, THREE.MathUtils.smoothstep(t, 0.15, 0.55));
    } else {
      col.copy(night).lerp(dawn, THREE.MathUtils.smoothstep(t, 0.65, 0.95));
    }
    scene.background = col;
    if (scene.fog) scene.fog.color.copy(col);
  });

  return <fogExp2 attach="fog" args={['#3b515e', 0.0085]} />;
}

function CameraRig({ scrollProgress }) {
  const { camera } = useThree();
  const targetPos = useMemo(() => new THREE.Vector3(), []);
  const lookAtPos = useMemo(() => new THREE.Vector3(), []);

  // Sweeping cinema camera: River entrance -> Camp flyby -> PP-14 gorge -> 20 Monoliths
  const curve = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-2, 13, 72),
        new THREE.Vector3(3, 8.5, 36),
        new THREE.Vector3(-2, 7.5, 10),
        new THREE.Vector3(2, 9.5, -14),
        new THREE.Vector3(0, 12.5, -34),
      ]),
    []
  );

  useFrame(() => {
    const t = THREE.MathUtils.clamp(scrollProgress.current, 0, 0.96);
    curve.getPointAt(t, targetPos);
    curve.getPointAt(Math.min(t + 0.06, 1), lookAtPos);

    camera.position.lerp(targetPos, 0.05);
    camera.lookAt(lookAtPos.x, lookAtPos.y - 1.5, lookAtPos.z);
  });

  return null;
}

export default function GalwanScene({ scrollProgress, selectedSoldier, onSelectSoldier }) {
  return (
    <>
      <SkyAtmosphere scrollProgress={scrollProgress} />
      <ambientLight intensity={0.45} />
      <directionalLight position={[25, 40, 15]} intensity={1.1} color="#dceaf5" />
      <Stars radius={120} depth={50} count={2500} factor={3} saturation={0} fade speed={0.4} />

      <GalwanTerrain scrollProgress={scrollProgress} />
      <GalwanRiver scrollProgress={scrollProgress} />
      <ForwardCamp />
      <IncidentAtmosphere />
      <MistParticles />
      <MemorialMonoliths
        selectedSoldier={selectedSoldier}
        onSelectSoldier={onSelectSoldier}
      />
      <CameraRig scrollProgress={scrollProgress} />

      <EffectComposer>
        <Bloom luminanceThreshold={0.55} mipmapBlur intensity={0.85} />
        <Noise opacity={0.025} />
        <Vignette eskil={false} offset={0.22} darkness={0.55} />
      </EffectComposer>
    </>
  );
}