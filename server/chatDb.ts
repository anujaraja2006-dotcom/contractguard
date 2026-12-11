import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const DATA_DIR = path.resolve(process.cwd(), 'data');
export const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');
const DB_PATH = path.resolve(DATA_DIR, 'contractguard_askai.db');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

db.exec(`
  CREATE TABLE IF NOT EXISTS conversations (
    id TEXT PRIMARY KEY,
    owner_key TEXT NOT NULL,
    title TEXT NOT NULL DEFAULT 'New Conversation',
    language TEXT NOT NULL DEFAULT 'Auto',
    share_token TEXT UNIQUE,
    is_shared INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_conversations_owner_updated
    ON conversations(owner_key, updated_at DESC);

  CREATE TABLE IF NOT EXISTS messages (
    id TEXT PRIMARY KEY,
    conversation_id TEXT NOT NULL,
    owner_key TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('user', 'model')),
    content TEXT NOT NULL,
    attachments_json TEXT NOT NULL DEFAULT '[]',
    cited_contract_ids_json TEXT NOT NULL DEFAULT '[]',
    tools_used_json TEXT NOT NULL DEFAULT '[]',
    created_at TEXT NOT NULL,
    FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_messages_conversation_created
    ON messages(conversation_id, created_at ASC);

  CREATE TABLE IF NOT EXISTS uploaded_files (
    id TEXT PRIMARY KEY,
    owner_key TEXT NOT NULL,
    conversation_id TEXT,
    file_name TEXT NOT NULL,
    file_ext TEXT NOT NULL,
    mime_type TEXT NOT NULL,
    file_size INTEGER NOT NULL,
    is_image INTEGER NOT NULL DEFAULT 0,
    extracted_text TEXT NOT NULL DEFAULT '',
    storage_rel_name TEXT NOT NULL,
    preview_data_url TEXT,
    created_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_uploaded_files_owner
    ON uploaded_files(owner_key, created_at DESC);
`);

export interface StoredAttachmentMeta {
  id: string;
  fileName: string;
  fileExt: string;
  mimeType: string;
  fileSize: number;
  isImage: boolean;
  previewDataUrl?: string;
}

export interface ConversationRecord {
  id: string;
  ownerKey: string;
  title: string;
  language: string;
  shareToken: string | null;
  isShared: boolean;
  createdAt: string;
  updatedAt: string;
  messageCount?: number;
  lastMessagePreview?: string;
}

export interface MessageRecord {
  id: string;
  conversationId: string;
  role: 'user' | 'model';
  content: string;
  attachments: StoredAttachmentMeta[];
  citedContractIds: string[];
  toolsUsed: string[];
  createdAt: string;
}

export interface StoredFileRecord {
  id: string;
  ownerKey: string;
  conversationId: string | null;
  fileName: string;
  fileExt: string;
  mimeType: string;
  fileSize: number;
  isImage: boolean;
  extractedText: string;
  storageRelName: string;
  previewDataUrl: string | null;
  createdAt: string;
}

function safeJsonParse<T>(raw: unknown, fallback: T): T {
  if (typeof raw !== 'string') return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function resolveConfinedUploadPath(relName: string): string {
  const safeBase = path.basename(relName);
  const resolved = path.resolve(UPLOADS_DIR, safeBase);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
    throw new Error('Invalid upload storage path.');
  }
  return resolved;
}

export function saveBinaryUpload(safeExt: string, buffer: Buffer): string {
  const cleanExt = safeExt.replace(/[^a-z0-9]/gi, '').toLowerCase() || 'bin';
  const relName = `${crypto.randomUUID()}.${cleanExt}`;
  const fullPath = resolveConfinedUploadPath(relName);
  fs.writeFileSync(fullPath, buffer);
  return relName;
}

export function readBinaryUpload(relName: string): Buffer | null {
  try {
    const fullPath = resolveConfinedUploadPath(relName);
    if (!fs.existsSync(fullPath)) return null;
    return fs.readFileSync(fullPath);
  } catch {
    return null;
  }
}

export function removeBinaryUpload(relName: string): void {
  try {
    const fullPath = resolveConfinedUploadPath(relName);
    if (fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath);
    }
  } catch {
    // ignore cleanup failures
  }
}

// ============================================================================
// CONVERSATION QUERIES (Parameterized & Strictly Owner-Scoped)
// ============================================================================

export function listConversations(ownerKey: string, search?: string): ConversationRecord[] {
  const q = (search || '').trim();
  let rows: any[];

  if (q) {
    const like = `%${q}%`;
    const stmt = db.prepare(`
      SELECT
        c.id, c.owner_key, c.title, c.language, c.share_token, c.is_shared, c.created_at, c.updated_at,
        (SELECT COUNT(*) FROM messages m WHERE m.conversation_id = c.id) AS message_count,
        (SELECT m2.content FROM messages m2 WHERE m2.conversation_id = c.id ORDER BY m2.created_at DESC LIMIT 1) AS last_preview
      FROM conversations c
      WHERE c.owner_key = ?
        AND (
          c.title LIKE ? COLLATE NOCASE
          OR EXISTS (
            SELECT 1 FROM messages m3
            WHERE m3.conversation_id = c.id AND m3.content LIKE ? COLLATE NOCASE
          )
        )
      ORDER BY c.updated_at DESC
      LIMIT 200
    `);
    rows = stmt.all(ownerKey, like, like) as any[];
  } else {
    const stmt = db.prepare(`
      SELECT
        c.id, c.owner_key, c.title, c.language, c.share_token, c.is_shared, c.created_at, c.updated_at,
        (SELECT COUNT(*) FROM messages m WHERE m.conversation_id = c.id) AS message_count,
        (SELECT m2.content FROM messages m2 WHERE m2.conversation_id = c.id ORDER BY m2.created_at DESC LIMIT 1) AS last_preview
      FROM conversations c
      WHERE c.owner_key = ?
      ORDER BY c.updated_at DESC
      LIMIT 200
    `);
    rows = stmt.all(ownerKey) as any[];
  }

  return rows.map((r) => ({
    id: String(r.id),
    ownerKey: String(r.owner_key),
    title: String(r.title),
    language: String(r.language),
    shareToken: r.share_token ? String(r.share_token) : null,
    isShared: Boolean(r.is_shared),
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
    messageCount: Number(r.message_count || 0),
    lastMessagePreview: r.last_preview ? String(r.last_preview).slice(0, 120) : '',
  }));
}

export function getConversation(
  conversationId: string,
  ownerKey: string
): ConversationRecord | null {
  const stmt = db.prepare(`
    SELECT id, owner_key, title, language, share_token, is_shared, created_at, updated_at
    FROM conversations
    WHERE id = ? AND owner_key = ?
  `);
  const r = stmt.get(conversationId, ownerKey) as any;
  if (!r) return null;
  return {
    id: String(r.id),
    ownerKey: String(r.owner_key),
    title: String(r.title),
    language: String(r.language),
    shareToken: r.share_token ? String(r.share_token) : null,
    isShared: Boolean(r.is_shared),
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  };
}

export function createConversation(
  ownerKey: string,
  title = 'New Chat',
  language = 'Auto'
): ConversationRecord {
  const id = `conv_${crypto.randomBytes(10).toString('hex')}`;
  const now = new Date().toISOString();
  const cleanTitle = (title || 'New Chat').trim().slice(0, 120) || 'New Chat';
  const cleanLang = (language || 'Auto').trim().slice(0, 40) || 'Auto';

  const stmt = db.prepare(`
    INSERT INTO conversations (id, owner_key, title, language, share_token, is_shared, created_at, updated_at)
    VALUES (?, ?, ?, ?, NULL, 0, ?, ?)
  `);
  stmt.run(id, ownerKey, cleanTitle, cleanLang, now, now);

  return {
    id,
    ownerKey,
    title: cleanTitle,
    language: cleanLang,
    shareToken: null,
    isShared: false,
    createdAt: now,
    updatedAt: now,
    messageCount: 0,
    lastMessagePreview: '',
  };
}

export function updateConversation(
  conversationId: string,
  ownerKey: string,
  updates: { title?: string; language?: string }
): ConversationRecord | null {
  const existing = getConversation(conversationId, ownerKey);
  if (!existing) return null;

  const nextTitle =
    updates.title !== undefined
      ? updates.title.trim().slice(0, 120) || existing.title
      : existing.title;
  const nextLanguage =
    updates.language !== undefined
      ? updates.language.trim().slice(0, 40) || existing.language
      : existing.language;
  const now = new Date().toISOString();

  const stmt = db.prepare(`
    UPDATE conversations
    SET title = ?, language = ?, updated_at = ?
    WHERE id = ? AND owner_key = ?
  `);
  stmt.run(nextTitle, nextLanguage, now, conversationId, ownerKey);

  return {
    ...existing,
    title: nextTitle,
    language: nextLanguage,
    updatedAt: now,
  };
}

export function touchConversation(conversationId: string, ownerKey: string): void {
  const now = new Date().toISOString();
  const stmt = db.prepare(`
    UPDATE conversations SET updated_at = ? WHERE id = ? AND owner_key = ?
  `);
  stmt.run(now, conversationId, ownerKey);
}

export function deleteConversation(conversationId: string, ownerKey: string): boolean {
  // Clean up any binary files attached exclusively to this conversation
  const filesStmt = db.prepare(`
    SELECT storage_rel_name FROM uploaded_files WHERE conversation_id = ? AND owner_key = ?
  `);
  const files = filesStmt.all(conversationId, ownerKey) as any[];
  for (const f of files) {
    if (f.storage_rel_name) removeBinaryUpload(String(f.storage_rel_name));
  }
  db.prepare(`DELETE FROM uploaded_files WHERE conversation_id = ? AND owner_key = ?`).run(
    conversationId,
    ownerKey
  );

  const res = db
    .prepare(`DELETE FROM conversations WHERE id = ? AND owner_key = ?`)
    .run(conversationId, ownerKey);
  return Number(res.changes) > 0;
}

export function clearAllConversations(ownerKey: string): number {
  const files = db
    .prepare(`SELECT storage_rel_name FROM uploaded_files WHERE owner_key = ?`)
    .all(ownerKey) as any[];
  for (const f of files) {
    if (f.storage_rel_name) removeBinaryUpload(String(f.storage_rel_name));
  }
  db.prepare(`DELETE FROM uploaded_files WHERE owner_key = ?`).run(ownerKey);
  const res = db.prepare(`DELETE FROM conversations WHERE owner_key = ?`).run(ownerKey);
  return Number(res.changes);
}

// Secure sharing
export function enableConversationShare(
  conversationId: string,
  ownerKey: string
): { shareToken: string } | null {
  const existing = getConversation(conversationId, ownerKey);
  if (!existing) return null;

  const token = existing.shareToken || crypto.randomBytes(16).toString('hex');
  db.prepare(`
    UPDATE conversations SET share_token = ?, is_shared = 1 WHERE id = ? AND owner_key = ?
  `).run(token, conversationId, ownerKey);

  return { shareToken: token };
}

export function revokeConversationShare(conversationId: string, ownerKey: string): boolean {
  const res = db
    .prepare(`UPDATE conversations SET is_shared = 0, share_token = NULL WHERE id = ? AND owner_key = ?`)
    .run(conversationId, ownerKey);
  return Number(res.changes) > 0;
}

export function getSharedConversationByToken(shareToken: string): {
  conversation: { id: string; title: string; language: string; createdAt: string; updatedAt: string };
  messages: MessageRecord[];
} | null {
  const cleanToken = (shareToken || '').trim();
  if (!cleanToken || cleanToken.length < 16) return null;

  const conv = db
    .prepare(`
      SELECT id, owner_key, title, language, created_at, updated_at
      FROM conversations
      WHERE share_token = ? AND is_shared = 1
    `)
    .get(cleanToken) as any;

  if (!conv) return null;

  const messages = listMessages(String(conv.id), String(conv.owner_key));
  return {
    conversation: {
      id: String(conv.id),
      title: String(conv.title),
      language: String(conv.language),
      createdAt: String(conv.created_at),
      updatedAt: String(conv.updated_at),
    },
    messages,
  };
}

// ============================================================================
// MESSAGE QUERIES
// ============================================================================

export function listMessages(conversationId: string, ownerKey: string): MessageRecord[] {
  const stmt = db.prepare(`
    SELECT id, conversation_id, role, content, attachments_json, cited_contract_ids_json, tools_used_json, created_at
    FROM messages
    WHERE conversation_id = ? AND owner_key = ?
    ORDER BY created_at ASC, rowid ASC
  `);
  const rows = stmt.all(conversationId, ownerKey) as any[];

  return rows.map((r) => ({
    id: String(r.id),
    conversationId: String(r.conversation_id),
    role: r.role === 'user' ? 'user' : 'model',
    content: String(r.content),
    attachments: safeJsonParse<StoredAttachmentMeta[]>(r.attachments_json, []),
    citedContractIds: safeJsonParse<string[]>(r.cited_contract_ids_json, []),
    toolsUsed: safeJsonParse<string[]>(r.tools_used_json, []),
    createdAt: String(r.created_at),
  }));
}

export function addMessage(params: {
  conversationId: string;
  ownerKey: string;
  role: 'user' | 'model';
  content: string;
  attachments?: StoredAttachmentMeta[];
  citedContractIds?: string[];
  toolsUsed?: string[];
}): MessageRecord {
  const id = `msg_${crypto.randomBytes(10).toString('hex')}`;
  const now = new Date().toISOString();
  const attachments = params.attachments || [];
  const citedContractIds = params.citedContractIds || [];
  const toolsUsed = params.toolsUsed || [];

  db.prepare(`
    INSERT INTO messages (
      id, conversation_id, owner_key, role, content,
      attachments_json, cited_contract_ids_json, tools_used_json, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    params.conversationId,
    params.ownerKey,
    params.role,
    params.content,
    JSON.stringify(attachments),
    JSON.stringify(citedContractIds),
    JSON.stringify(toolsUsed),
    now
  );

  touchConversation(params.conversationId, params.ownerKey);

  return {
    id,
    conversationId: params.conversationId,
    role: params.role,
    content: params.content,
    attachments,
    citedContractIds,
    toolsUsed,
    createdAt: now,
  };
}

export function deleteMessage(
  conversationId: string,
  messageId: string,
  ownerKey: string
): boolean {
  const res = db
    .prepare(`DELETE FROM messages WHERE id = ? AND conversation_id = ? AND owner_key = ?`)
    .run(messageId, conversationId, ownerKey);
  if (Number(res.changes) > 0) {
    touchConversation(conversationId, ownerKey);
    return true;
  }
  return false;
}

export function deleteMessagesFromIdInclusive(
  conversationId: string,
  messageId: string,
  ownerKey: string
): boolean {
  const target = db
    .prepare(`SELECT rowid FROM messages WHERE id = ? AND conversation_id = ? AND owner_key = ?`)
    .get(messageId, conversationId, ownerKey) as any;
  if (!target) return false;

  db.prepare(
    `DELETE FROM messages WHERE conversation_id = ? AND owner_key = ? AND rowid >= ?`
  ).run(conversationId, ownerKey, Number(target.rowid));
  touchConversation(conversationId, ownerKey);
  return true;
}

export function clearConversationMessages(
  conversationId: string,
  ownerKey: string
): boolean {
  const existing = getConversation(conversationId, ownerKey);
  if (!existing) return false;
  db.prepare(`DELETE FROM messages WHERE conversation_id = ? AND owner_key = ?`).run(
    conversationId,
    ownerKey
  );
  touchConversation(conversationId, ownerKey);
  return true;
}

// ============================================================================
// UPLOADED FILE QUERIES
// ============================================================================

export function insertUploadedFile(record: Omit<StoredFileRecord, 'createdAt'>): StoredFileRecord {
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO uploaded_files (
      id, owner_key, conversation_id, file_name, file_ext, mime_type,
      file_size, is_image, extracted_text, storage_rel_name, preview_data_url, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    record.id,
    record.ownerKey,
    record.conversationId,
    record.fileName,
    record.fileExt,
    record.mimeType,
    record.fileSize,
    record.isImage ? 1 : 0,
    record.extractedText,
    record.storageRelName,
    record.previewDataUrl,
    now
  );

  return { ...record, createdAt: now };
}

export function getUploadedFilesByIds(
  fileIds: string[],
  ownerKey: string
): StoredFileRecord[] {
  if (!fileIds.length) return [];
  const cleanIds = fileIds.slice(0, 12);
  const placeholders = cleanIds.map(() => '?').join(', ');
  const stmt = db.prepare(`
    SELECT * FROM uploaded_files
    WHERE owner_key = ? AND id IN (${placeholders})
    ORDER BY created_at ASC
  `);
  const rows = stmt.all(ownerKey, ...cleanIds) as any[];
  return rows.map(mapFileRow);
}

export function listConversationUploadedFiles(
  conversationId: string,
  ownerKey: string
): StoredFileRecord[] {
  const rows = db
    .prepare(`
      SELECT * FROM uploaded_files
      WHERE owner_key = ? AND conversation_id = ?
      ORDER BY created_at ASC
      LIMIT 30
    `)
    .all(ownerKey, conversationId) as any[];
  return rows.map(mapFileRow);
}

export function attachFilesToConversation(
  fileIds: string[],
  conversationId: string,
  ownerKey: string
): void {
  if (!fileIds.length) return;
  const stmt = db.prepare(`
    UPDATE uploaded_files
    SET conversation_id = ?
    WHERE id = ? AND owner_key = ?
  `);
  for (const id of fileIds.slice(0, 12)) {
    stmt.run(conversationId, id, ownerKey);
  }
}

export function deleteUploadedFileRecord(fileId: string, ownerKey: string): boolean {
  const row = db
    .prepare(`SELECT storage_rel_name FROM uploaded_files WHERE id = ? AND owner_key = ?`)
    .get(fileId, ownerKey) as any;
  if (!row) return false;
  if (row.storage_rel_name) {
    removeBinaryUpload(String(row.storage_rel_name));
  }
  const res = db
    .prepare(`DELETE FROM uploaded_files WHERE id = ? AND owner_key = ?`)
    .run(fileId, ownerKey);
  return Number(res.changes) > 0;
}

function mapFileRow(r: any): StoredFileRecord {
  return {
    id: String(r.id),
    ownerKey: String(r.owner_key),
    conversationId: r.conversation_id ? String(r.conversation_id) : null,
    fileName: String(r.file_name),
    fileExt: String(r.file_ext),
    mimeType: String(r.mime_type),
    fileSize: Number(r.file_size || 0),
    isImage: Boolean(r.is_image),
    extractedText: String(r.extracted_text || ''),
    storageRelName: String(r.storage_rel_name),
    previewDataUrl: r.preview_data_url ? String(r.preview_data_url) : null,
    createdAt: String(r.created_at),
  };
}
