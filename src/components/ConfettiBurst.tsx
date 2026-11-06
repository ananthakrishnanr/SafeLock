import React from 'react';
import { motion } from 'motion/react';

const PARTICLES = [
  { angle: -135, dist: 68, color: '#10B981', size: 8 },
  { angle: -110, dist: 76, color: '#14B8A6', size: 7 },
  { angle: -90, dist: 82, color: '#F59E0B', size: 9 },
  { angle: -70, dist: 74, color: '#0EA5E9', size: 7 },
  { angle: -45, dist: 68, color: '#8B5CF6', size: 8 },
  { angle: -160, dist: 62, color: '#F59E0B', size: 6 },
  { angle: -20, dist: 62, color: '#10B981', size: 6 },
  { angle: 165, dist: 54, color: '#0EA5E9', size: 7 },
  { angle: 15, dist: 54, color: '#8B5CF6', size: 7 },
  { angle: -125, dist: 48, color: '#10B981', size: 6 },
  { angle: -55, dist: 48, color: '#14B8A6', size: 6 },
  { angle: -95, dist: 56, color: '#8B5CF6', size: 6 },
];

export const ConfettiBurst: React.FC = () => {
  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-visible">
      {PARTICLES.map((p, idx) => {
        const rad = (p.angle * Math.PI) / 180;
        const tx = Math.cos(rad) * p.dist;
        const ty = Math.sin(rad) * p.dist;
        return (
          <motion.span
            key={idx}
            initial={{ x: 0, y: 0, scale: 0, opacity: 1 }}
            animate={{
              x: tx,
              y: ty,
              scale: [0, 1.25, 0.85],
              opacity: [1, 1, 0],
            }}
            transition={{ duration: 0.75, ease: 'easeOut' }}
            style={{
              width: p.size,
              height: p.size,
              backgroundColor: p.color,
            }}
            className="absolute rounded-full"
          />
        );
      })}
    </div>
  );
};
