import { useState, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import soldiers from '../data/soldiers.json';

function Monolith({ soldier, position, isSelected, onSelect }) {
  const [hovered, setHovered] = useState(false);
  const beamRef = useRef();

  useFrame((state) => {
    if (!beamRef.current) return;
    const pulse = 0.75 + Math.sin(state.clock.elapsedTime * 1.5 + soldier.id) * 0.15;
    beamRef.current.material.opacity = isSelected || hovered ? 0.95 : pulse * 0.45;
  });

  return (
    <group position={position}>
      {/* Solid dark stone base */}
      <mesh
        position={[0, 1.2, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onSelect(soldier);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = 'default';
        }}
      >
        <boxGeometry args={[0.45, 2.4, 0.45]} />
        <meshStandardMaterial
          color={isSelected || hovered ? '#d99b43' : '#1b2636'}
          emissive={isSelected || hovered ? '#d99b43' : '#5f85a3'}
          emissiveIntensity={isSelected || hovered ? 0.9 : 0.2}
        />
      </mesh>

      {/* Vertical light beam rising into the night sky */}
      <mesh ref={beamRef} position={[0, 7.5, 0]}>
        <cylinderGeometry args={[0.04, 0.12, 12, 8]} />
        <meshBasicMaterial
          color={isSelected || hovered ? '#f5c26b' : '#d99b43'}
          transparent
          opacity={0.4}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

export default function MemorialMonoliths({ selectedSoldier, onSelectSoldier }) {
  const radius = 14;
  const centerZ = -48;

  return (
    <group>
      <ambientLight intensity={0.4} />
      <pointLight position={[0, 18, centerZ]} intensity={25} color="#d99b43" distance={45} />

      {soldiers.map((soldier, i) => {
        // Arrange in a wide ceremonial arc facing the incoming camera
        const angle = -Math.PI * 0.78 + (i / (soldiers.length - 1)) * (Math.PI * 0.56);
        const x = Math.cos(angle) * radius;
        const z = centerZ + Math.sin(angle) * radius * 0.65;

        return (
          <Monolith
            key={soldier.id}
            soldier={soldier}
            position={[x, 2.2, z]}
            isSelected={selectedSoldier?.id === soldier.id}
            onSelect={onSelectSoldier}
          />
        );
      })}
    </group>
  );
}