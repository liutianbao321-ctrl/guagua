import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  ChevronRight,
  Download,
  History,
  LoaderCircle,
  Mic2,
  MoonStar,
  Pause,
  Play,
  ScrollText,
  Sparkles,
  Upload,
  WandSparkles,
  X,
} from "lucide-react";
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";

import { CastAnimation } from "./components/CastAnimation";
import { HexagramCard } from "./components/HexagramCard";
import { ParticleBackdrop } from "./components/ParticleBackdrop";
import { StreamingMarkdown } from "./components/StreamingMarkdown";
import { withApiBase } from "./lib/api";
import {
  getIntakeCompletion,
  getModeMeta,
  getStepCompletion,
  intakeModeOptions,
  validateRequiredStep,
} from "./lib/intake";
import { useChatStore } from "./store/chatStore";
import type { IntakeField, IntakeMode, ObservationPayload } from "./types";

export default function App() {
  return (
    <BrowserRouter>
      <Shell />
    </BrowserRouter>
  );
}

function Shell() {
  const loadSessions = useChatStore((state) => state.loadSessions);
  const openingDone = useChatStore((state) => state.openingDone);
  const completeOpening = useChatStore((state) => state.completeOpening);
  const [appReady, setAppReady] = useState(openingDone);

  useEffect(() => {
    void loadSessions();
  }, [loadSessions]);

  useEffect(() => {
    if (openingDone) {
      setAppReady(true);
    }
  }, [openingDone]);

  return (
    <div className="min-h-screen bg-[var(--bg-0)] text-[var(--tx-0)]">
      <ParticleBackdrop />
      <AnimatePresence
        mode="wait"
        onExitComplete={() => {
          if (openingDone) {
            setAppReady(true);
          }
        }}
      >
        {!openingDone ? <OpeningScreen onDone={completeOpening} /> : null}
      </AnimatePresence>
      {appReady ? (
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/consult/:mode" element={<ConsultPage />} />
          <Route path="/ritual" element={<RitualPage />} />
          <Route path="/reading/:sessionId" element={<ReadingPage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      ) : null}
    </div>
  );
}

function OpeningScreen({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const timer = window.setTimeout(onDone, 2200);
    return () => window.clearTimeout(timer);
  }, [onDone]);

  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[radial-gradient(circle_at_top,_rgba(232,192,96,0.08),_transparent_28%),linear-gradient(180deg,_rgba(6,8,12,1),_rgba(7,9,13,1))]"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="text-center"
      >
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 10, repeat: Number.POSITIVE_INFINITY, ease: "linear" }}
          className="mx-auto flex h-28 w-28 items-center justify-center rounded-full border border-[rgba(232,192,96,0.28)] bg-[radial-gradient(circle,_rgba(232,192,96,0.2),_transparent_64%)] shadow-[0_0_80px_rgba(232,192,96,0.12)]"
        >
          <MoonStar className="h-10 w-10 text-[var(--ac-gold-light)]" />
        </motion.div>
        <p className="mt-8 text-xs uppercase tracking-[0.46em] text-[var(--tx-2)]">Guagua Oracle</p>
        <h1 className="mt-4 font-serif text-5xl text-gold-gradient md:text-6xl">呱呱</h1>
        <p className="mt-4 text-sm tracking-[0.22em] text-[var(--tx-1)]">问心事 · 见其象 · 得其言</p>
      </motion.div>
    </motion.div>
  );
}

function HomePage() {
  const navigate = useNavigate();
  const resetConversation = useChatStore((state) => state.resetConversation);
  const sessions = useChatStore((state) => state.sessions);
  const latestSessions = sessions.slice(0, 3);
  const todayLabel = useTodayLabel();

  return (
    <PageFrame>
      <div className="mx-auto flex min-h-screen w-full max-w-[1120px] flex-col px-4 py-5 md:px-6 lg:px-8 lg:py-8">
        <TopBar
          left={<BrandMark />}
          right={
            <button
              type="button"
              onClick={() => navigate("/history")}
              className="inline-flex items-center gap-2 rounded-full border border-[rgba(255,255,255,0.08)] bg-[rgba(255,255,255,0.03)] px-4 py-2 text-sm text-[var(--tx-1)] transition hover:border-[rgba(232,192,96,0.24)] hover:text-[var(--tx-0)]"
            >
              <History className="h-4 w-4" />
              历史
            </button>
          }
        />

        <section className="mx-auto mt-12 w-full max-w-[860px] text-center">
          <p className="text-xs uppercase tracking-[0.44em] text-[var(--tx-2)]">{todayLabel}</p>
          <h1 className="mt-6 font-serif text-5xl leading-[1.08] text-[var(--tx-0)] md:text-7xl">
            今天，想问什么？
          </h1>
          <p className="mx-auto mt-5 max-w-[34rem] text-base leading-8 text-[var(--tx-1)]">
            选一件最挂心的事，按它该有的方式慢慢写清楚。
          </p>
        </section>

        <section className="mx-auto mt-10 w-full max-w-[980px]">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {intakeModeOptions.map((item, index) => (
              <motion.button
                key={item.key}
                type="button"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                onClick={() => {
                  resetConversation(item.key);
                  navigate(`/consult/${item.key}`);
                }}
                className={`group overflow-hidden rounded-[30px] border border-[rgba(255,255,255,0.08)] bg-[linear-gradient(180deg,_rgba(17,21,30,0.95),_rgba(11,14,20,0.95))] p-6 text-left transition hover:-translate-y-0.5 hover:border-[rgba(232,192,96,0.24)] ${
                  item.key === "general" ? "sm:col-span-2 lg:col-span-3" : ""
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <span className="rounded-full border border-[rgba(232,192,96,0.16)] px-3 py-1 text-[11px] tracking-[0.22em] text-[var(--ac-gold-light)]">
                      {item.badge}
                    </span>
                    <h2 className="mt-4 font-serif text-3xl text-[var(--tx-0)] md:text-4xl">
                      {item.label}
                    </h2>
                    <p className="mt-3 max-w-[34rem] text-sm leading-7 text-[var(--tx-1)]">
                      {item.desc}
                    </p>
                    <div className="mt-5 flex flex-wrap gap-2">
                      {item.quickExamples.slice(0, 3).map((example) => (
                        <span
                          key={example}
                          className="rounded-full bg-[rgba(255,255,255,0.04)] px-3 py-2 text-xs text-[var(--tx-2)]"
                        >
                          {example}
                        </span>
                      ))}
                    </div>
                  </div>
                  <ChevronRight className="mt-1 h-5 w-5 shrink-0 text-[var(--ac-gold-light)] transition group-hover:translate-x-1" />
                </div>
              </motion.button>
            ))}
          </div>
        </section>

        <section className="mx-auto mt-10 w-full max-w-[980px]">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-[0.32em] text-[var(--tx-2)]">最近问过</p>
              <h2 className="mt-2 font-serif text-3xl text-[var(--tx-0)]">回到原来的那一卦</h2>
            </div>
            {sessions.length ? (
              <button
                type="button"
                onClick={() => navigate("/history")}
                className="text-sm text-[var(--ac-gold-light)]"
              >
                查看全部
              </button>
            ) : null}
          </div>
          <div className="mt-5 grid gap-4 md:grid-cols-3">
            {latestSessions.map((session) => (
              <button
                key={session.id}
                type="button"
                onClick={() => navigate(`/reading/${session.id}`)}
                className="rounded-[26px] border border-[rgba(255,255,255,0.08)] bg-[rgba(12,16,24,0.9)] px-5 py-5 text-left transition hover:border-[rgba(232,192,96,0.22)]"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="rounded-full border border-[rgba(232,192,96,0.16)] px-3 py-1 text-[11px] text-[var(--ac-gold-light)]">
                    {getModeMeta((session.mode as IntakeMode) || "general").label}
                  </span>
                  <span className="text-xs text-[var(--tx-3)]">
                    {new Date(session.updated_at).toLocaleDateString()}
                  </span>
                </div>
                <p className="mt-4 line-clamp-2 font-medium leading-7 text-[var(--tx-0)]">
                  {session.question}
                </p>
                <p className="mt-3 line-clamp-2 text-sm leading-6 text-[var(--tx-2)]">
                  {session.reading_summary ?? "继续追问"}
                </p>
              </button>
            ))}
            {!sessions.length ? (
              <div className="rounded-[26px] border border-dashed border-[rgba(255,255,255,0.1)] px-5 py-10 text-center text-sm text-[var(--tx-2)] md:col-span-3">
                还没有历史记录，今晚先从一件最想知道的事开始。
              </div>
            ) : null}
          </div>
        </section>

        <div className="mx-auto mt-10 w-full max-w-[980px] rounded-[26px] border border-[rgba(232,192,96,0.12)] bg-[rgba(232,192,96,0.05)] px-5 py-4 text-sm leading-7 text-[var(--tx-1)]">
          涉及自伤、伤人、犯罪、医疗诊断等内容会拒答。本产品提供民俗文化与娱乐性参考，不替代法律、医疗、财务或心理专业意见。
        </div>
      </div>
    </PageFrame>
  );
}

function ConsultPage() {
  const { mode } = useParams();
  const navigate = useNavigate();
  const validMode = intakeModeOptions.some((item) => item.key === mode) ? (mode as IntakeMode) : null;
  const intakeMode = useChatStore((state) => state.intakeMode);
  const setIntakeMode = useChatStore((state) => state.setIntakeMode);
  const draft = useChatStore((state) => state.intakeDraft);
  const updateField = useChatStore((state) => state.updateIntakeField);
  const attachments = useChatStore((state) => state.attachments);
  const uploadIntakeAttachment = useChatStore((state) => state.uploadIntakeAttachment);
  const removeIntakeAttachment = useChatStore((state) => state.removeIntakeAttachment);
  const master = useChatStore((state) => state.master);
  const method = useChatStore((state) => state.method);
  const setMaster = useChatStore((state) => state.setMaster);
  const setMethod = useChatStore((state) => state.setMethod);
  const prepareConsultation = useChatStore((state) => state.prepareConsultation);
  const resetConversation = useChatStore((state) => state.resetConversation);
  const [stepIndex, setStepIndex] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!validMode) {
      return;
    }
    if (intakeMode !== validMode) {
      resetConversation(validMode);
      setIntakeMode(validMode);
    }
  }, [intakeMode, resetConversation, setIntakeMode, validMode]);

  useEffect(() => {
    setStepIndex(0);
  }, [validMode]);

  if (!validMode) {
    return <Navigate to="/" replace />;
  }

  const modeMeta = getModeMeta(validMode);
  const activeStep = modeMeta.steps[stepIndex];
  const completion = getIntakeCompletion(validMode, draft);
  const requiredIssues = validateRequiredStep(activeStep, draft);
  const summaryItems = modeMeta.steps.flatMap((step) =>
    step.fields
      .filter((field) => draft[field.key].trim())
      .slice(0, 2)
      .map((field) => `${field.label}：${draft[field.key]}`),
  );

  return (
    <PageFrame>
      <div className="mx-auto flex min-h-screen w-full max-w-[860px] flex-col px-4 py-5 md:px-6 lg:px-8 lg:py-8">
        <TopBar
          left={
            <button
              type="button"
              onClick={() => navigate("/")}
              className="inline-flex items-center gap-2 rounded-full border border-[rgba(255,255,255,0.08)] bg-[rgba(255,255,255,0.03)] px-4 py-2 text-sm text-[var(--tx-1)]"
            >
              <ArrowLeft className="h-4 w-4" />
              返回
            </button>
          }
          right={
            <button
              type="button"
              onClick={() => navigate("/history")}
              className="inline-flex items-center gap-2 rounded-full border border-[rgba(255,255,255,0.08)] bg-[rgba(255,255,255,0.03)] px-4 py-2 text-sm text-[var(--tx-1)]"
            >
              <History className="h-4 w-4" />
              历史
            </button>
          }
        />

        <section className="mt-8 rounded-[36px] border border-[rgba(255,255,255,0.08)] bg-[linear-gradient(180deg,_rgba(17,21,30,0.96),_rgba(10,13,20,0.96))] p-6 md:p-8">
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <span className="rounded-full border border-[rgba(232,192,96,0.16)] px-3 py-1 text-[11px] tracking-[0.2em] text-[var(--ac-gold-light)]">
                {modeMeta.badge}
              </span>
              <span className="text-xs text-[var(--tx-3)]">已填写 {completion}%</span>
            </div>
            <h1 className="font-serif text-4xl leading-[1.12] text-[var(--tx-0)] md:text-5xl">
              {modeMeta.hero}
            </h1>
            <p className="max-w-[40rem] text-sm leading-7 text-[var(--tx-1)]">{modeMeta.ritual}</p>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            {modeMeta.steps.map((step, index) => (
              <button
                key={step.id}
                type="button"
                onClick={() => setStepIndex(index)}
                className={`rounded-full px-4 py-2 text-sm transition ${
                  index === stepIndex
                    ? "border border-[rgba(232,192,96,0.28)] bg-[rgba(232,192,96,0.1)] text-[var(--tx-0)]"
                    : "border border-[rgba(255,255,255,0.06)] bg-[rgba(255,255,255,0.03)] text-[var(--tx-2)]"
                }`}
              >
                {index + 1}. {step.title}
              </button>
            ))}
          </div>
        </section>

        <section className="mt-6 rounded-[36px] border border-[rgba(255,255,255,0.08)] bg-[rgba(12,16,24,0.92)] p-6 md:p-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-[0.3em] text-[var(--tx-2)]">
                第 {stepIndex + 1} 步
              </p>
              <h2 className="mt-3 font-serif text-3xl text-[var(--tx-0)]">{activeStep.title}</h2>
              <p className="mt-3 max-w-[36rem] text-sm leading-7 text-[var(--tx-1)]">{activeStep.description}</p>
            </div>
            <div className="rounded-full border border-[rgba(255,255,255,0.08)] px-4 py-2 text-sm text-[var(--tx-2)]">
              {getStepCompletion(activeStep, draft)}%
            </div>
          </div>

          <div className="mt-7 grid gap-5">
            {activeStep.fields.map((field) => (
              <FieldEditor
                key={field.key}
                field={field}
                value={draft[field.key]}
                onChange={(value) => updateField(field.key, value)}
              />
            ))}
          </div>

          {modeMeta.imageSlots?.length ? (
            <div className="mt-9">
              <div className="flex items-center gap-2">
                <Camera className="h-4 w-4 text-[var(--ac-gold-light)]" />
                <h3 className="font-serif text-2xl text-[var(--tx-0)]">图片资料</h3>
              </div>
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                {modeMeta.imageSlots.map((slot) => (
                  <ImageUploader
                    key={slot.key}
                    slotLabel={slot.label}
                    tip={slot.tip}
                    required={slot.required}
                    attachments={attachments.filter((item) => item.kind === slot.key)}
                    onUpload={async (file) => {
                      await uploadIntakeAttachment(file, slot.key);
                    }}
                    onRemove={async (attachmentId) => {
                      await removeIntakeAttachment(attachmentId);
                    }}
                  />
                ))}
              </div>
            </div>
          ) : null}

          {requiredIssues.length ? (
            <div className="mt-6 rounded-[24px] border border-[rgba(255,180,120,0.18)] bg-[rgba(255,180,120,0.08)] px-4 py-3 text-sm text-[var(--tx-1)]">
              这一页还缺：{requiredIssues.join("、")}
            </div>
          ) : null}

          <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setStepIndex((current) => Math.max(0, current - 1))}
              disabled={stepIndex === 0}
              className="inline-flex items-center gap-2 rounded-full border border-[rgba(255,255,255,0.08)] px-4 py-2 text-sm text-[var(--tx-1)] disabled:opacity-35"
            >
              <ArrowLeft className="h-4 w-4" />
              上一步
            </button>
            {stepIndex < modeMeta.steps.length - 1 ? (
              <button
                type="button"
                onClick={() => setStepIndex((current) => Math.min(modeMeta.steps.length - 1, current + 1))}
                className="gold-button inline-flex items-center gap-2"
              >
                下一步
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={submitting}
                onClick={async () => {
                  setSubmitting(true);
                  const pending = prepareConsultation();
                  setSubmitting(false);
                  if (pending) {
                    navigate("/ritual");
                  }
                }}
                className="gold-button inline-flex items-center gap-2 disabled:opacity-60"
              >
                {submitting ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <WandSparkles className="h-4 w-4" />}
                开始问卦
              </button>
            )}
          </div>
        </section>

        <section className="mt-6 rounded-[32px] border border-[rgba(255,255,255,0.08)] bg-[rgba(12,16,24,0.88)] p-5 md:p-6">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
            <div className="max-w-[32rem]">
              <p className="text-xs uppercase tracking-[0.28em] text-[var(--tx-2)]">提交前确认</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {summaryItems.slice(0, 6).map((item) => (
                  <span
                    key={item}
                    className="rounded-full bg-[rgba(255,255,255,0.04)] px-3 py-2 text-xs leading-5 text-[var(--tx-2)]"
                  >
                    {item}
                  </span>
                ))}
                {!summaryItems.length ? (
                  <span className="text-sm text-[var(--tx-3)]">先把资料慢慢填完就好。</span>
                ) : null}
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:min-w-[340px]">
              <OptionPicker
                title="解读风格"
                value={master}
                options={[
                  { key: "tiekou", label: "铁口直断" },
                  { key: "wenhe", label: "温和引导" },
                  { key: "xueshu", label: "学术解析" },
                ]}
                onSelect={(key) => setMaster(key as "tiekou" | "wenhe" | "xueshu")}
              />
              <OptionPicker
                title="起法设置"
                value={method}
                options={[
                  { key: "auto", label: "自动择法" },
                  { key: "liuyao", label: "固定六爻" },
                  { key: "meihua", label: "固定梅花" },
                ]}
                onSelect={(key) => setMethod(key as "auto" | "liuyao" | "meihua")}
              />
            </div>
          </div>
        </section>
      </div>
    </PageFrame>
  );
}

function RitualPage() {
  const navigate = useNavigate();
  const pendingConsultation = useChatStore((state) => state.pendingConsultation);
  const sendPreparedConsultation = useChatStore((state) => state.sendPreparedConsultation);
  const currentSessionId = useChatStore((state) => state.sessionId);
  const currentHexagram = useChatStore((state) => state.currentHexagram);
  const loading = useChatStore((state) => state.loading);
  const method = useChatStore((state) => state.method);
  const error = useChatStore((state) => state.error);
  const clearError = useChatStore((state) => state.clearError);
  const resetConversation = useChatStore((state) => state.resetConversation);
  const startedRef = useRef(false);

  useEffect(() => {
    if (!pendingConsultation || startedRef.current) {
      return;
    }
    startedRef.current = true;
    void sendPreparedConsultation();
  }, [pendingConsultation, sendPreparedConsultation]);

  if (!pendingConsultation && !loading) {
    return <Navigate to="/" replace />;
  }

  if (currentSessionId) {
    return <Navigate to={`/reading/${currentSessionId}`} replace />;
  }

  if (error) {
    return (
      <PageFrame>
        <div className="flex min-h-screen items-center justify-center px-4 py-10">
          <div className="w-full max-w-[560px] rounded-[36px] border border-[rgba(255,120,120,0.22)] bg-[linear-gradient(180deg,_rgba(30,20,25,0.98),_rgba(12,14,20,0.98))] p-8 text-center md:p-12">
            <p className="text-xs uppercase tracking-[0.35em] text-[rgba(255,180,160,0.72)]">本轮未连接成功</p>
            <h1 className="mt-4 font-serif text-4xl text-[var(--tx-0)]">这一卦还没有开始</h1>
            <p className="mt-5 text-sm leading-7 text-[var(--tx-1)]">{error}</p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  clearError();
                  startedRef.current = false;
                  void sendPreparedConsultation();
                }}
                className="gold-button"
              >
                重新连接
              </button>
              <button
                type="button"
                onClick={() => {
                  resetConversation(pendingConsultation?.mode ?? "general");
                  navigate("/", { replace: true });
                }}
                className="rounded-full border border-[rgba(255,255,255,0.12)] px-5 py-2 text-sm text-[var(--tx-1)]"
              >
                回到首页
              </button>
            </div>
          </div>
        </div>
      </PageFrame>
    );
  }

  return (
    <PageFrame>
      <div className="relative flex min-h-screen items-center justify-center px-4 py-10">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_rgba(232,192,96,0.06),_transparent_32%)]" />
        <div className="w-full max-w-[760px] rounded-[40px] border border-[rgba(255,255,255,0.08)] bg-[linear-gradient(180deg,_rgba(18,23,33,0.96),_rgba(9,11,16,0.98))] p-8 text-center md:p-12">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 9, repeat: Number.POSITIVE_INFINITY, ease: "linear" }}
            className="mx-auto flex h-32 w-32 items-center justify-center rounded-full border border-[rgba(232,192,96,0.28)] bg-[radial-gradient(circle,_rgba(232,192,96,0.16),_transparent_65%)]"
          >
            <ScrollText className="h-10 w-10 text-[var(--ac-gold-light)]" />
          </motion.div>
          <p className="mt-8 text-xs uppercase tracking-[0.4em] text-[var(--tx-2)]">起卦中</p>
          <h1 className="mt-4 font-serif text-4xl text-[var(--tx-0)] md:text-5xl">静心，等这一卦落定</h1>
          <p className="mx-auto mt-5 max-w-xl text-sm leading-8 text-[var(--tx-1)]">
            {pendingConsultation?.message ?? "我们正在接住你刚才的问题。"}
          </p>
          <div className="mt-8 grid gap-3 text-left sm:grid-cols-2">
            {[
              "整理求测信息与所问之事",
              "若有图片，先观察可见特征",
              "定上下卦与动爻",
              "按你选择的风格开始解读",
            ].map((line, index) => (
              <div key={line} className="rounded-[22px] bg-[rgba(255,255,255,0.03)] px-4 py-3 text-sm text-[var(--tx-1)]">
                <span className="mr-2 text-[var(--ac-gold-light)]">0{index + 1}</span>
                {line}
              </div>
            ))}
          </div>

          <div className="relative mt-8">
            <CastAnimation
              visible
              canClose={Boolean(currentHexagram)}
              method={method}
              hexagram={currentHexagram}
              onSkip={() => {
                const sessionId = useChatStore.getState().sessionId;
                if (sessionId) {
                  navigate(`/reading/${sessionId}`, { replace: true });
                }
              }}
            />
          </div>
        </div>
      </div>
    </PageFrame>
  );
}

function useTodayLabel() {
  const [today, setToday] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setToday(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(today);
}

function ReadingPage() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const hydrateFromSession = useChatStore((state) => state.hydrateFromSession);
  const loadingHistory = useChatStore((state) => state.loadingHistory);
  const currentSessionId = useChatStore((state) => state.sessionId);
  const messages = useChatStore((state) => state.messages);
  const currentHexagram = useChatStore((state) => state.currentHexagram);
  const attachments = useChatStore((state) => state.attachments);
  const observation = useChatStore((state) => state.observation);
  const activityLogs = useChatStore((state) => state.activityLogs);
  const loading = useChatStore((state) => state.loading);
  const error = useChatStore((state) => state.error);
  const sendFollowup = useChatStore((state) => state.sendFollowup);
  const stopMessage = useChatStore((state) => state.stopMessage);
  const voiceEnabled = useChatStore((state) => state.voiceEnabled);
  const setVoiceEnabled = useChatStore((state) => state.setVoiceEnabled);
  const [followupInput, setFollowupInput] = useState("");

  useEffect(() => {
    if (!sessionId) {
      return;
    }
    if (currentSessionId !== sessionId || location.state?.forceReload) {
      void hydrateFromSession(sessionId);
    }
  }, [currentSessionId, hydrateFromSession, location.state, sessionId]);

  const lastAssistant = [...messages].reverse().find((item) => item.role === "assistant");
  useReadAloud(lastAssistant?.content ?? "", voiceEnabled);

  if (!sessionId) {
    return <Navigate to="/" replace />;
  }

  return (
    <PageFrame>
      <div className="mx-auto flex min-h-screen w-full max-w-[1040px] flex-col px-4 py-5 md:px-6 lg:px-8 lg:py-8">
        <TopBar
          left={
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => navigate("/")}
                className="inline-flex items-center gap-2 rounded-full border border-[rgba(255,255,255,0.08)] bg-[rgba(255,255,255,0.03)] px-4 py-2 text-sm text-[var(--tx-1)]"
              >
                <ArrowLeft className="h-4 w-4" />
                首页
              </button>
              <button
                type="button"
                onClick={() => navigate("/history")}
                className="inline-flex items-center gap-2 rounded-full border border-[rgba(255,255,255,0.08)] bg-[rgba(255,255,255,0.03)] px-4 py-2 text-sm text-[var(--tx-1)]"
              >
                <History className="h-4 w-4" />
                历史
              </button>
            </div>
          }
          right={
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={exportReadingReport}
                className="inline-flex items-center gap-2 rounded-full border border-[rgba(232,192,96,0.22)] bg-[rgba(232,192,96,0.08)] px-4 py-2 text-sm text-[var(--tx-0)]"
              >
                <Download className="h-4 w-4" />
                导出报告
              </button>
              <button
                type="button"
                onClick={() => setVoiceEnabled(!voiceEnabled)}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm transition ${
                  voiceEnabled
                    ? "border border-[rgba(232,192,96,0.28)] bg-[rgba(232,192,96,0.08)] text-[var(--tx-0)]"
                    : "border border-[rgba(255,255,255,0.08)] bg-[rgba(255,255,255,0.03)] text-[var(--tx-1)]"
                }`}
              >
                <Mic2 className="h-4 w-4" />
                朗读
              </button>
              {loading ? (
                <button
                  type="button"
                  onClick={stopMessage}
                  className="inline-flex items-center gap-2 rounded-full border border-[rgba(255,120,120,0.2)] bg-[rgba(255,120,120,0.08)] px-4 py-2 text-sm text-[var(--tx-0)]"
                >
                  <Pause className="h-4 w-4" />
                  停止
                </button>
              ) : null}
            </div>
          }
        />

        <div className="mt-6 grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          <section className="space-y-6">
            {currentHexagram ? <HexagramCard hexagram={currentHexagram} /> : null}
            {observation ? <ObservationCard observation={observation} /> : null}
            {attachments.length ? <AttachmentStrip attachments={attachments} /> : null}

            <div className="rounded-[36px] border border-[rgba(255,255,255,0.08)] bg-[linear-gradient(180deg,_rgba(18,23,33,0.96),_rgba(10,13,20,0.95))] p-5 md:p-7">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs uppercase tracking-[0.28em] text-[var(--tx-2)]">本轮解读</p>
                  <h2 className="mt-2 font-serif text-3xl">结果已经落文</h2>
                </div>
                {loadingHistory ? <LoaderCircle className="h-5 w-5 animate-spin text-[var(--tx-2)]" /> : null}
              </div>
              <div className="mt-5 space-y-6">
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={`rounded-[28px] px-4 py-4 md:px-5 ${
                      message.role === "assistant"
                        ? "bg-[rgba(255,255,255,0.03)]"
                        : "bg-[rgba(232,192,96,0.06)]"
                    }`}
                  >
                    <div className="mb-3 text-xs uppercase tracking-[0.26em] text-[var(--tx-2)]">
                      {message.role === "assistant" ? "解读" : "你所问"}
                    </div>
                    {message.role === "assistant" ? (
                      <StreamingMarkdown content={message.content || (loading ? "正在落文..." : "")} />
                    ) : (
                      <p className="whitespace-pre-wrap text-sm leading-7 text-[var(--tx-1)]">{message.content}</p>
                    )}
                    {message.followups?.length ? (
                      <div className="mt-4 flex flex-wrap gap-2">
                        {message.followups.map((item) => (
                          <button
                            key={item}
                            type="button"
                            onClick={() => setFollowupInput(item)}
                            className="rounded-full border border-[rgba(232,192,96,0.18)] px-3 py-2 text-sm text-[var(--tx-1)] transition hover:text-[var(--tx-0)]"
                          >
                            {item}
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
            </div>
          </section>

          <aside className="space-y-6">
            <div className="rounded-[36px] border border-[rgba(255,255,255,0.08)] bg-[rgba(13,17,24,0.92)] p-5">
              <p className="text-xs uppercase tracking-[0.28em] text-[var(--tx-2)]">继续追问</p>
              <h3 className="mt-2 font-serif text-3xl">沿用此卦继续问</h3>
              <p className="mt-3 text-sm leading-7 text-[var(--tx-1)]">
                追问会延续这一次的卦象或观察，不会无故重起。
              </p>
              <textarea
                value={followupInput}
                onChange={(event) => setFollowupInput(event.target.value)}
                rows={5}
                placeholder="例如：如果我再等一周再动，会不会更稳？"
                className="mt-4 w-full rounded-[24px] border border-[rgba(255,255,255,0.08)] bg-[rgba(255,255,255,0.03)] px-4 py-4 text-sm text-[var(--tx-0)] outline-none placeholder:text-[var(--tx-3)]"
              />
              <button
                type="button"
                disabled={loading}
                onClick={async () => {
                  const content = followupInput.trim();
                  if (!content) {
                    return;
                  }
                  setFollowupInput("");
                  await sendFollowup(content);
                }}
                className="gold-button mt-4 inline-flex w-full items-center justify-center gap-2 disabled:opacity-60"
              >
                {loading ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                继续解读
              </button>
            </div>

            <div className="rounded-[36px] border border-[rgba(255,255,255,0.08)] bg-[rgba(13,17,24,0.92)] p-5">
              <p className="text-xs uppercase tracking-[0.28em] text-[var(--tx-2)]">本轮进程</p>
              <div className="mt-4 space-y-3">
                {activityLogs.map((log) => (
                  <div key={log.id} className="rounded-[22px] bg-[rgba(255,255,255,0.03)] px-4 py-3">
                    <div className="flex items-center justify-between gap-3">
                      <p className="font-medium text-[var(--tx-0)]">{log.title}</p>
                      <span className="text-xs text-[var(--tx-2)]">
                        {log.status === "running" ? "进行中" : log.status === "error" ? "失败" : "完成"}
                      </span>
                    </div>
                    <p className="mt-2 text-sm leading-6 text-[var(--tx-2)]">{log.detail}</p>
                  </div>
                ))}
                {!activityLogs.length ? (
                  <div className="rounded-[22px] border border-dashed border-[rgba(255,255,255,0.1)] px-4 py-6 text-sm text-[var(--tx-2)]">
                    当前没有新的过程提示。
                  </div>
                ) : null}
              </div>
            </div>

            <div className="rounded-[36px] border border-[rgba(232,192,96,0.14)] bg-[rgba(232,192,96,0.05)] p-5 text-sm leading-7 text-[var(--tx-1)]">
              本产品提供民俗文化与娱乐性参考，不替代医疗、法律、财务或心理专业意见。若涉及现实风险，请优先求助专业人士。
            </div>

            {error ? (
              <div className="rounded-[28px] border border-[rgba(255,120,120,0.2)] bg-[rgba(255,120,120,0.08)] px-4 py-3 text-sm text-[var(--tx-1)]">
                {error}
              </div>
            ) : null}
          </aside>
        </div>
      </div>
    </PageFrame>
  );
}

function exportReadingReport() {
  const state = useChatStore.getState();
  const session = state.sessionId ? state.sessions.find((item) => item.id === state.sessionId) : null;
  const hexagram = state.currentHexagram;
  const observation = state.observation;
  const assistantMessage = [...state.messages].reverse().find((message) => message.role === "assistant");
  const followups = assistantMessage?.followups ?? [];
  const questionText = session?.question ?? state.messages.find((m) => m.role === "user")?.content ?? "";
  const readingText = assistantMessage?.content ?? "";
  const lineItems = hexagram?.line_meta ?? [];
  const linesMarkup = lineItems.length
    ? lineItems
        .slice()
        .reverse()
        .map(
          (line) => `<div class="line-row"><span>${escapeHtml(line.rendered)}</span><span>${escapeHtml(line.liu_shen)} · ${escapeHtml(line.liu_qin)}</span></div>`,
        )
        .join("")
    : "<div class=\"muted\">暂无爻线信息</div>";
  const highlightsMarkup = observation?.highlights?.length
    ? observation.highlights.map((item) => `<span class="tag">${escapeHtml(item)}</span>`).join("")
    : "";
  const cautionsMarkup = observation?.cautions?.length
    ? observation.cautions.map((item) => `<li>${escapeHtml(item)}</li>`).join("")
    : "";
  const readingParagraphs = readingText
    ? readingText
        .split(/\n{2,}/)
        .map((part) => `<p>${escapeHtml(part).replaceAll("\n", "<br />")}</p>`)
        .join("")
    : '<p class="muted">本轮尚未生成详细解读。</p>';
  const followupsMarkup = followups.length
    ? followups.map((item) => `<span class="tag">${escapeHtml(item)}</span>`).join("")
    : '<span class="muted">暂无追问建议</span>';
  const verdict = assistantMessage?.content ? assistantMessage.content.split(/\n+/).find((line) => line.trim()) ?? "本轮已完成解读。" : "本轮已完成解读。";
  const html = `<!doctype html>
  <html lang="zh-CN">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>呱呱·算卦报告</title>
    <style>
      :root{--bg:#0a0d14;--card:#151c28;--card2:#0d1118;--text:#f5f0e8;--muted:#c8bfa8;--gold:#e8c060;--gold2:#f5d98b;--border:rgba(232,192,96,.18)}
      *{box-sizing:border-box}
      body{margin:0;background:radial-gradient(circle at top,rgba(232,192,96,.08),transparent 24%),linear-gradient(180deg,#090c12,#07090d);color:var(--text);font-family:PingFang SC,Microsoft YaHei,sans-serif;line-height:1.8}
      .wrap{max-width:980px;margin:0 auto;padding:36px 20px 80px}
      .hero{display:flex;justify-content:space-between;align-items:end;gap:20px;margin-bottom:22px}
      .eyebrow{font-size:12px;letter-spacing:.28em;text-transform:uppercase;color:var(--gold)}
      .title{font-family:Songti SC,STSong,serif;font-size:44px;line-height:1.08;margin:8px 0 0}
      .subtitle{color:var(--muted);margin-top:10px}
      .card{background:linear-gradient(180deg,rgba(21,28,40,.98),rgba(13,17,24,.98));border:1px solid var(--border);border-radius:28px;padding:26px;margin:18px 0;box-shadow:0 24px 80px rgba(0,0,0,.28)}
      h2{font-family:Songti SC,STSong,serif;margin:0 0 14px;font-size:24px}
      .muted{color:var(--muted)}
      .tag{display:inline-block;border:1px solid var(--border);border-radius:999px;padding:5px 12px;margin:4px 6px 0 0;color:var(--gold2);font-size:12px;background:rgba(255,255,255,.03)}
      .value{background:rgba(255,255,255,.03);border-radius:20px;padding:16px 18px;white-space:pre-wrap;word-break:break-word}
      .grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
      .item{background:rgba(255,255,255,.03);border-radius:20px;padding:14px}
      .line-row{display:flex;justify-content:space-between;gap:16px;padding:10px 0;border-bottom:1px solid rgba(255,255,255,.04)}
      .line-row:last-child{border-bottom:none}
      .section-label{font-size:12px;letter-spacing:.24em;text-transform:uppercase;color:var(--gold);margin-bottom:10px}
      .bullet-list{margin:0;padding-left:20px}
      .bullet-list li{margin:6px 0}
      .pill-row{display:flex;flex-wrap:wrap;gap:8px}
      .quote{background:rgba(255,255,255,.03);border-left:3px solid var(--gold);padding:18px 18px;border-radius:18px}
      .summary-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
      .summary-box{background:rgba(255,255,255,.03);border-radius:20px;padding:16px 18px}
      .summary-box strong{display:block;font-size:12px;letter-spacing:.22em;text-transform:uppercase;color:var(--gold);margin-bottom:8px}
      .verdict{font-size:18px;line-height:1.9;color:var(--text)}
      .footer{margin-top:18px;color:var(--muted);font-size:13px}
      @media (max-width:720px){.hero,.summary-grid,.grid{grid-template-columns:1fr;display:grid}.hero{display:block}.title{font-size:34px}}
      @media print{body{background:#fff;color:#000}.card{box-shadow:none}}
    </style>
  </head>
  <body>
    <div class="wrap">
      <div class="hero">
        <div>
          <div class="eyebrow">Guagua Oracle</div>
          <h1 class="title">算卦报告</h1>
          <p class="subtitle">导出时间：${new Date().toLocaleString()}</p>
        </div>
        <div class="pill-row">
          <span class="tag">模式：${escapeHtml(session?.mode ?? state.intakeMode)}</span>
          <span class="tag">大师：${escapeHtml(session?.master ?? state.master)}</span>
          <span class="tag">术数：${escapeHtml(session?.method ?? state.method)}</span>
        </div>
      </div>
      <div class="card">
        <h2>本次问题</h2>
        <div class="value">${escapeHtml(questionText)}</div>
        <div style="margin-top:14px" class="summary-grid">
          <div class="summary-box"><strong>结论摘要</strong><div class="verdict">${escapeHtml(verdict)}</div></div>
          <div class="summary-box"><strong>卦象名称</strong><div class="verdict">${escapeHtml(hexagram?.main_hexagram.name ?? "暂无")}</div></div>
          <div class="summary-box"><strong>动爻信息</strong><div class="verdict">${escapeHtml(hexagram?.moving_lines?.join(" / ") ?? String(hexagram?.moving_line ?? "暂无"))}</div></div>
        </div>
      </div>
      ${hexagram ? `
      <div class="card">
        <h2>卦象</h2>
        <div class="section-label">${escapeHtml(hexagram.method_label ?? "卦象")}</div>
        <div class="quote">
          <strong>${escapeHtml(hexagram.main_hexagram.name)}</strong>
          <span class="muted"> · ${escapeHtml(hexagram.main_hexagram.symbol)}</span>
          <div class="muted" style="margin-top:8px">${escapeHtml(hexagram.main_hexagram.description)}</div>
          <div style="margin-top:12px" class="pill-row">
            <span class="tag">变卦：${escapeHtml(hexagram.changed_hexagram?.name ?? "无")}</span>
            <span class="tag">动爻：${escapeHtml((hexagram.moving_lines?.join(" / ") ?? String(hexagram.moving_line ?? "无")))}</span>
          </div>
        </div>
        <div style="margin-top:14px">${linesMarkup}</div>
      </div>` : ""}
      ${observation ? `
      <div class="card">
        <h2>图片观察</h2>
        <div class="value">${escapeHtml(observation.summary ?? "已完成图片观察。")}</div>
        ${highlightsMarkup ? `<div style="margin-top:12px" class="pill-row">${highlightsMarkup}</div>` : ""}
        ${cautionsMarkup ? `<div style="margin-top:14px"><div class="section-label">拍摄说明</div><ul class="bullet-list">${cautionsMarkup}</ul></div>` : ""}
      </div>` : ""}
      <div class="card">
        <h2>详细解读</h2>
        <div class="value">${readingParagraphs}</div>
      </div>
      <div class="card">
        <h2>追问建议</h2>
        <div class="pill-row">${followupsMarkup}</div>
      </div>
      <p class="footer">本报告仅供文化娱乐与自我反思，不替代法律、医疗、投资、心理危机处置等专业意见。</p>
    </div>
  </body>
  </html>`;
  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `呱呱算卦报告-${session?.id ?? "session"}.html`;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function escapeHtml(input: string) {
  return input
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function HistoryPage() {
  const navigate = useNavigate();
  const sessions = useChatStore((state) => state.sessions);
  const loadSessions = useChatStore((state) => state.loadSessions);
  const resetConversation = useChatStore((state) => state.resetConversation);

  useEffect(() => {
    void loadSessions();
  }, [loadSessions]);

  return (
    <PageFrame>
      <div className="mx-auto flex min-h-screen w-full max-w-[1080px] flex-col px-4 py-5 md:px-6 lg:px-8 lg:py-8">
        <TopBar
          left={
            <button
              type="button"
              onClick={() => navigate("/")}
              className="inline-flex items-center gap-2 rounded-full border border-[rgba(255,255,255,0.08)] bg-[rgba(255,255,255,0.03)] px-4 py-2 text-sm text-[var(--tx-1)]"
            >
              <ArrowLeft className="h-4 w-4" />
              返回首页
            </button>
          }
          right={
            <button
              type="button"
              onClick={() => {
                resetConversation("general");
                navigate("/consult/general");
              }}
              className="gold-button inline-flex items-center gap-2"
            >
              <Sparkles className="h-4 w-4" />
              新问一卦
            </button>
          }
        />

        <section className="mt-8 rounded-[36px] border border-[rgba(255,255,255,0.08)] bg-[linear-gradient(180deg,_rgba(18,23,33,0.96),_rgba(10,13,20,0.95))] p-6 md:p-8">
          <p className="text-xs uppercase tracking-[0.32em] text-[var(--tx-2)]">历史回看</p>
          <h1 className="mt-3 font-serif text-4xl text-[var(--tx-0)] md:text-5xl">回到原来的问题里</h1>
          <p className="mt-4 max-w-[36rem] text-sm leading-7 text-[var(--tx-1)]">
            所有追问都会继续挂在原会话上。点开任何一次结果，都可以直接接着问。
          </p>
          <div className="mt-8 grid gap-4">
            {sessions.map((session) => (
              <button
                key={session.id}
                type="button"
                onClick={() => navigate(`/reading/${session.id}`, { state: { forceReload: true } })}
                className="rounded-[28px] border border-[rgba(255,255,255,0.08)] bg-[rgba(255,255,255,0.03)] px-5 py-5 text-left transition hover:border-[rgba(232,192,96,0.22)]"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full border border-[rgba(232,192,96,0.18)] px-3 py-1 text-xs text-[var(--ac-gold-light)]">
                        {getModeMeta((session.mode as IntakeMode) || "general").label}
                      </span>
                      <span className="text-xs text-[var(--tx-3)]">
                        {new Date(session.updated_at).toLocaleString()}
                      </span>
                    </div>
                    <h2 className="mt-3 font-serif text-2xl text-[var(--tx-0)]">{session.question}</h2>
                    <p className="mt-3 line-clamp-2 text-sm leading-7 text-[var(--tx-1)]">
                      {session.reading_summary ?? "进入查看并继续追问"}
                    </p>
                  </div>
                  <ChevronRight className="mt-1 h-5 w-5 shrink-0 text-[var(--ac-gold-light)]" />
                </div>
              </button>
            ))}
            {!sessions.length ? (
              <div className="rounded-[28px] border border-dashed border-[rgba(255,255,255,0.1)] px-5 py-10 text-center text-sm text-[var(--tx-2)]">
                还没有历史记录。
              </div>
            ) : null}
          </div>
        </section>
      </div>
    </PageFrame>
  );
}

function PageFrame({ children }: { children: ReactNode }) {
  return <main className="relative isolate min-h-screen">{children}</main>;
}

function TopBar({
  left,
  right,
}: {
  left?: ReactNode;
  right?: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div>{left}</div>
      <div>{right}</div>
    </div>
  );
}

function BrandMark() {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[rgba(232,192,96,0.18)] bg-[rgba(232,192,96,0.06)]">
        <MoonStar className="h-5 w-5 text-[var(--ac-gold-light)]" />
      </div>
      <div>
        <p className="font-serif text-2xl text-[var(--tx-0)]">呱呱</p>
        <p className="text-xs tracking-[0.22em] text-[var(--tx-3)]">GUAGUA ORACLE</p>
      </div>
    </div>
  );
}

function OptionPicker({
  title,
  value,
  options,
  onSelect,
}: {
  title: string;
  value: string;
  options: Array<{ key: string; label: string }>;
  onSelect: (key: string) => void;
}) {
  return (
    <div>
      <p className="text-xs uppercase tracking-[0.24em] text-[var(--tx-2)]">{title}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {options.map((option) => (
          <button
            key={option.key}
            type="button"
            onClick={() => onSelect(option.key)}
            className={`rounded-full px-3 py-2 text-sm transition ${
              value === option.key
                ? "border border-[rgba(232,192,96,0.28)] bg-[rgba(232,192,96,0.08)] text-[var(--tx-0)]"
                : "border border-[rgba(255,255,255,0.06)] bg-[rgba(255,255,255,0.03)] text-[var(--tx-2)]"
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function FieldEditor({
  field,
  value,
  onChange,
}: {
  field: IntakeField;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block">
      <div className="mb-2 flex items-center gap-2">
        <span className="text-sm font-medium text-[var(--tx-0)]">{field.label}</span>
        {field.required ? (
          <span className="rounded-full bg-[rgba(232,192,96,0.1)] px-2 py-0.5 text-[10px] uppercase tracking-[0.2em] text-[var(--ac-gold-light)]">
            必填
          </span>
        ) : null}
      </div>
      {field.input === "select" ? (
        <select
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="w-full rounded-[24px] border border-[rgba(255,255,255,0.08)] bg-[rgba(255,255,255,0.03)] px-4 py-3 text-sm text-[var(--tx-0)] outline-none"
        >
          <option value="">请选择</option>
          {field.options?.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      ) : field.input === "textarea" ? (
        <textarea
          rows={5}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={field.placeholder}
          className="w-full rounded-[24px] border border-[rgba(255,255,255,0.08)] bg-[rgba(255,255,255,0.03)] px-4 py-4 text-sm leading-7 text-[var(--tx-0)] outline-none placeholder:text-[var(--tx-3)]"
        />
      ) : (
        <input
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={field.placeholder}
          className="w-full rounded-[24px] border border-[rgba(255,255,255,0.08)] bg-[rgba(255,255,255,0.03)] px-4 py-3 text-sm text-[var(--tx-0)] outline-none placeholder:text-[var(--tx-3)]"
        />
      )}
      {field.helper ? <p className="mt-2 text-xs text-[var(--tx-2)]">{field.helper}</p> : null}
    </label>
  );
}

function ImageUploader({
  slotLabel,
  tip,
  required,
  attachments,
  onUpload,
  onRemove,
}: {
  slotLabel: string;
  tip: string;
  required?: boolean;
  attachments: Array<{ id: string; original_name: string; thumbnail_url: string }>;
  onUpload: (file: File) => Promise<void>;
  onRemove: (attachmentId: string) => Promise<void>;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <div className="rounded-[26px] border border-[rgba(255,255,255,0.08)] bg-[rgba(255,255,255,0.03)] p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-medium text-[var(--tx-0)]">{slotLabel}</p>
          <p className="mt-2 text-sm leading-6 text-[var(--tx-2)]">{tip}</p>
        </div>
        {required ? (
          <span className="rounded-full bg-[rgba(232,192,96,0.1)] px-2 py-1 text-[10px] uppercase tracking-[0.2em] text-[var(--ac-gold-light)]">
            必需
          </span>
        ) : null}
      </div>

      <div className="mt-4 grid gap-3">
        {attachments.map((attachment) => (
          <div key={attachment.id} className="relative overflow-hidden rounded-[22px] border border-[rgba(255,255,255,0.08)]">
            <img
              src={withApiBase(attachment.thumbnail_url)}
              alt={attachment.original_name}
              className="h-40 w-full object-cover"
            />
            <div className="flex items-center justify-between bg-[rgba(9,11,16,0.92)] px-3 py-3">
              <p className="truncate text-sm text-[var(--tx-1)]">{attachment.original_name}</p>
              <button
                type="button"
                onClick={async () => onRemove(attachment.id)}
                className="rounded-full border border-[rgba(255,255,255,0.08)] p-2 text-[var(--tx-2)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}

        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={async (event) => {
            const file = event.target.files?.[0];
            if (!file) {
              return;
            }
            setBusy(true);
            try {
              await onUpload(file);
            } finally {
              setBusy(false);
              event.target.value = "";
            }
          }}
        />
        <button
          type="button"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
          className="flex min-h-[132px] items-center justify-center rounded-[22px] border border-dashed border-[rgba(232,192,96,0.18)] bg-[rgba(232,192,96,0.04)] px-4 py-4 text-sm text-[var(--tx-1)] transition hover:border-[rgba(232,192,96,0.32)] disabled:opacity-60"
        >
          <span className="inline-flex items-center gap-2">
            {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            {busy ? "上传中..." : "上传图片"}
          </span>
        </button>
      </div>
    </div>
  );
}

function ObservationCard({ observation }: { observation: ObservationPayload }) {
  return (
    <section className="rounded-[32px] border border-[rgba(232,192,96,0.18)] bg-[rgba(232,192,96,0.05)] p-5">
      <p className="text-xs uppercase tracking-[0.28em] text-[var(--ac-gold-light)]">图片观察</p>
      <h3 className="mt-2 font-serif text-3xl">先观其象</h3>
      <p className="mt-4 text-sm leading-7 text-[var(--tx-1)]">{observation.summary ?? "已记录可见观察。"}</p>
      {!!observation.highlights?.length && (
        <div className="mt-4 flex flex-wrap gap-2">
          {observation.highlights.map((item) => (
            <span
              key={item}
              className="rounded-full border border-[rgba(232,192,96,0.18)] px-3 py-2 text-sm text-[var(--tx-1)]"
            >
              {item}
            </span>
          ))}
        </div>
      )}
      {!!observation.cautions?.length && (
        <div className="mt-4 rounded-[22px] bg-[rgba(255,255,255,0.03)] px-4 py-3 text-sm leading-7 text-[var(--tx-2)]">
          说明：{observation.cautions.join("；")}
        </div>
      )}
    </section>
  );
}

function AttachmentStrip({
  attachments,
}: {
  attachments: Array<{ id: string; original_name: string; thumbnail_url: string }>;
}) {
  return (
    <section className="rounded-[32px] border border-[rgba(255,255,255,0.08)] bg-[rgba(13,17,24,0.92)] p-5">
      <p className="text-xs uppercase tracking-[0.28em] text-[var(--tx-2)]">图片资料</p>
      <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3">
        {attachments.map((attachment) => (
          <a
            key={attachment.id}
            href={withApiBase(attachment.thumbnail_url)}
            target="_blank"
            rel="noreferrer"
            className="overflow-hidden rounded-[22px] border border-[rgba(255,255,255,0.08)]"
          >
            <img
              src={withApiBase(attachment.thumbnail_url)}
              alt={attachment.original_name}
              className="h-28 w-full object-cover"
            />
          </a>
        ))}
      </div>
    </section>
  );
}

function useReadAloud(text: string, enabled: boolean) {
  useEffect(() => {
    if (!enabled || !text || typeof window === "undefined" || !("speechSynthesis" in window)) {
      return;
    }
    const utterance = new SpeechSynthesisUtterance(text.replace(/[#*`>-]/g, " "));
    utterance.lang = "zh-CN";
    utterance.rate = 1;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
    return () => {
      window.speechSynthesis.cancel();
    };
  }, [enabled, text]);
}
