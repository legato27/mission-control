'use client';

import { useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import type { Agent } from '@/lib/types';

interface AgentNodeProps {
  agent: Agent;
}

export function AgentNode({ agent }: AgentNodeProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const glowRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);

  const position = (agent.position || [0, 0, 0]) as [number, number, number];
  const isActive = agent.status === 'active';

  // Color map per agent
  const colorMap: Record<string, string> = {
    kai: '#f59e0b',   // amber/gold for chief of staff
    neo: '#10b981',   // emerald for CTO
    sage: '#8b5cf6',  // purple for research
  };
  const color = colorMap[agent.id] || '#6366f1';

  // Pulse animation
  useFrame(({ clock }) => {
    if (!meshRef.current) return;
    const t = clock.getElapsedTime();

    if (isActive) {
      const pulse = Math.sin(t * 2) * 0.08 + 1;
      meshRef.current.scale.setScalar(pulse);
    }

    if (glowRef.current) {
      const glowPulse = Math.sin(t * 1.5) * 0.1 + 0.25;
      (glowRef.current.material as THREE.MeshBasicMaterial).opacity = glowPulse;
    }

    // Gentle float
    meshRef.current.position.y = Math.sin(t * 0.8 + position[0]) * 0.15;
  });

  return (
    <group position={position}>
      {/* Glow sphere */}
      <mesh ref={glowRef}>
        <sphereGeometry args={[0.9, 32, 32]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.2}
          side={THREE.BackSide}
        />
      </mesh>

      {/* Main sphere */}
      <mesh
        ref={meshRef}
        onPointerOver={() => setHovered(true)}
        onPointerOut={() => setHovered(false)}
      >
        <sphereGeometry args={[0.5, 32, 32]} />
        <meshStandardMaterial
          color={hovered ? '#ffffff' : color}
          emissive={color}
          emissiveIntensity={isActive ? 0.6 : 0.3}
          roughness={0.2}
          metalness={0.8}
        />
      </mesh>

      {/* Ring for active agents */}
      {isActive && (
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.7, 0.75, 64]} />
          <meshBasicMaterial color={color} transparent opacity={0.6} side={THREE.DoubleSide} />
        </mesh>
      )}

      {/* HTML label (always renders correctly) */}
      <Html position={[0, 1.2, 0]} center distanceFactor={10}>
        <div style={{
          textAlign: 'center',
          whiteSpace: 'nowrap',
          pointerEvents: 'none',
          userSelect: 'none',
        }}>
          <div style={{
            fontSize: '16px',
            fontWeight: 'bold',
            color: 'white',
            textShadow: '0 0 10px rgba(0,0,0,0.8)',
          }}>
            {agent.emoji} {agent.name}
          </div>
          <div style={{
            fontSize: '11px',
            color: '#94a3b8',
            textShadow: '0 0 10px rgba(0,0,0,0.8)',
          }}>
            {agent.role}
          </div>
          <div style={{
            fontSize: '10px',
            color: isActive ? '#10b981' : '#f59e0b',
            marginTop: '2px',
          }}>
            ● {isActive ? 'Active' : 'Idle'}
          </div>
        </div>
      </Html>
    </group>
  );
}
