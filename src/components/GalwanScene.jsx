import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

function GalwanTerrain() {
  const geometry = useMemo(() => {
    const geo = new THREE.PlaneGeometry(140, 140, 180, 180);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);

      // Winding valley trough representing the Galwan river gorge
      const riverCenter = Math.sin(z * 0.06) * 6;
      const distFromRiver = Math.abs(x - riverCenter);

      // Steep Himalayan ridges rising away from the gorge
      const ridgeBase = Math.pow(distFromRiver, 1.38) * 0.28;
      const crags =
        Math.sin(x * 0.18 + z * 0.12) * 2.4 +
        Math.cos(x * 0.35 - z * 0.28) * 1.1 +
        Math.sin(x * 0.7 + z * 0.6) * 0.45;

      const elevation = Math.max(0, ridgeBase + crags * Math.min(1, distFromRiver / 10));
      pos.setY(i, elevation);
    }

    geo.computeVertexNormals();
    return geo;
  }, []);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uFogColor: { value: new THREE.Color('#06080d') },
          uBaseColor: { value: new THREE.Color('#0e1520') },
          uLineColor: { value: new THREE.Color('#5f85a3') },
          uAmberColor: { value: new THREE.Color('#d99b43') },
        },
        vertexShader: `
          varying float vElevation;
          varying float vDepth;
          void main() {
            vElevation = position.y;
            vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
            vDepth = -mvPosition.z;
            gl_Position = projectionMatrix * mvPosition;
          }
        `,
        fragmentShader: `
          uniform vec3 uFogColor;
          uniform vec3 uBaseColor;
          uniform vec3 uLineColor;
          uniform vec3 uAmberColor;
          varying float vElevation;
          varying float vDepth;

          void main() {
            // Topographical contour lines every ~1.25 units
            float contour = abs(fract(vElevation * 0.8 - 0.5) - 0.5) / fwidth(vElevation * 0.8);
            float line = 1.0 - min(contour, 1.0);

            // Subtle amber highlight near high ridge peaks
            vec3 lineTint = mix(uLineColor, uAmberColor, smoothstep(14.0, 26.0, vElevation) * 0.35);
            vec3 color = mix(uBaseColor, lineTint, line * 0.45);

            // Atmospheric distance fog
            float fogFactor = smoothstep(15.0, 82.0, vDepth);
            color = mix(color, uFogColor, fogFactor);

            gl_FragColor = vec4(color, 1.0);
          }
        `,
      }),
    []
  );

  return <mesh geometry={geometry} material={material} />;
}

function SnowWind({ count = 1200 }) {
  const pointsRef = useRef();

  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 90;
      arr[i * 3 + 1] = Math.random() * 28 + 1;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 110;
    }
    return arr;
  }, [count]);

  useFrame((_, delta) => {
    const pos = pointsRef.current.geometry.attributes.position.array;
    for (let i = 0; i < count; i++) {
      pos[i * 3] += delta * 2.4; // Horizontal high-altitude wind
      pos[i * 3 + 1] -= delta * 0.6;
      if (pos[i * 3] > 45) pos[i * 3] = -45;
      if (pos[i * 3 + 1] < 0) pos[i * 3 + 1] = 28;
    }
    pointsRef.current.geometry.attributes.position.needsUpdate = true;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} array={positions} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial color="#b8d0e6" size={0.14} transparent opacity={0.55} depthWrite={false} />
    </points>
  );
}

function CameraRig({ scrollProgress }) {
  const { camera } = useThree();
  const targetPos = useMemo(() => new THREE.Vector3(), []);
  const lookAtPos = useMemo(() => new THREE.Vector3(), []);

  const curve = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 7, 48),
        new THREE.Vector3(4, 5.5, 22),
        new THREE.Vector3(-3, 8.5, 0),
        new THREE.Vector3(2, 13, -26),
        new THREE.Vector3(0, 22, -46),
      ]),
    []
  );

  useFrame(() => {
    const t = THREE.MathUtils.clamp(scrollProgress.current, 0, 0.96);
    curve.getPointAt(t, targetPos);
    curve.getPointAt(Math.min(t + 0.04, 1), lookAtPos);

    camera.position.lerp(targetPos, 0.06);
    camera.lookAt(lookAtPos.x, lookAtPos.y - 1.2, lookAtPos.z);
  });

  return null;
}

export default function GalwanScene({ scrollProgress }) {
  return (
    <>
      <color attach="background" args={['#06080d']} />
      <fog attach="fog" args={['#06080d', 18, 85]} />
      <GalwanTerrain />
      <SnowWind />
      <CameraRig scrollProgress={scrollProgress} />
    </>
  );
}