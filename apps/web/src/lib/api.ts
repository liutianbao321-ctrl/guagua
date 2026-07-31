import type {
  AttachmentSummary,
  IntakeDraft,
  MethodKey,
  SessionDetail,
  SessionSummary,
} from "../types";

const API_BASE = (
  import.meta.env.VITE_API_BASE_URL ??
  ""
).replace(/\/$/, "");

export const withApiBase = (path: string) =>
  path.startsWith("http") ? path : `${API_BASE}${path}`;

export async function fetchSessions(): Promise<SessionSummary[]> {
  const response = await fetch(`${API_BASE}/api/sessions`);
  if (!response.ok) {
    throw new Error("加载历史失败");
  }
  return response.json();
}

export async function fetchSession(sessionId: string): Promise<SessionDetail> {
  const response = await fetch(`${API_BASE}/api/sessions/${sessionId}`);
  if (!response.ok) {
    throw new Error("加载会话详情失败");
  }
  return response.json();
}

export async function uploadAttachment(input: {
  file: File;
  kind: string;
  sessionId?: string | null;
}): Promise<AttachmentSummary> {
  const formData = new FormData();
  formData.append("file", input.file);
  formData.append("kind", input.kind);
  if (input.sessionId) {
    formData.append("session_id", input.sessionId);
  }
  const response = await fetch(`${API_BASE}/api/attachments`, {
    method: "POST",
    body: formData,
  });
  if (!response.ok) {
    throw new Error("图片上传失败");
  }
  return response.json();
}

export async function removeAttachment(attachmentId: string): Promise<void> {
  const response = await fetch(`${API_BASE}/api/attachments/${attachmentId}`, {
    method: "DELETE",
  });
  if (!response.ok) {
    throw new Error("删除图片失败");
  }
}

export async function postChatStream(input: {
  sessionId?: string | null;
  message: string;
  master: string;
  method: MethodKey;
  mode: string;
  context?: Record<string, string>;
  intake?: Partial<IntakeDraft>;
  attachmentIds?: string[];
  signal?: AbortSignal;
}): Promise<Response> {
  const body = JSON.stringify({
    session_id: input.sessionId ?? undefined,
    message: input.message,
    master: input.master,
    method: input.method,
    mode: input.mode,
    context: input.context,
    intake: input.intake,
    attachment_ids: input.attachmentIds,
  });

  let lastError: unknown;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      return await fetch(`${API_BASE}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: input.signal,
        body,
      });
    } catch (error) {
      lastError = error;
      if (input.signal?.aborted || attempt === 4) {
        throw error;
      }
      await new Promise((resolve) => window.setTimeout(resolve, 700 * (attempt + 1)));
    }
  }
  throw lastError instanceof Error ? lastError : new Error("网络连接失败");
}
