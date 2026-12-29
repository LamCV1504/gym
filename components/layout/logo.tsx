"use client";

import { useId } from "react";
import { motion } from "framer-motion";

export function LogoLiquid({ collapsed = false }: { collapsed?: boolean }) {

  const gradient = useId();
  return (
    <motion.svg
      aria-hidden="true"
      width="40"
      height="40"
      viewBox="0 0 100 100"
      initial={false}
      animate="animate"
      whileHover={{ scale: 1.05 }}
    >
      <defs>
        <linearGradient id={gradient} x1="0" x2="1">
          <stop offset="0%" stopColor="#ffaa00" />
          <stop offset="100%" stopColor="#ff6a00" />
        </linearGradient>
      </defs>

      <motion.rect
        x="20"
        y="10"
        width="14"
        height="80"
        rx="10"
        fill={`url(#${gradient})`}
        animate={{
          scaleY: collapsed ? 0.9 : 1,
        }}
        transition={{
          type: "spring",
          stiffness: 260,
          damping: 22,
        }}
      />

      <motion.rect
        y="10"
        x="0"
        width="50"
        rx="7"
        style={{ originX: 0 }}
        height="14"
        fill={`url(#${gradient})`}
        animate={{
          x: collapsed ? 34 : 48,
          scaleX: collapsed ? 42 / 50 : 1,
        }}
        transition={{
          type: "spring",
          stiffness: 300,
          damping: 18,
        }}
      />

      <motion.rect
        y="46"
        x="0"
        width="38"
        rx="7"
        style={{ originX: 0 }}
        height="14"
        fill={`url(#${gradient})`}
        animate={{
          x: collapsed ? 34 : 42,
          scaleX: collapsed ? 30 / 38 : 1,
        }}
        transition={{
          type: "spring",
          stiffness: 240,
          damping: 20,
          delay: 0.05,
        }}
      />
    </motion.svg>
  );
}

export function GymLogo({ collapsed = false }: { collapsed?: boolean }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap align-middle text-base font-bold not-italic tracking-tight">
      <LogoLiquid collapsed={collapsed} />
      <span className={collapsed ? "sr-only" : undefined}>FALIZ GYM</span>
    </span>
  );
}
