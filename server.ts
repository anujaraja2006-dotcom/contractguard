import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import dotenv from 'dotenv';
import mammoth from 'mammoth';
import { Type } from '@google/genai';
import {
  ai,
  GEMINI_TEXT_MODEL,
  runAskAiChat,
  streamAskAiReply,
  processAndStoreChatUpload,
  transcribeAudioBuffer,
  generateConversationTitle,
  sanitizeContracts,
  sanitizeRepositoryDocuments,
  sanitizeFileName,
  detectAllowedFileType,
  mapGeminiError,
} from './server/askAiService';
import {
  listConversations,
  getConversation,
  createConversation,
  updateConversation,
  deleteConversation,
  clearAllConversations,
  enableConversationShare,
  revokeConversationShare,
  getSharedConversationByToken,
  listMessages,
  addMessage,
  deleteMessage,
  deleteMessagesFromIdInclusive,
  clearConversationMessages,
  getUploadedFilesByIds,
  attachFilesToConversation,
  deleteUploadedFileRecord,
  listConversationUploadedFiles,
} from './server/chatDb';

dotenv.config();

const app = express();
const PORT = parseInt(process.env.PORT || '3000', 10);

app.use(express.json({ limit: '30mb' }));
app.use(express.urlencoded({ extended: true, limit: '30mb' }));

// Resolve authenticated user identity for strict per-user isolation
function getAuthorizedOwnerKey(req: express.Request): string | null {
  const authFlag = String(req.header('x-contractguard-auth') || '').trim().toLowerCase();
  const userEmail = String(req.header('x-contractguard-user') || '').trim().toLowerCase();
  if (authFlag !== 'authenticated' || !userEmail || userEmail.length > 200) {
    return null;
  }
  return userEmail;
}

function requireAuthOwner(
  req: express.Request,
  res: express.Response
): string | null {
  const owner = getAuthorizedOwnerKey(req);
  if (!owner) {
    res.status(401).json({
      success: false,
      error: 'Please sign in to Contract Guard to access Ask AI conversations and uploads.',
    });
    return null;
  }
  return owner;
}

// ============================================================================
// HEALTH & EXISTING DOCUMENT EXTRACTION ENDPOINT
// ============================================================================

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'ContractGuard Ask AI & Document Intelligence API' });
});

app.post('/api/extract-contract', async (req, res) => {
  try {
    const { fileBase64, mimeType, fileName, contractText } = req.body || {};

    if (!fileBase64 && !contractText) {
      return res.status(400).json({
        success: false,
        error: 'No contract file or text provided for extraction.',
      });
    }

    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({
        success: false,
        error:
          'Gemini API key is not configured on the server. Please configure GEMINI_API_KEY in Settings > Secrets.',
      });
    }

    const cleanFileName = sanitizeFileName(fileName);
    const parts: any[] = [];
    let extractedDocxText = '';

    if (fileBase64 && typeof fileBase64 === 'string') {
      const base64Data = fileBase64.includes('base64,')
        ? fileBase64.split('base64,')[1]
        : fileBase64;
      const detected = detectAllowedFileType(cleanFileName, mimeType);

      if (detected?.ext === 'docx') {
        const buffer = Buffer.from(base64Data, 'base64');
        const docxResult = await mammoth.extractRawText({ buffer });
        extractedDocxText = (docxResult.value || '').trim();
      } else {
        const detectedMime =
          typeof mimeType === 'string' && mimeType.trim()
            ? mimeType.trim()
            : 'application/pdf';
        parts.push({
          inlineData: {
            mimeType: detectedMime,
            data: base64Data,
          },
        });
      }
    }

    const combinedText = [
      typeof contractText === 'string' ? contractText : '',
      extractedDocxText,
    ]
      .filter(Boolean)
      .join('\n\n');

    const promptText = `
You are an expert contract legal analyst and automated document processing engine.
Analyze this contract document (${cleanFileName}).

CRITICAL REQUIREMENTS:
You MUST extract:
1. 'expiryDate': The exact expiration or termination date of the agreement (format: YYYY-MM-DD). If not stated as a fixed calendar date, calculate it from the effective/commencement date plus the term.
2. 'renewalTerms': A thorough extraction of the Renewal Terms and Conditions clause.
Also extract: contractName, companyName, startDate, renewalDate, noticePeriodDays, autoRenewal, contractValue, currency, type, paymentFrequency, description.

${combinedText ? `Context text from document:\n${combinedText.slice(0, 60000)}\n` : ''}
`;

    parts.push({ text: promptText });

    const response = await ai.models.generateContent({
      model: GEMINI_TEXT_MODEL,
      contents: parts.length === 1 ? parts[0].text : { parts },
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            expiryDate: { type: Type.STRING },
            renewalTerms: { type: Type.STRING },
            contractName: { type: Type.STRING },
            companyName: { type: Type.STRING },
            startDate: { type: Type.STRING },
            renewalDate: { type: Type.STRING },
            noticePeriodDays: { type: Type.INTEGER },
            autoRenewal: { type: Type.BOOLEAN },
            contractValue: { type: Type.NUMBER },
            currency: { type: Type.STRING },
            type: { type: Type.STRING },
            paymentFrequency: { type: Type.STRING },
            description: { type: Type.STRING },
          },
          required: ['expiryDate', 'renewalTerms'],
        },
      },
    });

    const rawJson = response.text?.trim() || '{}';
    const extractedData = JSON.parse(rawJson);

    return res.json({
      success: true,
      extractedData,
      source: GEMINI_TEXT_MODEL,
    });
  } catch (err: any) {
    console.error('Server error processing contract document:', err?.message || err);
    const mapped = mapGeminiError(err);
    return res.status(mapped.status).json({
      success: false,
      error: mapped.message,
    });
  }
});

// ============================================================================
// ASK AI PERSISTENT CONVERSATIONS API (Strictly Per-User Isolated)
// ============================================================================

// List conversations (with optional search query)
app.get('/api/ask-ai/conversations', (req, res) => {
  const ownerKey = requireAuthOwner(req, res);
  if (!ownerKey) return;

  try {
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;
    const conversations = listConversations(ownerKey, search);
    return res.json({ success: true, conversations });
  } catch (err: any) {
    console.error('Failed to list conversations:', err);
    return res.status(500).json({ success: false, error: 'Failed to load chat history.' });
  }
});

// Create a new conversation
app.post('/api/ask-ai/conversations', (req, res) => {
  const ownerKey = requireAuthOwner(req, res);
  if (!ownerKey) return;

  try {
    const { title, language } = req.body || {};
    const conversation = createConversation(
      ownerKey,
      typeof title === 'string' ? title : 'New Chat',
      typeof language === 'string' ? language : 'Auto'
    );
    return res.status(201).json({ success: true, conversation });
  } catch (err: any) {
    console.error('Failed to create conversation:', err);
    return res.status(500).json({ success: false, error: 'Failed to create conversation.' });
  }
});

// Clear ALL conversations for the authenticated user
app.delete('/api/ask-ai/conversations', (req, res) => {
  const ownerKey = requireAuthOwner(req, res);
  if (!ownerKey) return;

  try {
    const deletedCount = clearAllConversations(ownerKey);
    return res.json({ success: true, deletedCount });
  } catch (err: any) {
    console.error('Failed to clear conversations:', err);
    return res.status(500).json({ success: false, error: 'Failed to clear chat history.' });
  }
});

// Get single conversation with full messages & uploaded files
app.get('/api/ask-ai/conversations/:id', (req, res) => {
  const ownerKey = requireAuthOwner(req, res);
  if (!ownerKey) return;

  try {
    const convId = String(req.params.id || '').slice(0, 100);
    const conversation = getConversation(convId, ownerKey);
    if (!conversation) {
      return res.status(404).json({ success: false, error: 'Conversation not found.' });
    }
    const messages = listMessages(convId, ownerKey);
    const files = listConversationUploadedFiles(convId, ownerKey).map((f) => ({
      id: f.id,
      fileName: f.fileName,
      fileExt: f.fileExt,
      mimeType: f.mimeType,
      fileSize: f.fileSize,
      isImage: f.isImage,
      previewDataUrl: f.previewDataUrl || undefined,
    }));
    return res.json({ success: true, conversation, messages, files });
  } catch (err: any) {
    console.error('Failed to load conversation:', err);
    return res.status(500).json({ success: false, error: 'Failed to load conversation.' });
  }
});

// Rename or update language of a conversation
app.patch('/api/ask-ai/conversations/:id', (req, res) => {
  const ownerKey = requireAuthOwner(req, res);
  if (!ownerKey) return;

  try {
    const convId = String(req.params.id || '').slice(0, 100);
    const { title, language } = req.body || {};
    const updated = updateConversation(convId, ownerKey, {
      ...(typeof title === 'string' ? { title } : {}),
      ...(typeof language === 'string' ? { language } : {}),
    });
    if (!updated) {
      return res.status(404).json({ success: false, error: 'Conversation not found.' });
    }
    return res.json({ success: true, conversation: updated });
  } catch (err: any) {
    console.error('Failed to update conversation:', err);
    return res.status(500).json({ success: false, error: 'Failed to update conversation.' });
  }
});

// Delete a single conversation
app.delete('/api/ask-ai/conversations/:id', (req, res) => {
  const ownerKey = requireAuthOwner(req, res);
  if (!ownerKey) return;

  try {
    const convId = String(req.params.id || '').slice(0, 100);
    const deleted = deleteConversation(convId, ownerKey);
    if (!deleted) {
      return res.status(404).json({ success: false, error: 'Conversation not found.' });
    }
    return res.json({ success: true });
  } catch (err: any) {
    console.error('Failed to delete conversation:', err);
    return res.status(500).json({ success: false, error: 'Failed to delete conversation.' });
  }
});

// Clear all messages inside one conversation
app.delete('/api/ask-ai/conversations/:id/messages', (req, res) => {
  const ownerKey = requireAuthOwner(req, res);
  if (!ownerKey) return;

  try {
    const convId = String(req.params.id || '').slice(0, 100);
    const cleared = clearConversationMessages(convId, ownerKey);
    if (!cleared) {
      return res.status(404).json({ success: false, error: 'Conversation not found.' });
    }
    return res.json({ success: true });
  } catch (err: any) {
    console.error('Failed to clear conversation messages:', err);
    return res.status(500).json({ success: false, error: 'Failed to clear conversation.' });
  }
});

// Delete an individual message
app.delete('/api/ask-ai/conversations/:id/messages/:messageId', (req, res) => {
  const ownerKey = requireAuthOwner(req, res);
  if (!ownerKey) return;

  try {
    const convId = String(req.params.id || '').slice(0, 100);
    const messageId = String(req.params.messageId || '').slice(0, 100);
    const deleted = deleteMessage(convId, messageId, ownerKey);
    if (!deleted) {
      return res.status(404).json({ success: false, error: 'Message not found.' });
    }
    return res.json({ success: true });
  } catch (err: any) {
    console.error('Failed to delete message:', err);
    return res.status(500).json({ success: false, error: 'Failed to delete message.' });
  }
});

// Truncate messages from a given messageId onward (for Edit & Resend / Regenerate)
app.post('/api/ask-ai/conversations/:id/truncate/:messageId', (req, res) => {
  const ownerKey = requireAuthOwner(req, res);
  if (!ownerKey) return;

  try {
    const convId = String(req.params.id || '').slice(0, 100);
    const messageId = String(req.params.messageId || '').slice(0, 100);
    const ok = deleteMessagesFromIdInclusive(convId, messageId, ownerKey);
    if (!ok) {
      return res.status(404).json({ success: false, error: 'Target message not found.' });
    }
    const messages = listMessages(convId, ownerKey);
    return res.json({ success: true, messages });
  } catch (err: any) {
    console.error('Failed to truncate messages:', err);
    return res.status(500).json({ success: false, error: 'Failed to update conversation.' });
  }
});

// ============================================================================
// SECURE CONVERSATION SHARING
// ============================================================================

app.post('/api/ask-ai/conversations/:id/share', (req, res) => {
  const ownerKey = requireAuthOwner(req, res);
  if (!ownerKey) return;

  try {
    const convId = String(req.params.id || '').slice(0, 100);
    const shared = enableConversationShare(convId, ownerKey);
    if (!shared) {
      return res.status(404).json({ success: false, error: 'Conversation not found.' });
    }
    return res.json({ success: true, shareToken: shared.shareToken });
  } catch (err: any) {
    console.error('Failed to enable sharing:', err);
    return res.status(500).json({ success: false, error: 'Failed to create share link.' });
  }
});

app.delete('/api/ask-ai/conversations/:id/share', (req, res) => {
  const ownerKey = requireAuthOwner(req, res);
  if (!ownerKey) return;

  try {
    const convId = String(req.params.id || '').slice(0, 100);
    const revoked = revokeConversationShare(convId, ownerKey);
    return res.json({ success: true, revoked });
  } catch (err: any) {
    console.error('Failed to revoke sharing:', err);
    return res.status(500).json({ success: false, error: 'Failed to revoke share link.' });
  }
});

// Read-only public shared conversation view (strips owner identity)
app.get('/api/ask-ai/shared/:token', (req, res) => {
  try {
    const token = String(req.params.token || '').slice(0, 120);
    const shared = getSharedConversationByToken(token);
    if (!shared) {
      return res.status(404).json({
        success: false,
        error: 'This shared conversation link is invalid or has been revoked.',
      });
    }
    return res.json({ success: true, ...shared });
  } catch (err: any) {
    console.error('Failed to load shared conversation:', err);
    return res.status(500).json({ success: false, error: 'Failed to load shared conversation.' });
  }
});

// ============================================================================
// MULTI-FORMAT FILE & IMAGE UPLOAD + VOICE TRANSCRIPTION
// ============================================================================

app.post('/api/ask-ai/upload', async (req, res) => {
  const ownerKey = requireAuthOwner(req, res);
  if (!ownerKey) return;

  try {
    const { fileName, mimeType, fileBase64, conversationId } = req.body || {};
    if (!fileBase64 || typeof fileBase64 !== 'string') {
      return res.status(400).json({ success: false, error: 'No file content provided.' });
    }

    let validConvId: string | null = null;
    if (typeof conversationId === 'string' && conversationId.trim()) {
      const conv = getConversation(conversationId.trim(), ownerKey);
      if (conv) validConvId = conv.id;
    }

    const attachment = await processAndStoreChatUpload({
      fileName: typeof fileName === 'string' ? fileName : 'Uploaded_File',
      mimeType: typeof mimeType === 'string' ? mimeType : undefined,
      fileBase64,
      ownerKey,
      conversationId: validConvId,
    });

    return res.status(201).json({ success: true, file: attachment });
  } catch (err: any) {
    console.error('File upload error:', err?.message || err);
    const status = Number(err?.status || 500);
    return res.status(status >= 400 && status < 600 ? status : 500).json({
      success: false,
      error: err?.message || 'Failed to upload file.',
    });
  }
});

app.delete('/api/ask-ai/files/:fileId', (req, res) => {
  const ownerKey = requireAuthOwner(req, res);
  if (!ownerKey) return;

  const fileId = String(req.params.fileId || '').slice(0, 100);
  const removed = deleteUploadedFileRecord(fileId, ownerKey);
  return res.json({ success: true, removed });
});

app.post('/api/ask-ai/transcribe', async (req, res) => {
  const ownerKey = requireAuthOwner(req, res);
  if (!ownerKey) return;

  try {
    const { audioBase64, mimeType, languageHint } = req.body || {};
    if (!audioBase64 || typeof audioBase64 !== 'string') {
      return res.status(400).json({ success: false, error: 'No audio recording provided.' });
    }

    const transcript = await transcribeAudioBuffer({
      audioBase64,
      mimeType: typeof mimeType === 'string' ? mimeType : 'audio/webm',
      languageHint: typeof languageHint === 'string' ? languageHint : undefined,
    });

    return res.json({ success: true, transcript });
  } catch (err: any) {
    console.error('Audio transcription error:', err?.message || err);
    const mapped = mapGeminiError(err);
    return res.status(mapped.status).json({
      success: false,
      error: mapped.message,
    });
  }
});

// ============================================================================
// STREAMING SSE CHAT ENDPOINT (With Persistence, Auto-Titling & Abort Support)
// ============================================================================

app.post('/api/ask-ai/conversations/:id/stream', async (req, res) => {
  const ownerKey = requireAuthOwner(req, res);
  if (!ownerKey) return;

  const convId = String(req.params.id || '').slice(0, 100);
  const conversation = getConversation(convId, ownerKey);
  if (!conversation) {
    return res.status(404).json({ success: false, error: 'Conversation not found.' });
  }

  const {
    message = '',
    fileIds = [],
    contracts = [],
    documents = [],
    companyName = 'Contract Guard Organization',
    languagePreference = conversation.language || 'Auto',
    focusedContractId,
    skipUserPersist = false,
  } = req.body || {};

  const trimmedMessage = typeof message === 'string' ? message.trim() : '';
  const cleanFileIds = Array.isArray(fileIds)
    ? fileIds.filter((id): id is string => typeof id === 'string' && id.startsWith('file_')).slice(0, 10)
    : [];

  if (!trimmedMessage && cleanFileIds.length === 0 && !skipUserPersist) {
    return res.status(400).json({
      success: false,
      error: 'Please enter a message or attach a file.',
    });
  }

  if (trimmedMessage.length > 10000) {
    return res.status(400).json({
      success: false,
      error: 'Message is too long (maximum 10,000 characters).',
    });
  }

  // Link newly uploaded files to this conversation
  if (cleanFileIds.length > 0) {
    attachFilesToConversation(cleanFileIds, convId, ownerKey);
  }
  const attachedFileRecords = getUploadedFilesByIds(cleanFileIds, ownerKey);
  const attachmentMetas = attachedFileRecords.map((f) => ({
    id: f.id,
    fileName: f.fileName,
    fileExt: f.fileExt,
    mimeType: f.mimeType,
    fileSize: f.fileSize,
    isImage: f.isImage,
    previewDataUrl: f.previewDataUrl || undefined,
  }));

  // Load prior conversation history BEFORE persisting current turn
  const priorMessages = listMessages(convId, ownerKey);
  const isFirstTurn = priorMessages.length === 0;

  let persistedUserMessage = priorMessages[priorMessages.length - 1] || null;
  if (!skipUserPersist) {
    const userDisplayContent =
      trimmedMessage ||
      (attachedFileRecords.length > 1
        ? `Uploaded ${attachedFileRecords.length} files for analysis.`
        : `Uploaded ${attachedFileRecords[0]?.fileName || 'file'} for analysis.`);

    persistedUserMessage = addMessage({
      conversationId: convId,
      ownerKey,
      role: 'user',
      content: userDisplayContent,
      attachments: attachmentMetas,
    });
  }

  // Build clean history for Gemini (excluding the latest user turn we're about to send)
  const historyForModel = (
    skipUserPersist ? priorMessages.slice(0, -1) : priorMessages
  ).map((m) => ({
    role: m.role,
    text: m.content,
  }));

  const effectivePrompt =
    trimmedMessage ||
    (skipUserPersist && persistedUserMessage ? persistedUserMessage.content : '');

  // Switch response to Server-Sent Events (SSE)
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  const sendSse = (event: string, payload: unknown) => {
    if (!res.writableEnded) {
      res.write(`event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`);
    }
  };

  if (persistedUserMessage) {
    sendSse('userMessage', { message: persistedUserMessage });
  }

  const abortController = new AbortController();
  req.on('close', () => {
    if (!res.writableEnded) {
      abortController.abort();
    }
  });

  // Fire-and-forget meaningful title generation on first turn
  const titlePromise =
    isFirstTurn || conversation.title === 'New Chat' || conversation.title === 'New Conversation'
      ? generateConversationTitle(
          effectivePrompt,
          attachedFileRecords.map((f) => f.fileName)
        ).then((newTitle) => {
          updateConversation(convId, ownerKey, {
            title: newTitle,
            language: typeof languagePreference === 'string' ? languagePreference : 'Auto',
          });
          sendSse('title', { title: newTitle });
          return newTitle;
        })
      : Promise.resolve(conversation.title);

  try {
    const sanitizedContracts = sanitizeContracts(contracts);
    const sanitizedDocs = sanitizeRepositoryDocuments(documents);

    const result = await streamAskAiReply({
      message: effectivePrompt,
      history: historyForModel,
      contracts: sanitizedContracts,
      repositoryDocuments: sanitizedDocs,
      ownerKey,
      conversationId: convId,
      currentTurnFileIds:
        cleanFileIds.length > 0
          ? cleanFileIds
          : skipUserPersist && persistedUserMessage
          ? persistedUserMessage.attachments.map((a) => a.id)
          : [],
      companyName:
        typeof companyName === 'string' ? companyName.slice(0, 160) : 'Contract Guard',
      languagePreference:
        typeof languagePreference === 'string' ? languagePreference.slice(0, 40) : 'Auto',
      focusedContractId:
        typeof focusedContractId === 'string' ? focusedContractId.slice(0, 100) : undefined,
      signal: abortController.signal,
      onToolCall: (toolName) => {
        sendSse('tool', { toolName });
      },
      onDelta: (delta) => {
        sendSse('delta', { text: delta });
      },
    });

    await titlePromise.catch(() => {});

    let assistantRecord = null;
    if (result.reply.trim()) {
      assistantRecord = addMessage({
        conversationId: convId,
        ownerKey,
        role: 'model',
        content: result.reply,
        citedContractIds: result.citedContractIds,
        toolsUsed: result.toolsUsed,
      });
    }

    sendSse('done', {
      message: assistantRecord,
      aborted: result.aborted,
      citedContractIds: result.citedContractIds,
      toolsUsed: result.toolsUsed,
    });
    res.end();
  } catch (err: any) {
    console.error('SSE stream error:', err?.message || err);
    const mapped = mapGeminiError(err);
    sendSse('error', { error: mapped.message, status: mapped.status });
    res.end();
  }
});

// Backwards-compatible non-streaming endpoint
app.post('/api/chat-assistant', async (req, res) => {
  try {
    const {
      message,
      history = [],
      contracts = [],
      documents = [],
      companyName = 'Contract Guard Organization',
      language = 'Auto',
      focusedContractId,
    } = req.body || {};

    if (!message || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({ success: false, error: 'Please enter a message.' });
    }

    const ownerKey = getAuthorizedOwnerKey(req) || 'guest';
    const result = await runAskAiChat({
      message: message.trim(),
      history: Array.isArray(history) ? history.slice(-14) : [],
      contracts: sanitizeContracts(contracts),
      repositoryDocuments: sanitizeRepositoryDocuments(documents),
      ownerKey,
      companyName: typeof companyName === 'string' ? companyName.slice(0, 160) : 'Contract Guard',
      language: typeof language === 'string' ? language.slice(0, 40) : 'Auto',
      focusedContractId:
        typeof focusedContractId === 'string' ? focusedContractId.slice(0, 100) : undefined,
    });

    return res.json({
      success: true,
      reply: result.reply,
      toolsUsed: result.toolsUsed,
      citedContractIds: result.citedContractIds,
      source: result.model,
    });
  } catch (err: any) {
    const mapped = mapGeminiError(err);
    return res.status(mapped.status).json({ success: false, error: mapped.message });
  }
});

async function startServer() {
  const isDev = process.env.NODE_ENV !== 'production';

  if (isDev) {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: process.env.DISABLE_HMR !== 'true' },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ContractGuard server ready on http://0.0.0.0:${PORT}`);
  });
}

startServer();
