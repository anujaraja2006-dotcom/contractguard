import React, { useState, useEffect, useRef, useCallback } from 'react';
import { jsPDF } from 'jspdf';
import {
  PanelLeftOpen,
  Share2,
  Download,
  FileText,
  Trash2,
  X,
  Sun,
  Moon,
  UploadCloud,
  AlertCircle,
  RefreshCw,
  Copy,
  Check,
  Link2,
  Lock,
  Sparkles,
  Layers,
  ShieldCheck,
  Loader2,
  ArrowRight,
} from 'lucide-react';
import { Contract, ContractDocument, UserProfile } from '../../types';
import { IndianLanguage } from '../../i18n/languages';
import { fileToBase64 } from '../../utils/documentProcessor';
import {
  AskAiConversation,
  AskAiMessage,
  PendingUploadItem,
  SUPPORTED_FILE_EXTENSIONS,
  MAX_UPLOAD_SIZE_BYTES,
} from './types';
import { ChatSidebar } from './ChatSidebar';
import { MessageBubble } from './MessageBubble';
import { ChatComposer } from './ChatComposer';

interface ChatWorkspaceProps {
  isOpen: boolean;
  onOpen?: () => void;
  onClose: () => void;
  contracts: Contract[];
  documents?: ContractDocument[];
  currentLanguage: IndianLanguage;
  companyName?: string;
  currentUser?: UserProfile | null;
  isAuthenticated?: boolean;
  onOpenAuth?: (mode?: 'login' | 'signup') => void;
  onSelectContract?: (contract: Contract) => void;
}

const WELCOME_SUGGESTED_QUESTIONS = [
  'Summarize my contract.',
  'Identify potential contract risks.',
  'Show upcoming contract renewals.',
  'Explain important contract clauses.',
  'Review payment obligations.',
  'Find a specific contract.',
];

const TOOL_STATUS_LABELS: Record<string, string> = {
  getPortfolioSummary: 'Reviewing your contract portfolio...',
  getExpiringContracts: 'Checking upcoming contract expirations...',
  getExpiredContracts: 'Checking expired contracts...',
  searchContracts: 'Searching your Contract Guard records...',
  compareContracts: 'Comparing contracts side by side...',
  getUpcomingRenewals: 'Checking upcoming renewal dates...',
  analyzeContractRisksAndClauses: 'Auditing clauses and potential risks...',
  getUploadedFilesContext: 'Inspecting uploaded documents...',
};

export const ChatWorkspace: React.FC<ChatWorkspaceProps> = ({
  isOpen,
  onOpen,
  onClose,
  contracts,
  documents = [],
  companyName = 'Contract Guard Organization',
  currentUser,
  isAuthenticated = true,
  onOpenAuth,
  onSelectContract,
}) => {
  // Layout & Theme
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('contractguard_askai_theme') === 'dark';
    } catch {
      return false;
    }
  });

  // Conversations & Messages
  const [conversations, setConversations] = useState<AskAiConversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<AskAiMessage[]>([]);
  const [isLoadingList, setIsLoadingList] = useState(false);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Composer & Streaming State
  const [input, setInput] = useState('');
  const [language, setLanguage] = useState<string>('Auto');
  const [focusedContractId, setFocusedContractId] = useState<string>('all');
  const [pendingUploads, setPendingUploads] = useState<PendingUploadItem[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [activeToolLabel, setActiveToolLabel] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [retryPayload, setRetryPayload] = useState<{ text: string; fileIds: string[] } | null>(
    null
  );
  const [isDraggingOver, setIsDraggingOver] = useState(false);

  // Header Menus & Share Modal
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [isSharingBusy, setIsSharingBusy] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);

  // Shared read-only link modal (if opened via ?askai_share=...)
  const [sharedViewData, setSharedViewData] = useState<{
    conversation: { id: string; title: string; updatedAt: string };
    messages: AskAiMessage[];
  } | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const authHeaders = useCallback((): Record<string, string> => {
    const h: Record<string, string> = { 'Content-Type': 'application/json' };
    if (isAuthenticated && currentUser?.email) {
      h['x-contractguard-auth'] = 'authenticated';
      h['x-contractguard-user'] = currentUser.email;
    }
    return h;
  }, [isAuthenticated, currentUser?.email]);

  // Persist light/dark mode preference
  useEffect(() => {
    try {
      localStorage.setItem('contractguard_askai_theme', darkMode ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [darkMode]);

  // Collapse sidebar by default on small screens
  useEffect(() => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setSidebarOpen(false);
    }
  }, []);

  // Check URL for shared conversation token (?askai_share=...)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get('askai_share');
    if (!token) return;

    fetch(`/api/ask-ai/shared/${encodeURIComponent(token)}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.success && data.conversation) {
          setSharedViewData({
            conversation: data.conversation,
            messages: data.messages || [],
          });
        }
      })
      .catch(() => {});
  }, []);

  // Load conversations whenever opened or user changes or search changes
  const fetchConversations = useCallback(
    async (search = '') => {
      if (!isAuthenticated || !currentUser?.email) {
        setConversations([]);
        setActiveConversationId(null);
        setMessages([]);
        return;
      }
      setIsLoadingList(true);
      try {
        const url = search.trim()
          ? `/api/ask-ai/conversations?search=${encodeURIComponent(search.trim())}`
          : '/api/ask-ai/conversations';
        const res = await fetch(url, { headers: authHeaders() });
        const data = await res.json();
        if (res.ok && data.success) {
          setConversations(data.conversations || []);
        }
      } catch {
        // silent list refresh failure; error shown on active interactions
      } finally {
        setIsLoadingList(false);
      }
    },
    [isAuthenticated, currentUser?.email, authHeaders]
  );

  useEffect(() => {
    if (!isOpen) return;
    const timer = setTimeout(() => {
      fetchConversations(searchQuery);
    }, searchQuery ? 220 : 0);
    return () => clearTimeout(timer);
  }, [isOpen, searchQuery, fetchConversations]);

  // Load messages for selected conversation
  const loadConversationMessages = useCallback(
    async (convId: string) => {
      if (!isAuthenticated || !currentUser?.email) return;
      setIsLoadingMessages(true);
      setErrorBanner(null);
      try {
        const res = await fetch(`/api/ask-ai/conversations/${encodeURIComponent(convId)}`, {
          headers: authHeaders(),
        });
        const data = await res.json();
        if (res.ok && data.success) {
          setMessages(data.messages || []);
          if (data.conversation?.language) {
            setLanguage(data.conversation.language);
          }
          if (data.conversation?.isShared && data.conversation?.shareToken) {
            const url = `${window.location.origin}${window.location.pathname}?askai_share=${data.conversation.shareToken}`;
            setShareUrl(url);
          } else {
            setShareUrl(null);
          }
        } else {
          setErrorBanner(data.error || 'Could not load this conversation.');
        }
      } catch {
        setErrorBanner('Network error while loading conversation history.');
      } finally {
        setIsLoadingMessages(false);
      }
    },
    [isAuthenticated, currentUser?.email, authHeaders]
  );

  // Auto-scroll smoothly when messages update
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, activeToolLabel, isOpen]);

  // Close menus on outside click
  useEffect(() => {
    if (!showExportMenu) return;
    const close = () => setShowExportMenu(false);
    window.addEventListener('click', close);
    return () => window.removeEventListener('click', close);
  }, [showExportMenu]);

  // ============================================================================
  // CONVERSATION ACTIONS
  // ============================================================================

  const handleNewChat = () => {
    if (isStreaming) handleStopGenerating();
    setActiveConversationId(null);
    setMessages([]);
    setPendingUploads([]);
    setErrorBanner(null);
    setRetryPayload(null);
    setShareUrl(null);
    setInput('');
  };

  const handleSelectConversation = async (convId: string) => {
    if (isStreaming) handleStopGenerating();
    setActiveConversationId(convId);
    setPendingUploads([]);
    setErrorBanner(null);
    setRetryPayload(null);
    await loadConversationMessages(convId);
  };

  const handleRenameConversation = async (convId: string, newTitle: string) => {
    try {
      const res = await fetch(`/api/ask-ai/conversations/${encodeURIComponent(convId)}`, {
        method: 'PATCH',
        headers: authHeaders(),
        body: JSON.stringify({ title: newTitle }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setConversations((prev) =>
          prev.map((c) => (c.id === convId ? { ...c, title: data.conversation.title } : c))
        );
      }
    } catch {
      setErrorBanner('Could not rename conversation. Please try again.');
    }
  };

  const handleDeleteConversation = async (convId: string) => {
    try {
      const res = await fetch(`/api/ask-ai/conversations/${encodeURIComponent(convId)}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });
      if (res.ok) {
        setConversations((prev) => prev.filter((c) => c.id !== convId));
        if (activeConversationId === convId) {
          handleNewChat();
        }
      }
    } catch {
      setErrorBanner('Failed to delete conversation.');
    }
  };

  const handleClearAllHistory = async () => {
    try {
      const res = await fetch('/api/ask-ai/conversations', {
        method: 'DELETE',
        headers: authHeaders(),
      });
      if (res.ok) {
        setConversations([]);
        handleNewChat();
      }
    } catch {
      setErrorBanner('Failed to clear chat history.');
    }
  };

  const handleClearCurrentConversation = async () => {
    if (!activeConversationId) {
      setMessages([]);
      setPendingUploads([]);
      return;
    }
    try {
      const res = await fetch(
        `/api/ask-ai/conversations/${encodeURIComponent(activeConversationId)}/messages`,
        {
          method: 'DELETE',
          headers: authHeaders(),
        }
      );
      if (res.ok) {
        setMessages([]);
        setErrorBanner(null);
      }
    } catch {
      setErrorBanner('Failed to clear messages in this conversation.');
    }
  };

  const handleLanguageChange = async (nextLang: string) => {
    setLanguage(nextLang);
    if (activeConversationId) {
      try {
        await fetch(
          `/api/ask-ai/conversations/${encodeURIComponent(activeConversationId)}`,
          {
            method: 'PATCH',
            headers: authHeaders(),
            body: JSON.stringify({ language: nextLang }),
          }
        );
      } catch {
        // ignore background preference sync error
      }
    }
  };

  // ============================================================================
  // FILE & IMAGE UPLOADING (Multi-file, Validation, Progress, Previews)
  // ============================================================================

  const handleFilesSelected = async (fileList: FileList | File[]) => {
    setErrorBanner(null);
    if (!isAuthenticated || !currentUser?.email) {
      setErrorBanner('Please sign in to upload contract files or images.');
      return;
    }

    const files = Array.from(fileList).slice(0, 8);
    for (const file of files) {
      const nameParts = file.name.split('.');
      const ext = nameParts.length > 1 ? nameParts[nameParts.length - 1].toLowerCase() : '';
      const isSupported = (SUPPORTED_FILE_EXTENSIONS as readonly string[]).includes(ext);
      const isImage = ['jpg', 'jpeg', 'png'].includes(ext);
      const tempId = `up-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

      if (!isSupported) {
        setErrorBanner(
          `"${file.name}" is not supported. Allowed types: PDF, DOC, DOCX, TXT, CSV, XLS, XLSX, JPG, JPEG, PNG.`
        );
        continue;
      }

      if (file.size > MAX_UPLOAD_SIZE_BYTES) {
        setErrorBanner(`"${file.name}" exceeds the 15 MB maximum file size limit.`);
        continue;
      }

      let localPreview: string | undefined;
      if (isImage) {
        try {
          localPreview = await fileToBase64(file);
        } catch {
          // ignore preview error
        }
      }

      setPendingUploads((prev) => [
        ...prev,
        {
          tempId,
          fileName: file.name,
          fileExt: ext,
          fileSize: file.size,
          isImage,
          previewDataUrl: localPreview,
          progress: 25,
          status: 'uploading',
        },
      ]);

      try {
        const base64 = localPreview || (await fileToBase64(file));
        setPendingUploads((prev) =>
          prev.map((p) => (p.tempId === tempId ? { ...p, progress: 65 } : p))
        );

        const res = await fetch('/api/ask-ai/upload', {
          method: 'POST',
          headers: authHeaders(),
          body: JSON.stringify({
            fileName: file.name,
            mimeType: file.type,
            fileBase64: base64,
            conversationId: activeConversationId,
          }),
        });

        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.success || !data.file) {
          throw new Error(data.error || `Upload failed (HTTP ${res.status})`);
        }

        setPendingUploads((prev) =>
          prev.map((p) =>
            p.tempId === tempId
              ? {
                  ...p,
                  progress: 100,
                  status: 'ready',
                  uploaded: data.file,
                  previewDataUrl: data.file.previewDataUrl || p.previewDataUrl,
                }
              : p
          )
        );
      } catch (err: any) {
        setPendingUploads((prev) =>
          prev.map((p) =>
            p.tempId === tempId
              ? {
                  ...p,
                  progress: 0,
                  status: 'error',
                  error: err?.message || 'Upload failed',
                }
              : p
          )
        );
      }
    }
  };

  const handleRemovePendingUpload = async (tempId: string) => {
    const target = pendingUploads.find((u) => u.tempId === tempId);
    setPendingUploads((prev) => prev.filter((u) => u.tempId !== tempId));
    if (target?.uploaded?.id) {
      try {
        await fetch(`/api/ask-ai/files/${encodeURIComponent(target.uploaded.id)}`, {
          method: 'DELETE',
          headers: authHeaders(),
        });
      } catch {
        // ignore cleanup failure
      }
    }
  };

  // ============================================================================
  // VOICE TRANSCRIPTION FALLBACK (Server Gemini 3.5 Transcribe)
  // ============================================================================

  const handleTranscribeAudioFallback = async (
    audioBlob: Blob,
    mimeType: string
  ): Promise<string> => {
    const base64 = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = reject;
      reader.readAsDataURL(audioBlob);
    });

    const res = await fetch('/api/ask-ai/transcribe', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({
        audioBase64: base64,
        mimeType,
        languageHint: language,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Voice transcription failed.');
    }
    return data.transcript || '';
  };

  // ============================================================================
  // CORE STREAMING CHAT SEND / REGENERATE / EDIT / STOP
  // ============================================================================

  const ensureConversationId = async (): Promise<string> => {
    if (activeConversationId) return activeConversationId;
    const res = await fetch('/api/ask-ai/conversations', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ title: 'New Chat', language }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success || !data.conversation) {
      throw new Error(data.error || 'Could not start a new conversation.');
    }
    const created: AskAiConversation = data.conversation;
    setActiveConversationId(created.id);
    setConversations((prev) => [created, ...prev]);
    return created.id;
  };

  const streamResponseForConversation = async (params: {
    convId: string;
    messageText: string;
    fileIds: string[];
    skipUserPersist?: boolean;
    optimisticAttachments?: PendingUploadItem[];
  }) => {
    setErrorBanner(null);
    setRetryPayload(null);
    setIsStreaming(true);
    setActiveToolLabel(null);

    const tempUserId = `temp-user-${Date.now()}`;
    const tempBotId = `temp-bot-${Date.now() + 1}`;
    const nowIso = new Date().toISOString();

    if (!params.skipUserPersist) {
      const displayAttachments = (params.optimisticAttachments || [])
        .filter((u) => u.status === 'ready' && u.uploaded)
        .map((u) => u.uploaded!);

      const optimisticUser: AskAiMessage = {
        id: tempUserId,
        conversationId: params.convId,
        role: 'user',
        content:
          params.messageText ||
          (displayAttachments.length > 1
            ? `Uploaded ${displayAttachments.length} files for analysis.`
            : `Uploaded ${displayAttachments[0]?.fileName || 'file'} for analysis.`),
        attachments: displayAttachments,
        citedContractIds: [],
        toolsUsed: [],
        createdAt: nowIso,
      };
      setMessages((prev) => [...prev, optimisticUser]);
    }

    const optimisticBot: AskAiMessage = {
      id: tempBotId,
      conversationId: params.convId,
      role: 'model',
      content: '',
      attachments: [],
      citedContractIds: [],
      toolsUsed: [],
      createdAt: nowIso,
      isStreaming: true,
    };
    setMessages((prev) => [...prev, optimisticBot]);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const res = await fetch(
        `/api/ask-ai/conversations/${encodeURIComponent(params.convId)}/stream`,
        {
          method: 'POST',
          headers: authHeaders(),
          signal: controller.signal,
          body: JSON.stringify({
            message: params.messageText,
            fileIds: params.fileIds,
            skipUserPersist: Boolean(params.skipUserPersist),
            contracts: contracts.map((c) => ({
              id: c.id,
              contractNumber: c.contractNumber,
              name: c.name,
              companyName: c.companyName,
              type: c.type,
              description: c.description,
              status: c.status,
              riskLevel: c.riskLevel,
              riskScore: c.riskScore,
              startDate: c.startDate,
              endDate: c.endDate || c.expiryDate,
              expiryDate: c.expiryDate || c.endDate,
              renewalDate: c.renewalDate,
              renewalStage: c.renewalStage,
              noticePeriodDays: c.noticePeriodDays,
              autoRenewal: c.autoRenewal,
              contractValue: c.contractValue,
              currency: c.currency,
              paymentFrequency: c.paymentFrequency,
              paidAmount: c.paidAmount,
              outstandingAmount: c.outstandingAmount,
              renewalTerms: c.renewalTerms,
              contactPerson: c.contactPerson,
              contactEmail: c.contactEmail,
              contactPhone: c.contactPhone,
              departmentName: c.departmentName,
              ownerName: c.ownerName,
              notes: c.notes,
            })),
            documents: documents.map((d) => ({
              id: d.id,
              contractId: d.contractId,
              contractName: d.contractName,
              fileName: d.fileName,
              fileType: d.fileType,
              category: d.category,
              uploadDate: d.uploadDate,
              status: d.status,
              extractedFields: d.extractedFields,
            })),
            companyName,
            languagePreference: language,
            focusedContractId: focusedContractId !== 'all' ? focusedContractId : undefined,
          }),
        }
      );

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error || `Server error (HTTP ${res.status})`);
      }

      if (!res.body) {
        throw new Error('Streaming response body unavailable.');
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';

      const processEventBlock = (block: string) => {
        const lines = block.split('\n');
        let eventName = 'message';
        let dataLine = '';
        for (const line of lines) {
          if (line.startsWith('event:')) {
            eventName = line.slice(6).trim();
          } else if (line.startsWith('data:')) {
            dataLine += line.slice(5).trim();
          }
        }
        if (!dataLine) return;
        let payload: any;
        try {
          payload = JSON.parse(dataLine);
        } catch {
          return;
        }

        if (eventName === 'userMessage' && payload.message) {
          setMessages((prev) =>
            prev.map((m) => (m.id === tempUserId ? payload.message : m))
          );
        } else if (eventName === 'title' && payload.title) {
          setConversations((prev) =>
            prev.map((c) =>
              c.id === params.convId
                ? { ...c, title: payload.title, updatedAt: new Date().toISOString() }
                : c
            )
          );
        } else if (eventName === 'tool' && payload.toolName) {
          setActiveToolLabel(
            TOOL_STATUS_LABELS[payload.toolName] || 'Checking Contract Guard records...'
          );
        } else if (eventName === 'delta' && typeof payload.text === 'string') {
          setActiveToolLabel(null);
          setMessages((prev) =>
            prev.map((m) =>
              m.id === tempBotId ? { ...m, content: m.content + payload.text } : m
            )
          );
        } else if (eventName === 'done') {
          setActiveToolLabel(null);
          if (payload.message) {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === tempBotId ? { ...payload.message, isStreaming: false } : m
              )
            );
          } else {
            setMessages((prev) =>
              prev
                .map((m) => (m.id === tempBotId ? { ...m, isStreaming: false } : m))
                .filter((m) => m.id !== tempBotId || m.content.trim().length > 0)
            );
          }
        } else if (eventName === 'error') {
          const msg = payload.error || 'Ask AI could not complete this request.';
          setErrorBanner(msg);
          setRetryPayload({ text: params.messageText, fileIds: params.fileIds });
          setMessages((prev) =>
            prev.map((m) =>
              m.id === tempBotId
                ? {
                    ...m,
                    content: `**Unable to complete request:** ${msg}`,
                    isStreaming: false,
                    isError: true,
                  }
                : m
            )
          );
        }
      };

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const blocks = buffer.split('\n\n');
        buffer = blocks.pop() || '';
        for (const block of blocks) {
          if (block.trim()) processEventBlock(block);
        }
      }

      if (buffer.trim()) {
        processEventBlock(buffer);
      }

      // Refresh sidebar order/timestamps quietly
      fetchConversations(searchQuery);
    } catch (err: any) {
      if (err?.name === 'AbortError') {
        setMessages((prev) =>
          prev
            .map((m) => (m.id === tempBotId ? { ...m, isStreaming: false } : m))
            .filter((m) => m.id !== tempBotId || m.content.trim().length > 0)
        );
      } else {
        const msg =
          err?.message || 'Network connection lost while contacting Ask AI. Please retry.';
        setErrorBanner(msg);
        setRetryPayload({ text: params.messageText, fileIds: params.fileIds });
        setMessages((prev) =>
          prev.map((m) =>
            m.id === tempBotId
              ? {
                  ...m,
                  content: `**Connection error:** ${msg}`,
                  isStreaming: false,
                  isError: true,
                }
              : m
          )
        );
      }
    } finally {
      abortControllerRef.current = null;
      setIsStreaming(false);
      setActiveToolLabel(null);
    }
  };

  const handleSend = async (textOverride?: string) => {
    const textToSend = (textOverride !== undefined ? textOverride : input).trim();
    const readyUploads = pendingUploads.filter((u) => u.status === 'ready' && u.uploaded);
    if ((!textToSend && readyUploads.length === 0) || isStreaming) return;

    if (!isAuthenticated || !currentUser?.email) {
      setErrorBanner('Please sign in to chat with Contract Guard AI.');
      return;
    }

    if (textOverride === undefined) setInput('');
    const currentUploadsSnapshot = [...readyUploads];
    setPendingUploads([]);

    try {
      const convId = await ensureConversationId();
      await streamResponseForConversation({
        convId,
        messageText: textToSend,
        fileIds: currentUploadsSnapshot.map((u) => u.uploaded!.id),
        optimisticAttachments: currentUploadsSnapshot,
      });
    } catch (err: any) {
      setErrorBanner(err?.message || 'Failed to send message.');
    }
  };

  const handleStopGenerating = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsStreaming(false);
    setActiveToolLabel(null);
  };

  const handleRegenerate = async (assistantMessageId: string) => {
    if (!activeConversationId || isStreaming) return;
    const idx = messages.findIndex((m) => m.id === assistantMessageId);
    if (idx < 0) return;

    // Find preceding user message
    let precedingUser: AskAiMessage | null = null;
    for (let i = idx - 1; i >= 0; i--) {
      if (messages[i].role === 'user') {
        precedingUser = messages[i];
        break;
      }
    }
    if (!precedingUser) return;

    // Truncate assistant message (and anything after it) from DB
    if (!assistantMessageId.startsWith('temp-')) {
      try {
        await fetch(
          `/api/ask-ai/conversations/${encodeURIComponent(
            activeConversationId
          )}/truncate/${encodeURIComponent(assistantMessageId)}`,
          { method: 'POST', headers: authHeaders() }
        );
      } catch {
        // continue gracefully
      }
    }
    setMessages((prev) => prev.slice(0, idx));

    await streamResponseForConversation({
      convId: activeConversationId,
      messageText: precedingUser.content,
      fileIds: precedingUser.attachments.map((a) => a.id),
      skipUserPersist: true,
    });
  };

  const handleEditAndResend = async (userMessageId: string, newContent: string) => {
    if (!activeConversationId || isStreaming) return;
    const idx = messages.findIndex((m) => m.id === userMessageId);
    if (idx < 0) return;
    const originalAttachments = messages[idx].attachments || [];

    if (!userMessageId.startsWith('temp-')) {
      try {
        await fetch(
          `/api/ask-ai/conversations/${encodeURIComponent(
            activeConversationId
          )}/truncate/${encodeURIComponent(userMessageId)}`,
          { method: 'POST', headers: authHeaders() }
        );
      } catch {
        // continue gracefully
      }
    }
    setMessages((prev) => prev.slice(0, idx));

    await streamResponseForConversation({
      convId: activeConversationId,
      messageText: newContent,
      fileIds: originalAttachments.map((a) => a.id),
      optimisticAttachments: originalAttachments.map((att) => ({
        tempId: att.id,
        fileName: att.fileName,
        fileExt: att.fileExt,
        fileSize: att.fileSize,
        isImage: att.isImage,
        previewDataUrl: att.previewDataUrl,
        progress: 100,
        status: 'ready',
        uploaded: att,
      })),
    });
  };

  const handleDeleteMessage = async (messageId: string) => {
    if (!activeConversationId) return;
    setMessages((prev) => prev.filter((m) => m.id !== messageId));
    try {
      await fetch(
        `/api/ask-ai/conversations/${encodeURIComponent(
          activeConversationId
        )}/messages/${encodeURIComponent(messageId)}`,
        { method: 'DELETE', headers: authHeaders() }
      );
    } catch {
      // ignore
    }
  };

  // ============================================================================
  // EXPORT (PDF & TXT) AND SECURE SHARING
  // ============================================================================

  const activeConversation = conversations.find((c) => c.id === activeConversationId) || null;
  const activeTitle = activeConversation?.title || 'New Chat';

  const handleExportTxt = () => {
    setShowExportMenu(false);
    if (messages.length === 0) return;

    const lines = [
      `Contract Guard AI — Conversation Transcript`,
      `Title: ${activeTitle}`,
      `Exported: ${new Date().toLocaleString()}`,
      `Organization: ${companyName}`,
      `============================================================`,
      '',
    ];

    for (const msg of messages) {
      const speaker = msg.role === 'user' ? currentUser?.name || 'User' : 'Contract Guard AI';
      const time = new Date(msg.createdAt).toLocaleString();
      lines.push(`[${time}] ${speaker}:`);
      if (msg.attachments.length > 0) {
        lines.push(
          `Attachments: ${msg.attachments.map((a) => a.fileName).join(', ')}`
        );
      }
      lines.push(msg.content);
      lines.push('');
      lines.push('------------------------------------------------------------');
      lines.push('');
    }

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeTitle.replace(/[^\w\-]+/g, '_').slice(0, 40)}_AskAI.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleExportPdf = () => {
    setShowExportMenu(false);
    if (messages.length === 0) return;

    const doc = new jsPDF({ unit: 'pt', format: 'a4' });
    const margin = 44;
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const maxWidth = pageWidth - margin * 2;
    let y = margin;

    const ensureSpace = (needed: number) => {
      if (y + needed > pageHeight - margin) {
        doc.addPage();
        y = margin;
      }
    };

    // Header
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.setTextColor(11, 21, 40);
    doc.text('Contract Guard AI — Conversation Report', margin, y);
    y += 22;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139);
    doc.text(`Title: ${activeTitle}`, margin, y);
    y += 14;
    doc.text(`Organization: ${companyName} · Exported ${new Date().toLocaleString()}`, margin, y);
    y += 16;

    doc.setDrawColor(203, 213, 225);
    doc.line(margin, y, pageWidth - margin, y);
    y += 20;

    for (const msg of messages) {
      const speaker = msg.role === 'user' ? currentUser?.name || 'User' : 'Contract Guard AI';
      const time = new Date(msg.createdAt).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });

      ensureSpace(36);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.setTextColor(msg.role === 'user' ? 11 : 30, msg.role === 'user' ? 21 : 58, msg.role === 'user' ? 40 : 138);
      doc.text(`${speaker} (${time})`, margin, y);
      y += 15;

      if (msg.attachments.length > 0) {
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(9);
        doc.setTextColor(100, 116, 139);
        const attLine = `Attached: ${msg.attachments.map((a) => a.fileName).join(', ')}`;
        const wrappedAtt = doc.splitTextToSize(attLine, maxWidth);
        for (const l of wrappedAtt) {
          ensureSpace(13);
          doc.text(l, margin, y);
          y += 13;
        }
      }

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(30, 41, 59);
      const cleanBody = msg.content.replace(/\*\*/g, '').replace(/###\s*/g, '');
      const wrapped = doc.splitTextToSize(cleanBody, maxWidth);
      for (const line of wrapped) {
        ensureSpace(14);
        doc.text(line, margin, y);
        y += 14;
      }

      y += 12;
    }

    doc.save(`${activeTitle.replace(/[^\w\-]+/g, '_').slice(0, 40)}_AskAI.pdf`);
  };

  const handleOpenShareModal = async () => {
    if (!activeConversationId) return;
    setShowShareModal(true);
    setShareCopied(false);
    if (activeConversation?.isShared && activeConversation.shareToken) {
      setShareUrl(
        `${window.location.origin}${window.location.pathname}?askai_share=${activeConversation.shareToken}`
      );
    } else {
      setShareUrl(null);
    }
  };

  const handleCreateShareLink = async () => {
    if (!activeConversationId) return;
    setIsSharingBusy(true);
    try {
      const res = await fetch(
        `/api/ask-ai/conversations/${encodeURIComponent(activeConversationId)}/share`,
        { method: 'POST', headers: authHeaders() }
      );
      const data = await res.json();
      if (res.ok && data.success && data.shareToken) {
        const link = `${window.location.origin}${window.location.pathname}?askai_share=${data.shareToken}`;
        setShareUrl(link);
        setConversations((prev) =>
          prev.map((c) =>
            c.id === activeConversationId
              ? { ...c, isShared: true, shareToken: data.shareToken }
              : c
          )
        );
      }
    } finally {
      setIsSharingBusy(false);
    }
  };

  const handleRevokeShareLink = async () => {
    if (!activeConversationId) return;
    setIsSharingBusy(true);
    try {
      const res = await fetch(
        `/api/ask-ai/conversations/${encodeURIComponent(activeConversationId)}/share`,
        { method: 'DELETE', headers: authHeaders() }
      );
      if (res.ok) {
        setShareUrl(null);
        setConversations((prev) =>
          prev.map((c) =>
            c.id === activeConversationId ? { ...c, isShared: false, shareToken: null } : c
          )
        );
      }
    } finally {
      setIsSharingBusy(false);
    }
  };

  // Find last assistant message index for Regenerate button
  let lastAssistantIndex = -1;
  for (let i = messages.length - 1; i >= 0; i--) {
    if (messages[i].role === 'model') {
      lastAssistantIndex = i;
      break;
    }
  }

  // ============================================================================
  // SHARED CONVERSATION READ-ONLY VIEWER (When ?askai_share=token is present)
  // ============================================================================
  const sharedModal = sharedViewData && (
    <div
      role="dialog"
      aria-label="Shared Conversation"
      className="fixed inset-0 z-[85] bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="w-full max-w-3xl max-h-[86vh] bg-white rounded-2xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-[#F7F8FA]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-[#0B1528] text-white flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4 text-[#E8836B]" />
            </div>
            <div className="min-w-0">
              <h2 className="font-semibold text-sm text-[#0B1528] truncate">
                {sharedViewData.conversation.title}
              </h2>
              <p className="text-[11px] text-slate-500">
                Read-only shared Contract Guard AI conversation
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setSharedViewData(null);
              const url = new URL(window.location.href);
              url.searchParams.delete('askai_share');
              window.history.replaceState({}, '', url.toString());
            }}
            className="p-2 rounded-lg text-slate-500 hover:text-[#0B1528] hover:bg-slate-200/70 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
          {sharedViewData.messages.map((m) => (
            <MessageBubble
              key={m.id}
              message={m}
              contracts={contracts}
              darkMode={false}
              isLastAssistant={false}
              isStreamingGlobal={true}
              userDisplayName="User"
              onRegenerate={() => {}}
              onEditAndResend={() => {}}
              onDeleteMessage={() => {}}
            />
          ))}
        </div>
      </div>
    </div>
  );

  // ============================================================================
  // FLOATING LAUNCHER BUTTON (When Workspace Is Closed)
  // ============================================================================
  if (!isOpen) {
    return (
      <>
        {sharedModal}
        <button
          id="ask-ai-floating-btn"
          type="button"
          onClick={() => onOpen && onOpen()}
          aria-label="Open Contract Guard Ask AI"
          className="fixed bottom-5 right-5 sm:bottom-6 sm:right-6 z-40 group flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-[#0B1528] hover:bg-[#162642] text-white border border-slate-700/60 shadow-lg hover:shadow-xl transition-all duration-200 hover:-translate-y-0.5 active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B1528] focus-visible:ring-offset-2"
        >
          <Sparkles className="w-4 h-4 text-[#E8836B]" />
          <span className="text-sm font-semibold tracking-tight">Ask AI</span>
        </button>
      </>
    );
  }

  // ============================================================================
  // FULL CHATGPT-STYLE WORKSPACE OVERLAY
  // ============================================================================
  return (
    <>
      {sharedModal}
      <div
        role="dialog"
        aria-label="Contract Guard AI Assistant"
        onDragOver={(e) => {
          e.preventDefault();
          setIsDraggingOver(true);
        }}
        onDragLeave={(e) => {
          if (e.currentTarget.contains(e.relatedTarget as Node)) return;
          setIsDraggingOver(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          setIsDraggingOver(false);
          if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            handleFilesSelected(e.dataTransfer.files);
          }
        }}
        className={`fixed inset-0 z-[60] flex overflow-hidden transition-colors ${
          darkMode ? 'bg-[#0B0F1A] text-slate-100' : 'bg-white text-slate-900'
        }`}
      >
        {/* Drag & Drop File Upload Overlay */}
        {isDraggingOver && (
          <div className="fixed inset-0 z-[75] bg-[#0B1528]/80 backdrop-blur-xs flex items-center justify-center p-6 pointer-events-none">
            <div className="max-w-md w-full rounded-2xl border-2 border-dashed border-sky-400 bg-[#0B1528]/90 p-8 text-center text-white space-y-2">
              <UploadCloud className="w-10 h-10 mx-auto text-sky-300" />
              <h3 className="text-base font-semibold">Drop files or images to upload</h3>
              <p className="text-xs text-slate-300">
                PDF, DOC, DOCX, TXT, CSV, XLS, XLSX, JPG, JPEG, or PNG (up to 15 MB each)
              </p>
            </div>
          </div>
        )}

        {/* Left Sidebar — Persistent Chat History */}
        <ChatSidebar
          conversations={conversations}
          activeConversationId={activeConversationId}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onSelectConversation={handleSelectConversation}
          onNewChat={handleNewChat}
          onRenameConversation={handleRenameConversation}
          onDeleteConversation={handleDeleteConversation}
          onClearAllHistory={handleClearAllHistory}
          isOpen={sidebarOpen}
          onCloseMobile={() => {
            if (window.innerWidth < 1024) setSidebarOpen(false);
          }}
          onCollapseDesktop={() => setSidebarOpen(false)}
          darkMode={darkMode}
          onToggleDarkMode={() => setDarkMode((d) => !d)}
          isLoadingList={isLoadingList}
        />

        {/* Main Center Conversation Area */}
        <div className="flex-1 flex flex-col min-w-0 h-full">
          {/* Top Minimal Toolbar */}
          <header
            className={`h-14 shrink-0 px-3 sm:px-5 border-b flex items-center justify-between gap-2 transition-colors ${
              darkMode
                ? 'bg-[#0B0F1A] border-slate-800/90'
                : 'bg-white border-slate-200/90'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              {!sidebarOpen && (
                <button
                  type="button"
                  onClick={() => setSidebarOpen(true)}
                  className={`p-2 rounded-xl transition-colors cursor-pointer ${
                    darkMode
                      ? 'text-slate-300 hover:text-white hover:bg-slate-800'
                      : 'text-slate-600 hover:text-[#0B1528] hover:bg-slate-100'
                  }`}
                  title="Expand sidebar"
                  aria-label="Expand sidebar"
                >
                  <PanelLeftOpen className="w-4.5 h-4.5" />
                </button>
              )}

              <div className="min-w-0">
                <h1
                  className={`text-sm font-semibold truncate ${
                    darkMode ? 'text-white' : 'text-[#0B1528]'
                  }`}
                >
                  {activeConversation ? activeConversation.title : 'Contract Guard AI'}
                </h1>
              </div>

              {/* Contract Scope Selector */}
              <div
                className={`hidden md:flex items-center gap-1.5 ml-2 px-2.5 py-1 rounded-xl border text-xs ${
                  darkMode
                    ? 'bg-slate-900 border-slate-800 text-slate-300'
                    : 'bg-[#F7F8FA] border-slate-200 text-slate-700'
                }`}
              >
                <Layers className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <select
                  value={focusedContractId}
                  onChange={(e) => setFocusedContractId(e.target.value)}
                  aria-label="Contract database scope"
                  className={`bg-transparent text-xs font-medium max-w-[200px] truncate focus:outline-none cursor-pointer ${
                    darkMode ? 'text-slate-200' : 'text-slate-700'
                  }`}
                >
                  <option
                    value="all"
                    className={darkMode ? 'bg-slate-900 text-slate-100' : 'bg-white text-slate-900'}
                  >
                    All Contracts ({contracts.length})
                  </option>
                  {contracts.map((c) => (
                    <option
                      key={c.id}
                      value={c.id}
                      className={darkMode ? 'bg-slate-900 text-slate-100' : 'bg-white text-slate-900'}
                    >
                      {c.name} ({c.contractNumber})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Right Toolbar Actions */}
            <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
              {/* Export Menu (PDF / TXT) */}
              {messages.length > 0 && (
                <div className="relative" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    onClick={() => setShowExportMenu((v) => !v)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                      darkMode
                        ? 'border-slate-800 text-slate-300 hover:bg-slate-800 hover:text-white'
                        : 'border-slate-200 text-slate-700 hover:bg-slate-100 hover:text-[#0B1528]'
                    }`}
                    title="Export conversation"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Export</span>
                  </button>
                  {showExportMenu && (
                    <div
                      className={`absolute right-0 mt-1.5 w-44 rounded-xl border shadow-xl p-1.5 z-30 ${
                        darkMode
                          ? 'bg-[#111827] border-slate-700 text-slate-200'
                          : 'bg-white border-slate-200 text-slate-800'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={handleExportPdf}
                        className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium cursor-pointer ${
                          darkMode ? 'hover:bg-slate-800' : 'hover:bg-slate-100'
                        }`}
                      >
                        <FileText className="w-3.5 h-3.5 text-rose-500" />
                        <span>Export as PDF</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleExportTxt}
                        className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium cursor-pointer ${
                          darkMode ? 'hover:bg-slate-800' : 'hover:bg-slate-100'
                        }`}
                      >
                        <FileText className="w-3.5 h-3.5 text-slate-500" />
                        <span>Export as TXT</span>
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Share Conversation */}
              {activeConversationId && messages.length > 0 && (
                <button
                  type="button"
                  onClick={handleOpenShareModal}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                    darkMode
                      ? 'border-slate-800 text-slate-300 hover:bg-slate-800 hover:text-white'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-100 hover:text-[#0B1528]'
                  }`}
                  title="Share conversation securely"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Share</span>
                </button>
              )}

              {/* Clear Current Conversation */}
              {messages.length > 0 && !isStreaming && (
                <button
                  type="button"
                  onClick={handleClearCurrentConversation}
                  className={`p-2 rounded-xl transition-colors cursor-pointer ${
                    darkMode
                      ? 'text-slate-400 hover:text-rose-400 hover:bg-slate-800'
                      : 'text-slate-500 hover:text-rose-600 hover:bg-rose-50'
                  }`}
                  title="Clear messages in this conversation"
                  aria-label="Clear conversation"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}

              {/* Light / Dark Mode Toggle */}
              <button
                type="button"
                onClick={() => setDarkMode((d) => !d)}
                className={`p-2 rounded-xl transition-colors cursor-pointer ${
                  darkMode
                    ? 'text-slate-300 hover:text-white hover:bg-slate-800'
                    : 'text-slate-600 hover:text-[#0B1528] hover:bg-slate-100'
                }`}
                title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                aria-label="Toggle theme"
              >
                {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>

              {/* Close Back to Contract Guard */}
              <button
                type="button"
                onClick={onClose}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                  darkMode
                    ? 'bg-slate-800 hover:bg-slate-700 text-slate-100'
                    : 'bg-slate-100 hover:bg-slate-200 text-[#0B1528]'
                }`}
                title="Return to Contract Guard"
              >
                <X className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Close</span>
              </button>
            </div>
          </header>

          {/* Error Banner with Network Failure Recovery */}
          {errorBanner && (
            <div
              className={`px-4 py-2.5 border-b text-xs flex items-center justify-between gap-3 shrink-0 ${
                darkMode
                  ? 'bg-rose-950/50 border-rose-900 text-rose-200'
                  : 'bg-rose-50 border-rose-200 text-rose-900'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span className="truncate">{errorBanner}</span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {retryPayload && !isStreaming && (
                  <button
                    type="button"
                    onClick={() => {
                      const p = retryPayload;
                      setRetryPayload(null);
                      if (activeConversationId) {
                        streamResponseForConversation({
                          convId: activeConversationId,
                          messageText: p.text,
                          fileIds: p.fileIds,
                          skipUserPersist: true,
                        });
                      } else {
                        handleSend(p.text);
                      }
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Retry</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setErrorBanner(null)}
                  className="p-1 opacity-70 hover:opacity-100 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Unauthenticated Gate */}
          {!isAuthenticated || !currentUser?.email ? (
            <div className="flex-1 flex items-center justify-center p-6">
              <div
                className={`max-w-md w-full rounded-2xl border p-8 text-center space-y-4 ${
                  darkMode
                    ? 'bg-[#111827] border-slate-800'
                    : 'bg-[#F8F9FB] border-slate-200'
                }`}
              >
                <div className="w-12 h-12 rounded-2xl bg-[#0B1528] text-white mx-auto flex items-center justify-center">
                  <Lock className="w-5 h-5" />
                </div>
                <div className="space-y-1.5">
                  <h2 className="text-lg font-semibold">Sign in to use Contract Guard AI</h2>
                  <p className={`text-sm ${darkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                    Your conversations, contracts, and uploaded documents are securely isolated
                    to your authenticated Contract Guard account.
                  </p>
                </div>
                {onOpenAuth && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenAuth('login');
                    }}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B1528] hover:bg-[#162642] text-white text-sm font-semibold cursor-pointer"
                  >
                    <span>Sign In</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ) : (
            <>
              {/* Center Conversation Scroll Region */}
              <div className="flex-1 overflow-y-auto">
                {isLoadingMessages ? (
                  <div className="h-full flex items-center justify-center">
                    <div className="flex items-center gap-2.5 text-sm text-slate-400">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Loading conversation...</span>
                    </div>
                  </div>
                ) : messages.length === 0 ? (
                  /* ChatGPT-Style Welcome Screen */
                  <div className="min-h-full flex flex-col items-center justify-center px-4 py-12">
                    <div className="max-w-2xl w-full text-center space-y-8">
                      <div className="space-y-3">
                        <div className="w-12 h-12 rounded-2xl bg-[#0B1528] text-white mx-auto flex items-center justify-center shadow-sm">
                          <ShieldCheck className="w-6 h-6 text-[#E8836B]" />
                        </div>
                        <h2
                          className={`text-2xl sm:text-3xl font-bold tracking-tight ${
                            darkMode ? 'text-white' : 'text-[#0B1528]'
                          }`}
                        >
                          Hello! Welcome to Contract Guard AI.
                        </h2>
                        <p
                          className={`text-sm sm:text-base max-w-xl mx-auto leading-relaxed ${
                            darkMode ? 'text-slate-400' : 'text-slate-600'
                          }`}
                        >
                          Your intelligent assistant for managing, understanding, and monitoring
                          contracts.
                        </p>
                      </div>

                      {/* 6 Suggested Questions Grid */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-left">
                        {WELCOME_SUGGESTED_QUESTIONS.map((question) => (
                          <button
                            key={question}
                            type="button"
                            onClick={() => handleSend(question)}
                            className={`group flex items-center justify-between gap-3 px-4 py-3.5 rounded-xl border text-sm font-medium transition-all cursor-pointer ${
                              darkMode
                                ? 'bg-[#111827] hover:bg-[#17233B] border-slate-800 hover:border-slate-700 text-slate-200'
                                : 'bg-[#F8F9FB] hover:bg-white border-slate-200 hover:border-[#0B1528]/30 text-[#0B1528] hover:shadow-xs'
                            }`}
                          >
                            <span>{question}</span>
                            <ArrowRight
                              className={`w-4 h-4 shrink-0 transition-transform group-hover:translate-x-0.5 ${
                                darkMode ? 'text-slate-500 group-hover:text-sky-400' : 'text-slate-400 group-hover:text-[#0B1528]'
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  /* Active Messages Stream */
                  <div className="pb-6">
                    {messages.map((msg, idx) => (
                      <MessageBubble
                        key={msg.id}
                        message={msg}
                        contracts={contracts}
                        darkMode={darkMode}
                        isLastAssistant={idx === lastAssistantIndex}
                        isStreamingGlobal={isStreaming}
                        userDisplayName={currentUser.name || 'You'}
                        onSelectContract={(contract) => {
                          if (onSelectContract) {
                            onClose();
                            onSelectContract(contract);
                          }
                        }}
                        onRegenerate={handleRegenerate}
                        onEditAndResend={handleEditAndResend}
                        onDeleteMessage={handleDeleteMessage}
                      />
                    ))}

                    {/* Live Database Tool Lookup Indicator */}
                    {isStreaming && activeToolLabel && (
                      <div className="max-w-3xl mx-auto px-4 sm:px-6 pb-2">
                        <div
                          className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs ${
                            darkMode
                              ? 'bg-slate-900 border-slate-800 text-slate-300'
                              : 'bg-[#F7F8FA] border-slate-200 text-slate-600'
                          }`}
                        >
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0B1528] dark:text-sky-400" />
                          <span>{activeToolLabel}</span>
                        </div>
                      </div>
                    )}

                    <div ref={messagesEndRef} />
                  </div>
                )}
              </div>

              {/* Fixed Bottom Message Input Composer */}
              <ChatComposer
                value={input}
                onChange={setInput}
                onSend={() => handleSend()}
                onStopGenerating={handleStopGenerating}
                isStreaming={isStreaming}
                language={language}
                onLanguageChange={handleLanguageChange}
                pendingUploads={pendingUploads}
                onFilesSelected={handleFilesSelected}
                onRemovePendingUpload={handleRemovePendingUpload}
                onTranscribeAudioFallback={handleTranscribeAudioFallback}
                darkMode={darkMode}
              />
            </>
          )}
        </div>

        {/* Secure Share Modal */}
        {showShareModal && (
          <div
            className="fixed inset-0 z-[80] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setShowShareModal(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className={`w-full max-w-md rounded-2xl border p-5 shadow-2xl space-y-4 ${
                darkMode
                  ? 'bg-[#111827] border-slate-700 text-slate-100'
                  : 'bg-white border-slate-200 text-slate-900'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Link2 className="w-4 h-4 text-[#0B1528] dark:text-sky-400" />
                  <h3 className="font-semibold text-sm">Share Conversation Securely</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowShareModal(false)}
                  className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className={`text-xs leading-relaxed ${darkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                Create a read-only link for this conversation. Your private account details and
                other chats remain protected, and you can revoke the link anytime.
              </p>

              {shareUrl ? (
                <div className="space-y-3">
                  <div
                    className={`flex items-center gap-2 p-2 rounded-xl border ${
                      darkMode
                        ? 'bg-slate-900 border-slate-700'
                        : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <input
                      type="text"
                      readOnly
                      value={shareUrl}
                      className="flex-1 text-xs bg-transparent focus:outline-none truncate font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(shareUrl);
                        setShareCopied(true);
                        setTimeout(() => setShareCopied(false), 2000);
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0B1528] hover:bg-[#162642] text-white text-xs font-medium cursor-pointer shrink-0"
                    >
                      {shareCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{shareCopied ? 'Copied' : 'Copy Link'}</span>
                    </button>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <button
                      type="button"
                      disabled={isSharingBusy}
                      onClick={handleRevokeShareLink}
                      className="text-xs font-medium text-rose-600 hover:underline cursor-pointer disabled:opacity-50"
                    >
                      Revoke Share Link
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowShareModal(false)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-medium border cursor-pointer ${
                        darkMode
                          ? 'border-slate-700 hover:bg-slate-800'
                          : 'border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      Done
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowShareModal(false)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-medium border cursor-pointer ${
                      darkMode
                        ? 'border-slate-700 hover:bg-slate-800'
                        : 'border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={isSharingBusy}
                    onClick={handleCreateShareLink}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0B1528] hover:bg-[#162642] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                  >
                    {isSharingBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Create Read-Only Link</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );
};
