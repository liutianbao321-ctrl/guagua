export type MasterKey = "tiekou" | "wenhe" | "xueshu";
export type MethodKey = "auto" | "liuyao" | "meihua";
export type IntakeMode =
  | "general"
  | "love"
  | "career"
  | "wealth"
  | "home"
  | "palm"
  | "face";

export interface ActivityLog {
  id: string;
  stage: string;
  title: string;
  detail: string;
  status: "running" | "done" | "error";
}

export interface IntakeField {
  key: keyof IntakeDraft;
  label: string;
  placeholder?: string;
  input?: "textarea" | "text" | "select";
  options?: string[];
  required?: boolean;
  helper?: string;
}

export interface IntakeStep {
  id: string;
  title: string;
  description: string;
  fields: IntakeField[];
}

export interface IntakeDraft {
  fullName: string;
  gender: string;
  birthDate: string;
  birthHour: string;
  birthCalendar: string;
  location: string;
  question: string;
  concern: string;
  timeframe: string;
  background: string;
  relationshipStatus: string;
  targetPerson: string;
  targetBirth: string;
  careerStage: string;
  industry: string;
  moneyFocus: string;
  amountRange: string;
  houseType: string;
  houseOrientation: string;
  roomLayout: string;
  furnishingIssue: string;
  homeGoal: string;
  palmHand: string;
  palmFocus: string;
  palmFeatures: string;
  palmPhotoNote: string;
  faceFocus: string;
  faceFeatures: string;
  facePhotoNote: string;
}

export interface IntakeChecklistItem {
  label: string;
  value: string;
  done: boolean;
  required?: boolean;
}

export interface HexagramPayload {
  question: string;
  method: string;
  method_label: string;
  generated_at: string;
  summary: string;
  moving_lines?: number[];
  moving_line?: number;
  line_meta?: Array<{
    position: number;
    label: string;
    rendered: string;
    liu_qin: string;
    liu_shen: string;
    is_moving: boolean;
  }>;
  main_hexagram: {
    id: number;
    name: string;
    symbol: string;
    upper: string;
    lower: string;
    palace: string;
    description: string;
  };
  changed_hexagram?: {
    id: number;
    name: string;
    symbol: string;
    upper: string;
    lower: string;
    palace: string;
    description: string;
  };
  body_trigram?: {
    name: string;
    symbol: string;
    nature: string;
    element: string;
  };
  use_trigram?: {
    name: string;
    symbol: string;
    nature: string;
    element: string;
  };
}

export interface ObservationPayload {
  summary?: string;
  highlights?: string[];
  cautions?: string[];
  structured?: Record<string, string>;
}

export interface AttachmentSummary {
  id: string;
  session_id: string | null;
  kind: string;
  original_name: string;
  mime_type: string;
  file_size: number;
  metadata_json?: Record<string, unknown> | null;
  observation?: ObservationPayload | null;
  created_at: string;
  thumbnail_url: string;
  file_url: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  createdAt: string;
  hexagram?: HexagramPayload;
  followups?: string[];
}

export interface SessionSummary {
  id: string;
  title: string | null;
  question: string;
  method: string;
  master: string;
  mode?: IntakeMode;
  intake?: Partial<IntakeDraft> | null;
  attachment_ids?: string[] | null;
  observation?: ObservationPayload | null;
  reading_summary: string | null;
  created_at: string;
  updated_at: string;
  hexagram: HexagramPayload | null;
}

export interface SessionDetail extends SessionSummary {
  messages: Array<{
    role: "user" | "assistant";
    content: string;
    created_at: string;
  }>;
  attachments: AttachmentSummary[];
}

export interface PendingConsultation {
  mode: IntakeMode;
  message: string;
  master: MasterKey;
  method: MethodKey;
  intake: Partial<IntakeDraft>;
  context: Record<string, string>;
  attachmentIds: string[];
}
