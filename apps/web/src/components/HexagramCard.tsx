import { motion } from "framer-motion";

import type { HexagramPayload } from "../types";

export function HexagramCard({ hexagram }: { hexagram: HexagramPayload }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 16, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      className="hex-card rounded-[28px] border border-[rgba(200,153,58,0.28)] p-5"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.35em] text-[var(--tx-2)]">
            {hexagram.method_label}
          </p>
          <h3 className="font-serif text-3xl text-[var(--tx-0)]">
            {hexagram.main_hexagram.name}
          </h3>
          <p className="mt-2 text-sm text-[var(--tx-1)]">
            {hexagram.main_hexagram.description}
          </p>
        </div>
        <div className="text-right">
          <p className="font-mono text-sm text-[var(--ac-gold-light)]">
            {hexagram.main_hexagram.symbol}
          </p>
          <p className="mt-1 text-xs text-[var(--tx-2)]">
            {hexagram.main_hexagram.upper}上 {hexagram.main_hexagram.lower}下
          </p>
        </div>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-[1.2fr,0.8fr]">
        <div className="rounded-[22px] bg-[rgba(10,13,20,0.7)] p-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-sm text-[var(--tx-1)]">卦象</span>
            <span className="font-mono text-xs text-[var(--tx-2)]">
              动爻 {hexagram.moving_lines?.join(" / ") ?? hexagram.moving_line ?? "无"}
            </span>
          </div>
          <div className="space-y-2 font-mono text-sm text-[var(--tx-0)]">
            {[...(hexagram.line_meta ?? [])].reverse().map((line) => (
              <div key={line.position} className="flex items-center justify-between">
                <span>{line.rendered}</span>
                <span className="text-[var(--tx-2)]">
                  {line.liu_shen} · {line.liu_qin}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-3 rounded-[22px] bg-[rgba(17,24,32,0.85)] p-4 text-sm text-[var(--tx-1)]">
          <div>
            <p className="text-xs uppercase tracking-[0.28em] text-[var(--tx-2)]">变卦</p>
            <p className="mt-1 font-serif text-xl text-[var(--tx-0)]">
              {hexagram.changed_hexagram?.name ?? "未变"}
            </p>
          </div>
          <div className="divider-line" />
          {hexagram.body_trigram && hexagram.use_trigram ? (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-xs text-[var(--tx-2)]">体卦</p>
                <p className="mt-1">{hexagram.body_trigram.name}</p>
              </div>
              <div>
                <p className="text-xs text-[var(--tx-2)]">用卦</p>
                <p className="mt-1">{hexagram.use_trigram.name}</p>
              </div>
            </div>
          ) : null}
          <p className="rounded-2xl bg-[rgba(200,153,58,0.08)] px-3 py-2 text-[var(--tx-1)]">
            {hexagram.summary}
          </p>
        </div>
      </div>
    </motion.section>
  );
}
