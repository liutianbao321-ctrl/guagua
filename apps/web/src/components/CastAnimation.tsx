import { AnimatePresence, motion } from "framer-motion";

import type { HexagramPayload } from "../types";

export function CastAnimation({
  visible,
  canClose,
  method,
  hexagram,
  onSkip,
}: {
  visible: boolean;
  canClose: boolean;
  method: string;
  hexagram: HexagramPayload | null;
  onSkip: () => void;
}) {
  return (
    <AnimatePresence>
      {visible ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="flex items-center justify-center"
        >
          <motion.div
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 16, opacity: 0 }}
            className="w-[min(92vw,540px)] rounded-[32px] border border-[rgba(200,153,58,0.3)] bg-[rgba(17,24,32,0.92)] p-8 text-center shadow-[0_0_80px_rgba(200,153,58,0.08)]"
          >
            <div className="mx-auto flex h-28 w-28 items-center justify-center rounded-full border border-[rgba(200,153,58,0.3)] bg-[radial-gradient(circle,_rgba(232,192,96,0.22),_transparent_65%)]">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{
                  duration: method === "meihua" ? 4.4 : 2.8,
                  repeat: Number.POSITIVE_INFINITY,
                  ease: "linear",
                }}
                className="font-serif text-4xl text-[var(--ac-gold-light)]"
              >
                {method === "meihua" ? "☯" : "◌"}
              </motion.div>
            </div>

            <p className="mt-6 text-xs uppercase tracking-[0.35em] text-[var(--tx-2)]">
              {method === "meihua" ? "梅花起意" : "摇卦成象"}
            </p>
            <h3 className="mt-3 font-serif text-3xl text-[var(--tx-0)]">
              {hexagram ? hexagram.main_hexagram.name : "卦气正在凝结"}
            </h3>
            <p className="mt-3 text-sm leading-7 text-[var(--tx-1)]">
              {hexagram
                ? `${hexagram.summary}，卦象已落定。`
                : "铜钱与象意正在聚拢，稍候便见分晓。"}
            </p>

            <button
              type="button"
              disabled={!canClose}
              onClick={onSkip}
              className="mt-7 rounded-full border border-[rgba(200,153,58,0.25)] px-5 py-2 text-sm text-[var(--tx-0)] transition disabled:cursor-not-allowed disabled:opacity-40"
            >
              {canClose ? "跳过动画" : "起卦中..."}
            </button>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
