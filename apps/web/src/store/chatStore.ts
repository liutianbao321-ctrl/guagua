import { create } from "zustand";
import { startTransition } from "react";

import {
  fetchSession,
  fetchSessions,
  postChatStream,
  removeAttachment,
  uploadAttachment,
} from "../lib/api";
import {
  buildContextPayload,
  buildQuestionFromDraft,
  buildRawIntakePayload,
  emptyIntakeDraft,
  restoreIntakeDraft,
} from "../lib/intake";
import { parseSseStream } from "../lib/sse";
import type {
  ActivityLog,
  AttachmentSummary,
  ChatMessage,
  HexagramPayload,
  IntakeDraft,
  IntakeMode,
  MasterKey,
  MethodKey,
  ObservationPayload,
  PendingConsultation,
  SessionSummary,
} from "../types";

const uid = () => Math.random().toString(36).slice(2);

interface ChatState {
  sessionId: string | null;
  sessions: SessionSummary[];
  messages: ChatMessage[];
  activityLogs: ActivityLog[];
  attachments: AttachmentSummary[];
  currentHexagram: HexagramPayload | null;
  observation: ObservationPayload | null;
  master: MasterKey;
  method: MethodKey;
  intakeMode: IntakeMode;
  intakeDraft: IntakeDraft;
  pendingConsultation: PendingConsultation | null;
  loading: boolean;
  loadingHistory: boolean;
  error: string | null;
  voiceEnabled: boolean;
  openingDone: boolean;
  currentAbortController: AbortController | null;
  setMaster: (master: MasterKey) => void;
  setMethod: (method: MethodKey) => void;
  setIntakeMode: (mode: IntakeMode) => void;
  updateIntakeField: (field: keyof IntakeDraft, value: string) => void;
  setVoiceEnabled: (enabled: boolean) => void;
  clearError: () => void;
  completeOpening: () => void;
  loadSessions: () => Promise<void>;
  loadSessionDetail: (sessionId: string) => Promise<void>;
  uploadIntakeAttachment: (file: File, kind: string) => Promise<void>;
  removeIntakeAttachment: (attachmentId: string) => Promise<void>;
  prepareConsultation: () => PendingConsultation | null;
  sendPreparedConsultation: () => Promise<string | null>;
  sendFollowup: (message: string) => Promise<void>;
  stopMessage: () => void;
  hydrateFromSession: (sessionId: string) => Promise<void>;
  resetConversation: (mode?: IntakeMode) => void;
}

export const useChatStore = create<ChatState>((set, get) => ({
  sessionId: null,
  sessions: [],
  messages: [],
  activityLogs: [],
  attachments: [],
  currentHexagram: null,
  observation: null,
  master: "tiekou",
  method: "auto",
  intakeMode: "general",
  intakeDraft: { ...emptyIntakeDraft },
  pendingConsultation: null,
  loading: false,
  loadingHistory: false,
  error: null,
  voiceEnabled: false,
  openingDone: false,
  currentAbortController: null,
  setMaster: (master) => set({ master }),
  setMethod: (method) => set({ method }),
  setIntakeMode: (mode) => set({ intakeMode: mode }),
  updateIntakeField: (field, value) =>
    set((current) => ({
      intakeDraft: {
        ...current.intakeDraft,
        [field]: value,
      },
    })),
  setVoiceEnabled: (enabled) => set({ voiceEnabled: enabled }),
  clearError: () => set({ error: null }),
  completeOpening: () => set({ openingDone: true }),
  loadSessions: async () => {
    const sessions = await fetchSessions();
    set({ sessions });
  },
  loadSessionDetail: async (sessionId) => {
    set({ loadingHistory: true, error: null });
    try {
      const detail = await fetchSession(sessionId);
      startTransition(() => {
        set({
          sessionId: detail.id,
          currentHexagram: detail.hexagram,
          observation: detail.observation ?? null,
          attachments: detail.attachments,
          master: (detail.master as MasterKey) || "tiekou",
          method: (detail.method as MethodKey) || "auto",
          intakeMode: detail.mode || "general",
          intakeDraft: restoreIntakeDraft(detail.intake),
          messages: detail.messages.map((message, index) => ({
            id: `${detail.id}-${index}`,
            role: message.role,
            content: message.content,
            createdAt: message.created_at,
            hexagram:
              message.role === "assistant" && index === 1 ? detail.hexagram ?? undefined : undefined,
          })),
          activityLogs: [],
          pendingConsultation: null,
        });
      });
    } catch (error) {
      set({ error: error instanceof Error ? error.message : "历史加载失败" });
    } finally {
      set({ loadingHistory: false });
    }
  },
  uploadIntakeAttachment: async (file, kind) => {
    const sessionId = get().sessionId;
    const attachment = await uploadAttachment({ file, kind, sessionId });
    set((current) => ({
      attachments: [...current.attachments, attachment],
    }));
  },
  removeIntakeAttachment: async (attachmentId) => {
    await removeAttachment(attachmentId);
    set((current) => ({
      attachments: current.attachments.filter((item) => item.id !== attachmentId),
    }));
  },
  prepareConsultation: () => {
    const state = get();
    const message = buildQuestionFromDraft(state.intakeMode, state.intakeDraft);
    if (!message.trim()) {
      set({ error: "请先填写你最想问的问题。" });
      return null;
    }
    const pending = {
      mode: state.intakeMode,
      message,
      master: state.master,
      method: state.method,
      intake: buildRawIntakePayload(state.intakeDraft),
      context: buildContextPayload(state.intakeMode, state.intakeDraft),
      attachmentIds: state.attachments.map((item) => item.id),
    } satisfies PendingConsultation;
    set({ pendingConsultation: pending, error: null, messages: [], activityLogs: [] });
    return pending;
  },
  sendPreparedConsultation: async () => {
    const pending = get().pendingConsultation;
    if (!pending || get().loading) {
      return get().sessionId;
    }
    return runStream({
      sessionId: null,
      pending,
      resetMessages: true,
    });
  },
  sendFollowup: async (message) => {
    const trimmed = message.trim();
    if (!trimmed) {
      return;
    }
    const state = get();
    const pending: PendingConsultation = {
      mode: state.intakeMode,
      message: trimmed,
      master: state.master,
      method: state.method,
      intake: buildRawIntakePayload(state.intakeDraft),
      context: buildContextPayload(state.intakeMode, state.intakeDraft),
      attachmentIds: state.attachments.map((item) => item.id),
    };
    await runStream({
      sessionId: state.sessionId,
      pending,
      resetMessages: false,
    });
  },
  stopMessage: () => {
    get().currentAbortController?.abort();
  },
  hydrateFromSession: async (sessionId) => {
    await get().loadSessionDetail(sessionId);
  },
  resetConversation: (mode = "general") =>
    set({
      sessionId: null,
      messages: [],
      currentHexagram: null,
      observation: null,
      attachments: [],
      activityLogs: [],
      error: null,
      intakeMode: mode,
      intakeDraft: { ...emptyIntakeDraft },
      pendingConsultation: null,
      currentAbortController: null,
    }),
}));

async function runStream(input: {
  sessionId: string | null;
  pending: PendingConsultation;
  resetMessages: boolean;
}): Promise<string | null> {
  const assistantId = uid();
  const controller = new AbortController();
  const userMessage: ChatMessage = {
    id: uid(),
    role: "user",
    content: input.pending.message,
    createdAt: new Date().toISOString(),
  };

  useChatStore.setState((current) => ({
    loading: true,
    error: null,
    currentAbortController: controller,
    messages: input.resetMessages
      ? [
          userMessage,
          {
            id: assistantId,
            role: "assistant",
            content: "",
            createdAt: new Date().toISOString(),
          },
        ]
      : [
          ...current.messages,
          userMessage,
          {
            id: assistantId,
            role: "assistant",
            content: "",
            createdAt: new Date().toISOString(),
          },
        ],
    activityLogs: [],
  }));

  try {
    const response = await postChatStream({
      sessionId: input.sessionId,
      message: input.pending.message,
      master: input.pending.master,
      method: input.pending.method,
      mode: input.pending.mode,
      context: input.pending.context,
      intake: input.pending.intake,
      attachmentIds: input.pending.attachmentIds,
      signal: controller.signal,
    });

    if (!response.ok || !response.body) {
      throw new Error("流式请求失败");
    }

    let followups: string[] = [];
    let streamCompleted = false;
    let resolvedSessionId: string | null = input.sessionId;
    for await (const event of parseSseStream(response.body)) {
      const payload = JSON.parse(event.data);
      if (event.event === "meta") {
        resolvedSessionId = payload.session_id;
        useChatStore.setState({
          sessionId: payload.session_id,
          observation: payload.observation ?? useChatStore.getState().observation,
        });
      }
      if (event.event === "activity") {
        useChatStore.setState((current) => ({
          activityLogs: [...current.activityLogs, payload as ActivityLog].slice(-18),
        }));
      }
      if (event.event === "observation") {
        useChatStore.setState({ observation: payload as ObservationPayload });
      }
      if (event.event === "hexagram") {
        const hexagram = payload as HexagramPayload;
        useChatStore.setState((current) => ({
          currentHexagram: hexagram,
          messages: current.messages.map((entry) =>
            entry.id === assistantId ? { ...entry, hexagram } : entry,
          ),
        }));
      }
      if (event.event === "token") {
        useChatStore.setState((current) => ({
          messages: current.messages.map((entry) =>
            entry.id === assistantId
              ? { ...entry, content: `${entry.content}${payload.text}` }
              : entry,
          ),
        }));
      }
      if (event.event === "followups") {
        followups = payload.items ?? [];
      }
      if (event.event === "done") {
        streamCompleted = true;
        useChatStore.setState((current) => ({
          messages: current.messages.map((entry) =>
            entry.id === assistantId ? { ...entry, followups } : entry,
          ),
          pendingConsultation: null,
        }));
      }
    }

    // The server persists before emitting the final SSE event. If a proxy or
    // browser drops only the tail of the stream, recover from the durable
    // session instead of turning a saved reading into a failure screen.
    if (!streamCompleted && resolvedSessionId) {
      try {
        const detail = await fetchSession(resolvedSessionId);
        const hasSavedReading = Boolean(
          detail.reading_summary || detail.messages.some((message) => message.role === "assistant"),
        );
        if (hasSavedReading) {
          streamCompleted = true;
          useChatStore.setState((current) => ({
            pendingConsultation: null,
            currentHexagram: detail.hexagram ?? current.currentHexagram,
            observation: detail.observation ?? current.observation,
            attachments: detail.attachments,
          }));
        }
      } catch {
        // The session may still be committing. Keep the original interruption
        // error if its durable snapshot cannot be read yet.
      }
    }

    if (!streamCompleted) {
      throw new Error("网络连接中断，本轮解读没有完成，请重试。");
    }

    // History refresh is secondary to the current reading. A transient list
    // request failure must not replace an already successful result.
    try {
      await useChatStore.getState().loadSessions();
    } catch {
      // The next home/history visit will retry loading the list.
    }
    if (resolvedSessionId) {
      try {
        const detail = await fetchSession(resolvedSessionId);
        useChatStore.setState({
          attachments: detail.attachments,
          observation: detail.observation ?? useChatStore.getState().observation,
          currentHexagram: detail.hexagram ?? useChatStore.getState().currentHexagram,
        });
      } catch {
        // The stream already delivered the current result; detail hydration is
        // best effort and should not send the user to an error screen.
      }
    }
    return resolvedSessionId;
  } catch (error) {
    const stopped = error instanceof Error && error.name === "AbortError";
    useChatStore.setState((current) => ({
      error: stopped
        ? null
        : error instanceof TypeError
          ? "网络连接失败，请确认后端服务正在运行后重试。"
          : error instanceof Error
            ? error.message
            : "发送失败",
      activityLogs: [
        ...current.activityLogs,
        {
          id: uid(),
          stage: stopped ? "anchor" : "error",
          title: stopped ? "已停止本轮解读" : "本轮中断",
          detail: stopped
            ? "当前流式输出已停止，已生成的内容会保留。"
            : "起卦或流式解读未能完成，请稍后重试。",
          status: stopped ? "done" : "error",
        },
      ],
      messages: current.messages.map((entry) =>
        entry.id === assistantId
          ? {
              ...entry,
              content: stopped
                ? entry.content || "本轮解读已手动停止。"
                : "这次解读没有顺利完成，请稍后再试。",
            }
          : entry,
      ),
    }));
    return null;
  } finally {
    useChatStore.setState({
      loading: false,
      currentAbortController: null,
    });
  }
}
