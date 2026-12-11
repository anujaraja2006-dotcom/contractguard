export interface AskAiLanguageOption {
  id: string; // Sent to backend ('Auto', 'English', 'Tamil', etc.)
  label: string;
  nativeLabel: string;
  speechCode: string; // BCP-47 for Web Speech API
  isRTL?: boolean;
}

export const ASK_AI_LANGUAGES: AskAiLanguageOption[] = [
  { id: 'Auto', label: 'Auto-Detect', nativeLabel: 'Auto', speechCode: 'en-IN' },
  { id: 'English', label: 'English', nativeLabel: 'English', speechCode: 'en-US' },
  { id: 'Tamil', label: 'Tamil', nativeLabel: 'தமிழ்', speechCode: 'ta-IN' },
  { id: 'Hindi', label: 'Hindi', nativeLabel: 'हिन्दी', speechCode: 'hi-IN' },
  { id: 'Telugu', label: 'Telugu', nativeLabel: 'తెలుగు', speechCode: 'te-IN' },
  { id: 'Malayalam', label: 'Malayalam', nativeLabel: 'മലയാളം', speechCode: 'ml-IN' },
  { id: 'Kannada', label: 'Kannada', nativeLabel: 'ಕನ್ನಡ', speechCode: 'kn-IN' },
  { id: 'French', label: 'French', nativeLabel: 'Français', speechCode: 'fr-FR' },
  { id: 'German', label: 'German', nativeLabel: 'Deutsch', speechCode: 'de-DE' },
  { id: 'Spanish', label: 'Spanish', nativeLabel: 'Español', speechCode: 'es-ES' },
  { id: 'Arabic', label: 'Arabic', nativeLabel: 'العربية', speechCode: 'ar-SA', isRTL: true },
  { id: 'Chinese', label: 'Chinese', nativeLabel: '中文', speechCode: 'zh-CN' },
  { id: 'Japanese', label: 'Japanese', nativeLabel: '日本語', speechCode: 'ja-JP' },
];

export interface AskAiAttachment {
  id: string;
  fileName: string;
  fileExt: string;
  mimeType: string;
  fileSize: number;
  isImage: boolean;
  previewDataUrl?: string;
}

export interface PendingUploadItem {
  tempId: string;
  fileName: string;
  fileExt: string;
  fileSize: number;
  isImage: boolean;
  previewDataUrl?: string;
  progress: number; // 0-100
  status: 'uploading' | 'ready' | 'error';
  error?: string;
  uploaded?: AskAiAttachment;
}

export interface AskAiConversation {
  id: string;
  title: string;
  language: string;
  shareToken: string | null;
  isShared: boolean;
  createdAt: string;
  updatedAt: string;
  messageCount?: number;
  lastMessagePreview?: string;
}

export interface AskAiMessage {
  id: string;
  conversationId: string;
  role: 'user' | 'model';
  content: string;
  attachments: AskAiAttachment[];
  citedContractIds: string[];
  toolsUsed: string[];
  createdAt: string;
  isStreaming?: boolean;
  isError?: boolean;
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatMessageTimestamp(iso: string): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export const SUPPORTED_FILE_EXTENSIONS = [
  'pdf',
  'doc',
  'docx',
  'txt',
  'csv',
  'xls',
  'xlsx',
  'jpg',
  'jpeg',
  'png',
] as const;

export const MAX_UPLOAD_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB
