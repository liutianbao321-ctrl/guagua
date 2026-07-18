import { motion } from "framer-motion";

const particles = Array.from({ length: 24 }, (_, index) => ({
  id: index,
  left: `${(index * 17) % 100}%`,
  top: `${(index * 31) % 100}%`,
  size: 3 + (index % 3) * 2,
  delay: index * 0.12,
}));

export function ParticleBackdrop() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(74,122,181,0.18),_transparent_35%),radial-gradient(circle_at_bottom,_rgba(200,153,58,0.14),_transparent_30%)]" />
      {particles.map((particle) => (
        <motion.span
          key={particle.id}
          className="absolute rounded-full bg-[rgba(232,192,96,0.7)]"
          style={{
            left: particle.left,
            top: particle.top,
            width: particle.size,
            height: particle.size,
            boxShadow: "0 0 18px rgba(232,192,96,0.34)",
          }}
          animate={{ y: [-12, 10, -12], opacity: [0.15, 0.9, 0.15] }}
          transition={{
            duration: 8 + (particle.id % 5),
            delay: particle.delay,
            repeat: Number.POSITIVE_INFINITY,
            ease: "easeInOut",
          }}
        />
      ))}
      <div className="ink-brush absolute left-0 right-0 top-0 h-72" />
    </div>
  );
}
