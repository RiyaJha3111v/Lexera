import React from 'react';
import { motion } from "motion/react";
import { cn } from '../lib/utils';

interface LogoProps {
  className?: string;
  isDarkMode?: boolean;
}

export const Logo: React.FC<LogoProps> = ({ className, isDarkMode = true }) => {
  return (
    <svg 
      viewBox="-20 -20 552 552" 
      fill="none" 
      xmlns="http://www.w3.org/2000/svg"
      className={cn("drop-shadow-2xl overflow-visible", className)}
    >
      <defs>
        <linearGradient id="logo-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#00F0FF" />
          <stop offset="50%" stopColor="#7000FF" />
          <stop offset="100%" stopColor="#00F0FF" />
        </linearGradient>
        <filter id="logo-glow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="8" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
      </defs>

      {/* Central X Character - The Core */}
      <motion.g 
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1 }}
      >
        <path 
          d="M180 140L332 372M332 140L180 372" 
          stroke="white" 
          strokeWidth="42" 
          strokeLinecap="round"
          style={{ filter: 'url(#logo-glow)', opacity: 0.3 }}
        />
        <path 
          d="M180 140L332 372M332 140L180 372" 
          stroke="url(#logo-gradient)" 
          strokeWidth="36" 
          strokeLinecap="round"
        />
      </motion.g>

      {/* Futuristic Left Section (Book/Feather Wing) */}
      <g opacity="0.8">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <path
            key={i}
            d={`M210 ${380 - i * 15}C120 ${380 - i * 15} 120 ${130 + i * 10} 210 ${130 + i * 10}`}
            stroke="url(#logo-gradient)"
            strokeWidth="4"
            fill="none"
            opacity={1 - i * 0.15}
          />
        ))}
        <path 
          d="M140 380C140 380 90 350 90 256C90 162 140 130 140 130" 
          stroke="#00F0FF" 
          strokeWidth="2" 
          fill="none"
          strokeDasharray="4 4"
        />
      </g>

      {/* Futuristic Right Section (Data Nodes & Arc) */}
      <g>
        <path 
          d="M300 110C380 110 450 180 450 256C450 332 380 402 300 402" 
          stroke="url(#logo-gradient)" 
          strokeWidth="6" 
          strokeLinecap="round"
          opacity="0.6"
        />
        
        {/* Data lines extending to the right */}
        {[200, 240, 280, 320].map((y, i) => (
          <g key={y}>
            <line 
              x1="330" y1={y} 
              x2={380 + (i % 2 === 0 ? 40 : 20)} y2={y} 
              stroke={i % 2 === 0 ? "#00F0FF" : "#7000FF"} 
              strokeWidth="3" 
            />
            <circle 
              cx={380 + (i % 2 === 0 ? 40 : 20)} cy={y} 
              r="6" 
              fill={i % 2 === 0 ? "#00F0FF" : "#7000FF"} 
              style={{ filter: i % 2 === 0 ? 'url(#logo-glow)' : 'none' }}
            />
          </g>
        ))}
      </g>

      {/* Small orbiting particles (Interactive feeling) */}
      <motion.circle 
        cx="256" cy="256" r="220" 
        stroke="white" strokeWidth="0.5" strokeDasharray="2 10" opacity="0.2"
        animate={{ rotate: 360 }}
        transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
      />
    </svg>
  );
};
