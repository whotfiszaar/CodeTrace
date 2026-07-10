"use client";

import { motion } from "framer-motion";
import type { Mood } from "@/lib/narrator";

interface MascotProps {
  mood: Mood;
  size?: number;
  className?: string;
}

// A friendly green snake character (Python!) whose face changes based on mood.
export function Mascot({ mood, size = 64, className = "" }: MascotProps) {
  return (
    <motion.div
      key={mood}
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: "spring", stiffness: 300, damping: 15 }}
      className={`inline-block ${className}`}
      style={{ width: size, height: size }}
    >
      <svg
        viewBox="0 0 100 100"
        width={size}
        height={size}
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <radialGradient id="snakeBody" cx="40%" cy="35%">
            <stop offset="0%" stopColor="#6EE7B7" />
            <stop offset="60%" stopColor="#34D399" />
            <stop offset="100%" stopColor="#10B981" />
          </radialGradient>
          <radialGradient id="snakeBelly" cx="50%" cy="50%">
            <stop offset="0%" stopColor="#D1FAE5" />
            <stop offset="100%" stopColor="#A7F3D0" />
          </radialGradient>
        </defs>

        {/* Snake body */}
        <ellipse cx="50" cy="55" rx="42" ry="40" fill="url(#snakeBody)" />
        <ellipse cx="50" cy="62" rx="30" ry="26" fill="url(#snakeBelly)" opacity="0.5" />

        {/* Cheek blushes */}
        <circle cx="26" cy="62" r="7" fill="#FBBF24" opacity="0.35" />
        <circle cx="74" cy="62" r="7" fill="#FBBF24" opacity="0.35" />

        {/* Little snake tongue for happy moods */}
        {(mood === "happy" || mood === "magic" || mood === "printing") && (
          <path
            d="M 50 72 L 50 78 M 50 78 L 47 82 M 50 78 L 53 82"
            stroke="#F43F5E"
            strokeWidth="2"
            fill="none"
            strokeLinecap="round"
          />
        )}

        {/* Eyes */}
        {renderEyes(mood)}

        {/* Mouth */}
        {renderMouth(mood)}

        {/* Sparkle for magic */}
        {mood === "magic" && (
          <>
            <text x="18" y="28" fontSize="12">✨</text>
            <text x="78" y="30" fontSize="10">✨</text>
          </>
        )}

        {/* Question mark for thinking */}
        {mood === "thinking" && (
          <text x="72" y="26" fontSize="16" fontWeight="bold" fill="#F59E0B">?</text>
        )}

        {/* Sweat drop for error */}
        {mood === "error" && (
          <text x="70" y="28" fontSize="14">💧</text>
        )}
      </svg>
    </motion.div>
  );
}

function renderEyes(mood: Mood): React.ReactNode {
  if (mood === "happy" || mood === "returning") {
    return (
      <g stroke="#1F2937" strokeWidth="3" fill="none" strokeLinecap="round">
        <path d="M 33 44 Q 38 38 43 44" />
        <path d="M 57 44 Q 62 38 67 44" />
      </g>
    );
  }

  if (mood === "error") {
    return (
      <g>
        <circle cx="38" cy="44" r="6" fill="white" />
        <circle cx="62" cy="44" r="6" fill="white" />
        <circle cx="38" cy="44" r="3" fill="#1F2937" />
        <circle cx="62" cy="44" r="3" fill="#1F2937" />
      </g>
    );
  }

  if (mood === "magic") {
    return (
      <g fill="#F59E0B">
        <path d="M 38 38 L 40 43 L 45 44 L 40 46 L 38 51 L 36 46 L 31 44 L 36 43 Z" />
        <path d="M 62 38 L 64 43 L 69 44 L 64 46 L 62 51 L 60 46 L 55 44 L 60 43 Z" />
      </g>
    );
  }

  if (mood === "checking") {
    return (
      <g>
        <ellipse cx="38" cy="44" rx="5" ry="3" fill="white" />
        <ellipse cx="62" cy="44" rx="5" ry="3" fill="white" />
        <circle cx="38" cy="44" r="2" fill="#1F2937" />
        <circle cx="62" cy="44" r="2" fill="#1F2937" />
        <path d="M 31 38 L 43 36" stroke="#1F2937" strokeWidth="2" strokeLinecap="round" />
        <path d="M 57 36 L 69 38" stroke="#1F2937" strokeWidth="2" strokeLinecap="round" />
      </g>
    );
  }

  if (mood === "calling") {
    return (
      <g>
        <circle cx="38" cy="44" r="5" fill="white" />
        <circle cx="62" cy="44" r="5" fill="white" />
        <circle cx="38" cy="44" r="2.5" fill="#1F2937" />
        <circle cx="62" cy="44" r="2.5" fill="#1F2937" />
        <circle cx="39" cy="43" r="1" fill="white" />
        <circle cx="63" cy="43" r="1" fill="white" />
      </g>
    );
  }

  if (mood === "printing") {
    return (
      <g>
        <circle cx="38" cy="46" r="5" fill="white" />
        <circle cx="62" cy="46" r="5" fill="white" />
        <circle cx="38" cy="47" r="2.5" fill="#1F2937" />
        <circle cx="62" cy="47" r="2.5" fill="#1F2937" />
      </g>
    );
  }

  if (mood === "thinking") {
    return (
      <g>
        <circle cx="38" cy="44" r="5" fill="white" />
        <circle cx="62" cy="44" r="5" fill="white" />
        <circle cx="37" cy="41" r="2.5" fill="#1F2937" />
        <circle cx="61" cy="41" r="2.5" fill="#1F2937" />
      </g>
    );
  }

  // idle — default friendly eyes
  return (
    <g>
      <circle cx="38" cy="44" r="5" fill="white" />
      <circle cx="62" cy="44" r="5" fill="white" />
      <circle cx="38" cy="44" r="2.5" fill="#1F2937" />
      <circle cx="62" cy="44" r="2.5" fill="#1F2937" />
      <circle cx="39" cy="43" r="1" fill="white" />
      <circle cx="63" cy="43" r="1" fill="white" />
    </g>
  );
}

function renderMouth(mood: Mood): React.ReactNode {
  if (mood === "happy" || mood === "returning") {
    return <path d="M 36 60 Q 50 74 64 60 Q 50 66 36 60 Z" fill="#1F2937" />;
  }

  if (mood === "error") {
    return (
      <path
        d="M 36 66 Q 42 60 48 66 Q 54 60 60 66"
        stroke="#1F2937"
        strokeWidth="2.5"
        fill="none"
        strokeLinecap="round"
      />
    );
  }

  if (mood === "magic" || mood === "printing") {
    return <circle cx="50" cy="64" r="4" fill="#1F2937" />;
  }

  if (mood === "calling") {
    return <ellipse cx="50" cy="64" rx="4" ry="3" fill="#1F2937" />;
  }

  if (mood === "checking") {
    return <circle cx="50" cy="64" r="2.5" fill="none" stroke="#1F2937" strokeWidth="2" />;
  }

  if (mood === "thinking") {
    return (
      <path
        d="M 44 64 Q 50 62 56 64"
        stroke="#1F2937"
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
      />
    );
  }

  // idle — gentle smile
  return (
    <path
      d="M 40 60 Q 50 66 60 60"
      stroke="#1F2937"
      strokeWidth="2.5"
      fill="none"
      strokeLinecap="round"
    />
  );
}
