import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Stars } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette, Noise } from '@react-three/postprocessing';
import * as THREE from 'three';
import MemorialMonoliths from './MemorialMonoliths';
import { GalwanRiver, ForwardCamp, IncidentAtmosphere } from './CinematicProps';
import GalwanScenarios from './GalwanScenarios';
import MemorialCenterpiece from './MemorialCenterpiece';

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

  const duskFog = useMemo(() => new THREE.Color('#5a5b66'), []);
  const nightFog = useMemo(() => new THREE.Color('#070c14'), []);
  const dawnFog = useMemo(() => new THREE.Color('#1f2d3e'), []);
  const currentFog = useMemo(() => new THREE.Color('#5a5b66'), []);

  const duskSun = useMemo(() => new THREE.Color('#ffbe88'), []);
  const nightMoon = useMemo(() => new THREE.Color('#6f96bd'), []);
  const dawnLight = useMemo(() => new THREE.Color('#a6b9cc'), []);
  const currentSun = useMemo(() => new THREE.Color('#ffbe88'), []);

  const duskAmb = useMemo(() => new THREE.Color('#475264'), []);
  const nightAmb = useMemo(() => new THREE.Color('#0e1826'), []);
  const dawnAmb = useMemo(() => new THREE.Color('#273647'), []);
  const currentAmb = useMemo(() => new THREE.Color('#475264'), []);

  const uniforms = useMemo(
    () => ({
      uFogColor: { value: new THREE.Color('#5a5b66') },
      uSunColor: { value: new THREE.Color('#ffbe88') },
      uAmbientColor: { value: new THREE.Color('#475264') },
      // Real Eastern Ladakh cold-desert geological palette
      uPebbleColor: { value: new THREE.Color('#52575c') },
      uScreeSand: { value: new THREE.Color('#8f785c') },
      uOchreEarth: { value: new THREE.Color('#6e5741') },
      uRustStrata: { value: new THREE.Color('#5c3e30') },
      uSlateCliff: { value: new THREE.Color('#35383d') },
      uSnowColor: { value: new THREE.Color('#dce6ee') },
      uLightLevel: { value: 1.05 },
      uFlareStrength: { value: 0.0 },
      uFlameStrength: { value: 0.0 },
    }),
    []
  );

  useFrame(() => {
    if (!matRef.current) return;
    const t = scrollProgress.current;
    const u = matRef.current.uniforms;

    if (t < 0.68) {
      const k = THREE.MathUtils.smoothstep(t, 0.14, 0.45);
      currentFog.copy(duskFog).lerp(nightFog, k);
      currentSun.copy(duskSun).lerp(nightMoon, k);
      currentAmb.copy(duskAmb).lerp(nightAmb, k);
      u.uLightLevel.value = THREE.MathUtils.lerp(1.05, 0.3, k);
    } else {
      const k = THREE.MathUtils.smoothstep(t, 0.68, 0.96);
      currentFog.copy(nightFog).lerp(dawnFog, k);
      currentSun.copy(nightMoon).lerp(dawnLight, k);
      currentAmb.copy(nightAmb).lerp(dawnAmb, k);
      u.uLightLevel.value = THREE.MathUtils.lerp(0.3, 0.6, k);
    }

    u.uFlareStrength.value =
      THREE.MathUtils.smoothstep(t, 0.35, 0.42) *
      (1.0 - THREE.MathUtils.smoothstep(t, 0.56, 0.63));
    u.uFlameStrength.value = THREE.MathUtils.smoothstep(t, 0.84, 0.96);

    u.uFogColor.value.copy(currentFog);
    u.uSunColor.value.copy(currentSun);
    u.uAmbientColor.value.copy(currentAmb);
  });

  return (
    <mesh geometry={geometry} receiveShadow>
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
          uniform vec3 uSunColor;
          uniform vec3 uAmbientColor;
          uniform vec3 uPebbleColor;
          uniform vec3 uScreeSand;
          uniform vec3 uOchreEarth;
          uniform vec3 uRustStrata;
          uniform vec3 uSlateCliff;
          uniform vec3 uSnowColor;
          uniform float uLightLevel;
          uniform float uFlareStrength;
          uniform float uFlameStrength;

          varying float vElevation;
          varying float vDepth;
          varying vec3 vWorldNormal;
          varying vec3 vWorldPos;

          float hash2(vec2 p) {
            return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
          }

          float vnoise(vec2 p) {
            vec2 i = floor(p);
            vec2 f = fract(p);
            vec2 u = f * f * (3.0 - 2.0 * f);
            float a = hash2(i);
            float b = hash2(i + vec2(1.0, 0.0));
            float c = hash2(i + vec2(0.0, 1.0));
            float d = hash2(i + vec2(1.0, 1.0));
            return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
          }

          float fbm(vec2 p) {
            float v = 0.0;
            float amp = 0.5;
            for (int i = 0; i < 4; i++) {
              v += amp * vnoise(p);
              p = p * 2.07 + vec2(13.1, 7.7);
              amp *= 0.5;
            }
            return v;
          }

          void main() {
            vec3 baseNormal = normalize(vWorldNormal);

            // Multi-scale desert rock & scree noise
            float macroVar = fbm(vWorldPos.xz * 0.045);
            float medDetail = fbm(vWorldPos.xz * 0.22);
            float fineGravel = vnoise(vWorldPos.xz * 2.8);

            // Procedural craggy rock bump normal
            float eps = 0.26;
            float hC = fbm(vWorldPos.xz * 0.45) * 0.65 + vnoise(vWorldPos.xz * 2.1) * 0.35;
            float hX = fbm((vWorldPos.xz + vec2(eps, 0.0)) * 0.45) * 0.65 + vnoise((vWorldPos.xz + vec2(eps, 0.0)) * 2.1) * 0.35;
            float hZ = fbm((vWorldPos.xz + vec2(0.0, eps)) * 0.45) * 0.65 + vnoise((vWorldPos.xz + vec2(0.0, eps)) * 2.1) * 0.35;
            vec3 bump = vec3(hC - hX, 0.0, hC - hZ) * 2.35;
            vec3 normal = normalize(baseNormal + bump);

            // Tilted Ladakh geological strata bands
            float strataCoord = vElevation * 0.78 + vWorldPos.z * 0.055 + macroVar * 3.8;
            float strataBand = sin(strataCoord * 2.4) * 0.5 + 0.5;
            float rustVein = smoothstep(0.58, 0.92, sin(strataCoord * 0.95 + medDetail * 2.0) * 0.5 + 0.5);

            // 1. Dusty ochre & khaki loose scree on gentler slopes
            vec3 scree = mix(uOchreEarth, uScreeSand, clamp(macroVar * 0.85 + fineGravel * 0.25, 0.0, 1.0));
            scree = mix(scree, uRustStrata, rustVein * 0.38);

            // 2. Dark slate-grey & banded rock on steep canyon walls
            vec3 cliffRock = mix(uSlateCliff, uRustStrata, rustVein * 0.35 + strataBand * 0.14);
            cliffRock *= (0.72 + strataBand * 0.36);

            float steepness = 1.0 - smoothstep(0.52, 0.84, baseNormal.y);
            vec3 surface = mix(scree, cliffRock, clamp(steepness * 1.15, 0.0, 1.0));

            // 3. Glacial riverbank wet grey pebbles
            float riverCenter = sin(vWorldPos.z * 0.035) * 8.0;
            float distRiver = abs(vWorldPos.x - riverCenter);
            float bankMask = 1.0 - smoothstep(5.5, 11.5, distRiver);
            float lowElevMask = 1.0 - smoothstep(1.2, 4.2, vElevation);
            vec3 pebbles = uPebbleColor * (0.82 + fineGravel * 0.36);
            surface = mix(surface, pebbles, bankMask * lowElevMask * 0.88);

            // 4. Patchy June snow on high ridges & gullies
            float snowHeight = smoothstep(15.5, 25.5, vElevation + (medDetail - 0.5) * 7.0);
            float snowSlope = smoothstep(0.46, 0.82, baseNormal.y);
            float snowPatches = smoothstep(0.32, 0.72, medDetail + snowHeight * 0.5);
            surface = mix(surface, uSnowColor, clamp(snowHeight * snowSlope * snowPatches * 1.15, 0.0, 1.0));

            // Fine gravel micro-contrast
            surface *= (0.84 + fineGravel * 0.3);

            // High-altitude directional lighting + canyon ambient occlusion
            vec3 lightDir = normalize(vec3(0.72, 0.48, 0.32));
            float diff = max(dot(normal, lightDir), 0.0);
            float valleyAO = smoothstep(-1.0, 10.0, vElevation) * 0.28 + 0.72;
            vec3 lit = surface * (uAmbientColor * 0.75 + uSunColor * diff * 1.15) * uLightLevel * valleyAO;

            // Localized ambush flare lighting (respects rock texture, crags & shadows)
            vec3 flarePos = vec3(-2.0, 10.5, -10.0);
            vec3 toFlare = flarePos - vWorldPos;
            float flareDist = length(toFlare);
            vec3 flareDir = toFlare / max(flareDist, 0.001);
            float flareDiff = max(dot(normal, flareDir), 0.0);
            float flareAtten = 1.0 / (1.0 + flareDist * flareDist * 0.028);
            lit += surface * vec3(1.15, 0.38, 0.16) * flareDiff * flareAtten * 1.15 * uFlareStrength;

            // Localized Eternal Flame warm light on the memorial plateau
            vec3 flamePos = vec3(0.0, 3.8, -43.5);
            vec3 toFlame = flamePos - vWorldPos;
            float flameDist = length(toFlame);
            vec3 flameDir = toFlame / max(flameDist, 0.001);
            float flameDiff = max(dot(normal, flameDir), 0.0);
            float flameAtten = 1.0 / (1.0 + flameDist * flameDist * 0.045);
            lit += surface * vec3(1.2, 0.58, 0.2) * flameDiff * flameAtten * 1.35 * uFlameStrength;

            // High-altitude atmospheric haze
            float fogFactor = 1.0 - exp(-pow(vDepth * 0.0082, 2.0));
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
      pos[i * 3] += delta * 2.6;
      pos[i * 3 + 1] -= delta * 0.38;
      if (pos[i * 3] > 55) pos[i * 3] = -55;
      if (pos[i * 3 + 1] < 0) pos[i * 3 + 1] = 28;
    }
    pointsRef.current.geometry.attributes.position.needsUpdate = true;
  });

  return (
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
        color="#d9e4ec"
        size={0.12}
        transparent
        opacity={0.42}
        depthWrite={false}
      />
    </points>
  );
}

function SkyAtmosphere({ scrollProgress }) {
  const { scene } = useThree();
  const dirLightRef = useRef();
  const ambLightRef = useRef();

  const duskSky = useMemo(() => new THREE.Color('#5a5b66'), []);
  const nightSky = useMemo(() => new THREE.Color('#070c14'), []);
  const dawnSky = useMemo(() => new THREE.Color('#1f2d3e'), []);
  const skyCol = useMemo(() => new THREE.Color('#5a5b66'), []);

  const duskSun = useMemo(() => new THREE.Color('#ffbe88'), []);
  const nightMoon = useMemo(() => new THREE.Color('#7ca3cc'), []);
  const dawnSun = useMemo(() => new THREE.Color('#b8cadb'), []);
  const sunCol = useMemo(() => new THREE.Color('#ffbe88'), []);

  useFrame(() => {
    const t = scrollProgress.current;
    if (t < 0.68) {
      const k = THREE.MathUtils.smoothstep(t, 0.14, 0.45);
      skyCol.copy(duskSky).lerp(nightSky, k);
      sunCol.copy(duskSun).lerp(nightMoon, k);
      if (dirLightRef.current) {
        dirLightRef.current.intensity = THREE.MathUtils.lerp(1.45, 0.72, k);
        dirLightRef.current.color.copy(sunCol);
      }
      if (ambLightRef.current) {
        ambLightRef.current.intensity = THREE.MathUtils.lerp(0.68, 0.36, k);
      }
    } else {
      const k = THREE.MathUtils.smoothstep(t, 0.68, 0.96);
      skyCol.copy(nightSky).lerp(dawnSky, k);
      sunCol.copy(nightMoon).lerp(dawnSun, k);
      if (dirLightRef.current) {
        dirLightRef.current.intensity = THREE.MathUtils.lerp(0.72, 1.05, k);
        dirLightRef.current.color.copy(sunCol);
      }
      if (ambLightRef.current) {
        ambLightRef.current.intensity = THREE.MathUtils.lerp(0.36, 0.54, k);
      }
    }

    scene.background = skyCol;
    if (scene.fog) scene.fog.color.copy(skyCol);
  });

  return (
    <>
      <fogExp2 attach="fog" args={['#5a5b66', 0.008]} />
      <ambientLight ref={ambLightRef} intensity={0.68} color="#cfd9e6" />
      <directionalLight
        ref={dirLightRef}
        position={[32, 24, 18]}
        intensity={1.45}
        color="#ffbe88"
      />
    </>
  );
}

function CameraRig({ scrollProgress }) {
  const { camera } = useThree();
  const targetPos = useMemo(() => new THREE.Vector3(), []);
  const lookAtPos = useMemo(() => new THREE.Vector3(), []);

  const curve = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-2, 13, 72),      // Ch 1: Valley & DS-DBO buildup
        new THREE.Vector3(3.5, 7.5, 44),    // Ch 2: Verification patrol approach
        new THREE.Vector3(3.2, 5.2, 22),    // Ch 3: Confrontation & dismantled tent
        new THREE.Vector3(0.5, 6.2, 2),     // Ch 4: Entering PP-14 ambush gorge
        new THREE.Vector3(-3.0, 8.2, -13),  // Ch 5: Counterattack ridges
        new THREE.Vector3(-4.5, 3.8, -26),  // Ch 6: Low glide over freezing Galwan River
        new THREE.Vector3(-1.8, 7.0, -35),  // Ch 7: Dawn watch barricade
        new THREE.Vector3(0, 6.8, -36.5),   // Ch 8: Final frame facing Eternal Flame & Monoliths
        new THREE.Vector3(0, 4.2, -48),     // Look-ahead anchor at memorial center
      ]),
    []
  );

  useFrame(() => {
    const t = THREE.MathUtils.clamp(scrollProgress.current, 0, 1);
    const camT = t * 0.87;
    const lookT = Math.min(camT + 0.13, 1);

    curve.getPointAt(camT, targetPos);
    curve.getPointAt(lookT, lookAtPos);

    camera.position.lerp(targetPos, 0.055);
    camera.lookAt(lookAtPos.x, lookAtPos.y - 1.1, lookAtPos.z);
  });

  return null;
}

export default function GalwanScene({
  scrollProgress,
  selectedSoldier,
  onSelectSoldier,
}) {
  return (
    <>
      <SkyAtmosphere scrollProgress={scrollProgress} />
      <Stars
        radius={120}
        depth={50}
        count={2800}
        factor={3}
        saturation={0}
        fade
        speed={0.35}
      />

      <GalwanTerrain scrollProgress={scrollProgress} />
      <GalwanRiver scrollProgress={scrollProgress} />
      <ForwardCamp />
      <IncidentAtmosphere />
      <GalwanScenarios scrollProgress={scrollProgress} />
      <MemorialCenterpiece scrollProgress={scrollProgress} />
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