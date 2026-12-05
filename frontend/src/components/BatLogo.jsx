import React from 'react';

export default function BatLogo({ className = "w-10 h-10", color = "#f5c518" }) {
  return (
    <svg viewBox="0 0 120 60" className={className} fill={color} aria-label="Bat">
      <path d="M60 15 L52 8 L40 18 L20 18 L10 28 L8 38 L20 42 L32 38 L42 44 L52 40 L60 48 L68 40 L78 44 L88 38 L100 42 L112 38 L110 28 L100 18 L80 18 L68 8 Z"/>
    </svg>
  );
}
