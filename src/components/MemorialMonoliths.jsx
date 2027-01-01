import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import rawSoldiers from '../data/soldiers.json';

const FALLBACK_GALLANTS = [
  { id: 1, rank: 'Colonel', name: 'B. Santosh Babu', award: 'Maha Vir Chakra' },
  { id: 2, rank: 'Naib Subedar', name: 'Nuduram Soren', award: 'Vir Chakra' },
  { id: 3, rank: 'Naib Subedar', name: 'Mandeep Singh' },
  { id: 4, rank: 'Naib Subedar', name: 'Satnam Singh' },
  { id: 5, rank: 'Havildar', name: 'K. Palani', award: 'Vir Chakra' },
  { id: 6, rank: 'Havildar', name: 'Sunil Kumar' },
  { id: 7, rank: 'Havildar', name: 'Bipul Roy' },
  { id: 8, rank: 'Naik', name: 'Deepak Kumar', award: 'Vir Chakra' },
  { id: 9, rank: 'Sepoy', name: 'Rajesh Orang' },
  { id: 10, rank: 'Sepoy', name: 'Kundan Kumar Ojha' },
  { id: 11, rank: 'Sepoy', name: 'Ganesh Ram' },
  { id: 12, rank: 'Sepoy', name: 'Chandrakanta Pradhan' },
  { id: 13, rank: 'Sepoy', name: 'Ankush' },
  { id: 14, rank: 'Sepoy', name: 'Gurbinder', award: 'Vir Chakra' },
  { id: 15, rank: 'Sepoy', name: 'Gurtej Singh', award: 'Vir Chakra' },
  { id: 16, rank: 'Sepoy', name: 'Chandan Kumar' },
  { id: 17, rank: 'Sepoy', name: 'Kundan Kumar' },
  { id: 18, rank: 'Sepoy', name: 'Aman Kumar' },
  { id: 19, rank: 'Sepoy', name: 'Jai Kishore Singh' },
  { id: 20, rank: 'Sepoy', name: 'Ganesh Hansda' },
];

// Draws a crisp brass header inscription at the top of the Wall of Valour
function useWallHeaderTexture() {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 1280;
    canvas.height = 160;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#14171a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle Tricolour hairline accent across top edge
    ctx.fillStyle = '#FF9933';
    ctx.fillRect(160, 18, 320, 4);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(480, 18, 320, 4);
    ctx.fillStyle = '#138808';
    ctx.fillRect(800, 18, 320, 4);

    // Engraved gold title
    ctx.fillStyle = '#e6c57a';
    ctx.font = '600 44px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('GALWAN VALLEY  •  WALL OF VALOUR', canvas.width / 2, 74);

    ctx.fillStyle = '#a8b3bd';
    ctx.font = '500 22px "Segoe UI", Arial, sans-serif';
    ctx.fillText('15 JUNE 2020  •  IN MEMORY OF THE 20 BRAVEHEARTS', canvas.width / 2, 126);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);

  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
}

// Draws either the soldier's real image (auto-cropped) or a dignified memorial placeholder
function drawPortraitCanvas(canvas, soldier, index, img = null) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  const plateHeight = 112;
  const photoH = h - plateHeight;

  // Deep slate background
  ctx.fillStyle = '#171b1f';
  ctx.fillRect(0, 0, w, h);

  if (img) {
    // Center-crop image (face-biased slightly upward so heads are never cut off)
    const imgRatio = img.width / img.height;
    const boxRatio = w / photoH;
    let sx = 0;
    let sy = 0;
    let sw = img.width;
    let sh = img.height;

    if (imgRatio > boxRatio) {
      sw = img.height * boxRatio;
      sx = (img.width - sw) / 2;
    } else {
      sh = img.width / boxRatio;
      sy = (img.height - sh) * 0.22;
    }

    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, photoH);

    // Subtle dark vignette at bottom of photo for clean blend into nameplate
    const grad = ctx.createLinearGradient(0, photoH - 95, 0, photoH);
    grad.addColorStop(0, 'rgba(12, 15, 18, 0)');
    grad.addColorStop(1, 'rgba(12, 15, 18, 0.92)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, photoH - 95, w, 95);
  } else {
    // Clean engraved silhouette fallback until real image is placed in public/soldiers/
    const bgGrad = ctx.createRadialGradient(w / 2, photoH * 0.45, 20, w / 2, photoH * 0.5, w * 0.75);
    bgGrad.addColorStop(0, '#273033');
    bgGrad.addColorStop(1, '#121518');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, photoH);

    // Subtle silhouette bust
    ctx.fillStyle = 'rgba(212, 175, 55, 0.16)';
    ctx.beginPath();
    ctx.arc(w / 2, photoH * 0.36, 62, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(w / 2, photoH * 0.74, 118, 92, 0, Math.PI, Math.PI * 2);
    ctx.fill();

    // Small helper hint for adding the file
    ctx.fillStyle = 'rgba(212, 175, 55, 0.55)';
    ctx.font = '600 18px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`public/soldiers/${index + 1}.jpg`, w / 2, photoH - 28);
  }

  // Nameplate bar at bottom
  ctx.fillStyle = '#111417';
  ctx.fillRect(0, photoH, w, plateHeight);

  // Thin gold divider line
  ctx.fillStyle = '#c9a453';
  ctx.fillRect(24, photoH, w - 48, 3);

  const rawRank = soldier?.rank || '';
  const rawName = soldier?.name || `Braveheart ${index + 1}`;
  const showRankSeparately =
    rawRank && !rawName.toLowerCase().startsWith(rawRank.toLowerCase().slice(0, 3));

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (showRankSeparately) {
    ctx.fillStyle = '#c9a453';
    ctx.font = '600 20px "Segoe UI", Arial, sans-serif';
    ctx.fillText(rawRank.toUpperCase(), w / 2, photoH + 34);

    ctx.fillStyle = '#f2f4f7';
    ctx.font = '700 27px Georgia, "Times New Roman", serif';
    ctx.fillText(rawName, w / 2, photoH + 74, w - 36);
  } else {
    ctx.fillStyle = '#f2f4f7';
    ctx.font = '700 28px Georgia, "Times New Roman", serif';
    ctx.fillText(rawName, w / 2, photoH + 46, w - 36);

    const sub = soldier?.regiment || soldier?.unit || soldier?.award || 'INDIAN ARMY';
    ctx.fillStyle = '#c9a453';
    ctx.font = '600 19px "Segoe UI", Arial, sans-serif';
    ctx.fillText(String(sub).toUpperCase(), w / 2, photoH + 84, w - 40);
  }

  // Outer brass border
  ctx.strokeStyle = '#b99342';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, w - 8, h - 8);
}

// Individual Framed Portrait on the Wall
function SoldierPortraitFrame({
  soldier,
  index,
  position,
  rotationY,
  isSelected,
  onSelect,
}) {
  const [hovered, setHovered] = useState(false);
  const frameRef = useRef();

  const { canvas, texture } = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 640;
    drawPortraitCanvas(c, soldier, index, null);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return { canvas: c, texture: tex };
  }, [soldier, index]);

  // Try loading the real photo automatically from soldier.image / public/soldiers/1.jpg..20.jpg
  useEffect(() => {
    let cancelled = false;
    const num = index + 1;
    const explicitPath = soldier?.image || soldier?.photo || soldier?.img || null;

    const candidates = [
      explicitPath,
      `/soldiers/${num}.jpg`,
      `/soldiers/${num}.jpeg`,
      `/soldiers/${num}.png`,
      `/soldiers/${num}.webp`,
      soldier?.id ? `/soldiers/${soldier.id}.jpg` : null,
      soldier?.id ? `/soldiers/${soldier.id}.png` : null,
    ].filter(Boolean);

    const tryLoad = (idx) => {
      if (cancelled || idx >= candidates.length) return;
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (cancelled) return;
        drawPortraitCanvas(canvas, soldier, index, img);
        texture.needsUpdate = true;
      };
      img.onerror = () => tryLoad(idx + 1);
      img.src = candidates[idx];
    };

    tryLoad(0);

    return () => {
      cancelled = true;
    };
  }, [canvas, texture, soldier, index]);

  useEffect(() => () => texture.dispose(), [texture]);

  useFrame(() => {
    if (!frameRef.current) return;
    const targetScale = hovered || isSelected ? 1.07 : 1.0;
    frameRef.current.scale.lerp(
      new THREE.Vector3(targetScale, targetScale, 1),
      0.14
    );
  });

  const active = hovered || isSelected;

  return (
    <group
      ref={frameRef}
      position={position}
      rotation={[0, rotationY, 0]}
      onClick={(e) => {
        e.stopPropagation();
        if (onSelect) onSelect(soldier);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Raised Bronze/Gold Frame Backing */}
      <mesh position={[0, 0, 0]} castShadow>
        <boxGeometry args={[1.3, 1.62, 0.08]} />
        <meshStandardMaterial
          color={active ? '#e5be66' : '#8c7036'}
          metalness={0.7}
          roughness={0.32}
          emissive={active ? '#b88628' : '#000000'}
          emissiveIntensity={active ? 0.45 : 0}
        />
      </mesh>

      {/* Real Soldier Portrait Plane (gently gallery-lit, never washed out by Bloom) */}
      <mesh position={[0, 0, 0.046]}>
        <planeGeometry args={[1.2, 1.5]} />
        <meshStandardMaterial
          map={texture}
          emissiveMap={texture}
          emissive="#ffffff"
          emissiveIntensity={active ? 0.52 : 0.34}
          roughness={0.55}
          metalness={0.05}
        />
      </mesh>
    </group>
  );
}

export default function MemorialMonoliths({ selectedSoldier, onSelectSoldier }) {
  const headerTexture = useWallHeaderTexture();

  // Merge soldiers.json cleanly with fallback list so all 20 plaques always render
  const soldiers = useMemo(() => {
    const list = Array.isArray(rawSoldiers)
      ? rawSoldiers
      : Array.isArray(rawSoldiers?.soldiers)
        ? rawSoldiers.soldiers
        : [];
    return Array.from({ length: 20 }, (_, i) => list[i] || FALLBACK_GALLANTS[i]);
  }, []);

  // Gentle inward curved Wall of Valour behind the Eternal Flame (center z = -50.2, plateau y = 2.2)
  const arcRadius = 26;
  const arcCenterZ = -24.2; // Places wall center cleanly at z = -50.2
  const wallBaseY = 2.2;

  // 10 columns x 2 rows = 20 framed portraits along the granite curve
  const portraitLayout = useMemo(() => {
    const cols = 10;
    const totalAngle = 0.62; // ~35.5° sweeping arc facing the viewer
    return soldiers.map((soldier, i) => {
      const row = Math.floor(i / cols); // 0 = top row, 1 = bottom row
      const col = i % cols;
      const u = col / (cols - 1) - 0.5; // -0.5 to +0.5
      const angle = u * totalAngle;

      const r = arcRadius - 0.42; // Sit slightly proud on the inner granite face
      const x = Math.sin(angle) * r;
      const z = arcCenterZ - Math.cos(angle) * r;
      const y = row === 0 ? wallBaseY + 4.35 : wallBaseY + 2.42;

      return {
        soldier,
        index: i,
        position: [x, y, z],
        rotationY: -angle,
      };
    });
  }, [soldiers]);

  // 5 seamlessly joined curved stone wall bays
  const wallSegments = useMemo(() => {
    const count = 5;
    const span = 0.72;
    const segAngle = span / count;
    const chordWidth = 2 * arcRadius * Math.sin(segAngle / 2) + 0.12;

    return Array.from({ length: count }, (_, i) => {
      const angle = (i - (count - 1) / 2) * segAngle;
      return {
        x: Math.sin(angle) * arcRadius,
        z: arcCenterZ - Math.cos(angle) * arcRadius,
        rotationY: -angle,
        width: chordWidth,
      };
    });
  }, []);

  return (
    <group name="galwan-wall-of-valour">
      {/* Curved Dark-Granite Memorial Wall Structure */}
      {wallSegments.map((seg, i) => (
        <group
          key={i}
          position={[seg.x, wallBaseY, seg.z]}
          rotation={[0, seg.rotationY, 0]}
        >
          {/* Stepped Stone Plinth Base */}
          <mesh position={[0, 0.35, 0.35]} castShadow receiveShadow>
            <boxGeometry args={[seg.width + 0.12, 0.7, 1.45]} />
            <meshStandardMaterial color="#1f2326" roughness={0.88} metalness={0.12} />
          </mesh>

          {/* Second Granite Step */}
          <mesh position={[0, 0.9, 0.18]} castShadow receiveShadow>
            <boxGeometry args={[seg.width + 0.08, 0.45, 1.05]} />
            <meshStandardMaterial color="#272c30" roughness={0.84} metalness={0.15} />
          </mesh>

          {/* Main Polished Black-Grey Granite Wall Slab */}
          <mesh position={[0, 3.65, 0]} castShadow receiveShadow>
            <boxGeometry args={[seg.width, 5.1, 0.72]} />
            <meshStandardMaterial color="#1b1f23" roughness={0.62} metalness={0.22} />
          </mesh>

          {/* Top Stone Cornice Cap */}
          <mesh position={[0, 6.32, 0.08]} castShadow>
            <boxGeometry args={[seg.width + 0.1, 0.3, 0.95]} />
            <meshStandardMaterial color="#2c3136" roughness={0.72} metalness={0.2} />
          </mesh>

          {/* Subtle Gold Architectural Trim Band */}
          <mesh position={[0, 6.14, 0.38]}>
            <boxGeometry args={[seg.width, 0.06, 0.04]} />
            <meshStandardMaterial color="#c9a453" metalness={0.8} roughness={0.25} />
          </mesh>
        </group>
      ))}

      {/* Engraved Header Plaque at Top Center of the Wall */}
      <mesh position={[0, wallBaseY + 5.65, arcCenterZ - (arcRadius - 0.44)]}>
        <planeGeometry args={[7.4, 0.92]} />
        <meshStandardMaterial
          map={headerTexture}
          emissiveMap={headerTexture}
          emissive="#ffffff"
          emissiveIntensity={0.4}
          roughness={0.5}
        />
      </mesh>

      {/* 20 Interactive Real-Photo Portrait Frames */}
      {portraitLayout.map((item) => (
        <SoldierPortraitFrame
          key={item.soldier?.id ?? item.index}
          soldier={item.soldier}
          index={item.index}
          position={item.position}
          rotationY={item.rotationY}
          isSelected={
            selectedSoldier &&
            (selectedSoldier.id === item.soldier.id ||
              selectedSoldier.name === item.soldier.name)
          }
          onSelect={onSelectSoldier}
        />
      ))}

      {/* Soft Architectural Gallery Lighting across the Wall */}
      <pointLight position={[-6.0, wallBaseY + 5.8, -46.8]} color="#ffe6c2" intensity={5.5} distance={15} />
      <pointLight position={[0.0, wallBaseY + 5.8, -46.5]} color="#ffe6c2" intensity={6.0} distance={16} />
      <pointLight position={[6.0, wallBaseY + 5.8, -46.8]} color="#ffe6c2" intensity={5.5} distance={15} />
    </group>
  );
}