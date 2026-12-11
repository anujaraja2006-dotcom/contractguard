import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Sparkles,
  X,
  Send,
  Bot,
  User as UserIcon,
  Copy,
  Check,
  Trash2,
  FileText,
  AlertTriangle,
  ExternalLink,
  Layers,
  Paperclip,
  Maximize2,
  Minimize2,
  ShieldAlert,
  Calendar,
  CreditCard,
  CheckSquare,
  FileWarning,
  UploadCloud,
  Lock,
  MessageSquare,
  Database,
  Loader2,
} from 'lucide-react';
import { Contract, ContractDocument, UserProfile } from '../types';
import { IndianLanguage } from '../i18n/languages';
import { fileToBase64 } from '../utils/documentProcessor';

export interface RiskyClauseFlag {
  clauseTitle: string;
  severity: 'High' | 'Medium' | 'Low';
  excerpt: string;
  reasonForHumanReview: string;
}

export interface DocumentIntelligenceAnalysis {
  documentId: string;
  fileName: string;
  fileType: 'pdf' | 'docx';
  uploadedAt: string;
  documentTitle: string;
  contractSummary: string;
  parties: string[];
  importantDates: {
    effectiveDate: string;
    expiryDate: string;
    renewalDate: string;
    noticePeriod: string;
    otherKeyDates: string[];
  };
  renewalConditions: string;
  paymentTerms: string;
  partyResponsibilities?: string[];
  keyObligations: string[];
  terminationClauses: string;
  confidentialityClauses?: string;
  riskyClausesForReview: RiskyClauseFlag[];
  recommendedActions?: string[];
}

interface AIAssistantDrawerProps {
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

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
  citedContractIds?: string[];
  toolsUsed?: string[];
  documentAnalysis?: DocumentIntelligenceAnalysis;
  isError?: boolean;
}

interface AttachedDocument {
  id: string;
  fileName: string;
  fileType: 'pdf' | 'docx';
  analysis: DocumentIntelligenceAnalysis;
}

const MAX_CLIENT_UPLOAD_BYTES = 15 * 1024 * 1024; // 15 MB

function formatNowTime(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

// ============================================================================
// SAFE PURE-REACT MARKDOWN RENDERER (Zero dangerouslySetInnerHTML)
// ============================================================================

function renderInlineNodes(
  text: string,
  contracts: Contract[],
  onSelectContract?: (contract: Contract) => void
): React.ReactNode[] {
  // Tokenize bold (**...**), italic (*...*), inline code (`...`), and [Contract: ...]
  const tokenRegex =
    /(\*\*[^*]+\*\*|`[^`]+`|\[(?:Contract:\s*)?[A-Za-z0-9\-_]+\]|\*[^*\n]+\*)/g;

  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      const inner = token.slice(2, -2);
      parts.push(
        <strong key={`b-${keyIdx++}`} className="font-semibold text-[#0B1528]">
          {renderInlineNodes(inner, contracts, onSelectContract)}
        </strong>
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(
        <code
          key={`c-${keyIdx++}`}
          className="px-1.5 py-0.5 rounded bg-blue-100/70 text-[#0B1528] font-mono text-[11px]"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('[') && token.endsWith(']')) {
      const inner = token.slice(1, -1).replace(/^Contract:\s*/i, '').trim();
      const matchedContract = contracts.find(
        (c) =>
          c.contractNumber.toLowerCase() === inner.toLowerCase() ||
          c.id.toLowerCase() === inner.toLowerCase()
      );
      if (matchedContract && onSelectContract) {
        parts.push(
          <button
            key={`cit-${keyIdx++}`}
            type="button"
            onClick={() => onSelectContract(matchedContract)}
            className="inline-flex items-center gap-1 mx-0.5 px-1.5 py-0.5 rounded-md text-[11px] font-mono font-semibold bg-blue-100 hover:bg-blue-200 text-[#1E3A8A] border border-blue-200 transition-colors cursor-pointer align-baseline"
            title={`Open ${matchedContract.name}`}
          >
            <span>{matchedContract.contractNumber}</span>
            <ExternalLink className="w-2.5 h-2.5" />
          </button>
        );
      } else {
        parts.push(
          <span
            key={`tag-${keyIdx++}`}
            className="inline-flex items-center mx-0.5 px-1.5 py-0.5 rounded-md text-[11px] font-mono font-semibold bg-blue-50 text-[#1E3A8A] border border-blue-200"
          >
            {inner}
          </span>
        );
      }
    } else if (token.startsWith('*') && token.endsWith('*')) {
      parts.push(
        <em key={`i-${keyIdx++}`} className="italic text-slate-700">
          {token.slice(1, -1)}
        </em>
      );
    } else {
      parts.push(token);
    }

    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return parts;
}

const SafeMarkdownContent: React.FC<{
  text: string;
  contracts: Contract[];
  onSelectContract?: (contract: Contract) => void;
}> = ({ text, contracts, onSelectContract }) => {
  const lines = text.split('\n');
  const elements: React.ReactNode[] = [];

  const parseTableRow = (rowLine: string): string[] =>
    rowLine
      .trim()
      .replace(/^\|/, '')
      .replace(/\|$/, '')
      .split('|')
      .map((cell) => cell.trim());

  const isSeparatorRow = (rowLine: string): boolean =>
    /^\|?[\s:-]+\|[\s|:-]*$/.test(rowLine.trim());

  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();

    if (!trimmed) {
      elements.push(<div key={`sp-${i}`} className="h-1" />);
      continue;
    }

    // Markdown table block detection
    if (
      trimmed.includes('|') &&
      i + 1 < lines.length &&
      isSeparatorRow(lines[i + 1])
    ) {
      const headers = parseTableRow(trimmed);
      const bodyRows: string[][] = [];
      let j = i + 2;
      while (j < lines.length && lines[j].trim().includes('|') && lines[j].trim() !== '') {
        bodyRows.push(parseTableRow(lines[j]));
        j++;
      }

      elements.push(
        <div
          key={`tbl-${i}`}
          className="my-2 overflow-x-auto rounded-lg border border-blue-200 bg-white"
        >
          <table className="w-full text-left border-collapse text-[11.5px]">
            <thead>
              <tr className="bg-[#EFF6FF] border-b border-blue-200">
                {headers.map((header, hIdx) => (
                  <th
                    key={hIdx}
                    className="px-2.5 py-1.5 font-bold text-[#0B1528] whitespace-nowrap"
                  >
                    {renderInlineNodes(header, contracts, onSelectContract)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {bodyRows.map((row, rIdx) => (
                <tr
                  key={rIdx}
                  className={
                    rIdx % 2 === 0
                      ? 'bg-white border-b border-blue-50 last:border-b-0'
                      : 'bg-[#F8FBFF] border-b border-blue-50 last:border-b-0'
                  }
                >
                  {headers.map((_, cIdx) => (
                    <td key={cIdx} className="px-2.5 py-1.5 text-slate-700 align-top">
                      {renderInlineNodes(row[cIdx] || '', contracts, onSelectContract)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );

      i = j - 1;
      continue;
    }

    if (trimmed.startsWith('### ')) {
      elements.push(
        <h4
          key={i}
          className="font-bold text-[#0B1528] text-[13.5px] pt-1.5 pb-0.5 tracking-tight"
        >
          {renderInlineNodes(trimmed.replace(/^###\s+/, ''), contracts, onSelectContract)}
        </h4>
      );
      continue;
    }

    if (trimmed.startsWith('## ') || trimmed.startsWith('# ')) {
      elements.push(
        <h3
          key={i}
          className="font-bold text-[#0B1528] text-sm pt-2 pb-0.5 border-b border-blue-100"
        >
          {renderInlineNodes(trimmed.replace(/^#+\s+/, ''), contracts, onSelectContract)}
        </h3>
      );
      continue;
    }

    if (trimmed.startsWith('> ')) {
      elements.push(
        <blockquote
          key={i}
          className="border-l-2 border-[#2563EB] pl-3 py-1 my-1 bg-white/80 rounded-r-lg text-xs text-slate-700 italic"
        >
          {renderInlineNodes(trimmed.replace(/^>\s+/, ''), contracts, onSelectContract)}
        </blockquote>
      );
      continue;
    }

    const numberedMatch = /^(\d+)\.\s+(.*)$/.exec(trimmed);
    if (numberedMatch) {
      elements.push(
        <div key={i} className="flex items-start gap-2 pl-0.5">
          <span className="text-[#1D4ED8] font-bold text-xs mt-0.5 shrink-0 min-w-[16px]">
            {numberedMatch[1]}.
          </span>
          <span className="flex-1">
            {renderInlineNodes(numberedMatch[2], contracts, onSelectContract)}
          </span>
        </div>
      );
      continue;
    }

    if (trimmed.startsWith('- ') || trimmed.startsWith('* ') || trimmed.startsWith('• ')) {
      const content = trimmed.replace(/^([\-*•])\s+/, '');
      elements.push(
        <div key={i} className="flex items-start gap-2 pl-1">
          <span className="w-1.5 h-1.5 rounded-full bg-[#2563EB] shrink-0 mt-2" />
          <span className="flex-1">
            {renderInlineNodes(content, contracts, onSelectContract)}
          </span>
        </div>
      );
      continue;
    }

    if (/^[-*_]{3,}$/.test(trimmed)) {
      elements.push(<hr key={i} className="border-blue-100 my-2" />);
      continue;
    }

    elements.push(
      <p key={i} className="text-slate-800">
        {renderInlineNodes(trimmed, contracts, onSelectContract)}
      </p>
    );
  }

  return <div className="space-y-1.5 text-[13px] leading-relaxed text-slate-800">{elements}</div>;
};

// ============================================================================
// STRUCTURED DOCUMENT INTELLIGENCE CARD
// ============================================================================

const DocumentIntelligenceCard: React.FC<{
  analysis: DocumentIntelligenceAnalysis;
  onQuickAsk: (prompt: string) => void;
}> = ({ analysis, onQuickAsk }) => {
  return (
    <div className="mt-2 rounded-xl bg-white border border-blue-200/90 overflow-hidden shadow-2xs text-xs">
      {/* Header */}
      <div className="px-3.5 py-2.5 bg-[#0B1528] text-white flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <FileText className="w-4 h-4 text-blue-300 shrink-0" />
          <div className="min-w-0">
            <div className="font-semibold truncate text-[12.5px]">
              {analysis.documentTitle || analysis.fileName}
            </div>
            <div className="text-[10px] text-blue-200/85 truncate">
              {analysis.fileName} &middot; {analysis.fileType.toUpperCase()} Analyzed
            </div>
          </div>
        </div>
        <span className="px-2 py-0.5 rounded-md bg-blue-500/25 border border-blue-400/35 text-[10px] font-semibold text-blue-100 shrink-0">
          Document AI
        </span>
      </div>

      <div className="p-3.5 space-y-3">
        {/* Contract Overview */}
        <div className="rounded-lg bg-[#F4F8FF] border border-blue-100 p-2.5 space-y-2">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[#1E3A8A] flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-[#2563EB]" />
            <span>Contract Overview</span>
          </div>
          <p className="text-slate-700 leading-relaxed">{analysis.contractSummary}</p>
          {analysis.parties.length > 0 && (
            <div className="text-[11px]">
              <span className="text-slate-500 font-medium">Parties: </span>
              <span className="font-semibold text-[#0B1528]">
                {analysis.parties.join(' & ')}
              </span>
            </div>
          )}
          <div className="grid grid-cols-2 gap-2 text-[11px] pt-1 border-t border-blue-100">
            <div>
              <span className="text-slate-500 block">Start Date</span>
              <span className="font-semibold text-[#0B1528]">
                {analysis.importantDates.effectiveDate}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">End Date</span>
              <span className="font-semibold text-[#0B1528]">
                {analysis.importantDates.expiryDate}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">Renewal Date</span>
              <span className="font-semibold text-[#0B1528]">
                {analysis.importantDates.renewalDate}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">Notice Period</span>
              <span className="font-semibold text-[#0B1528]">
                {analysis.importantDates.noticePeriod}
              </span>
            </div>
          </div>
          <div className="text-[11px] pt-1 border-t border-blue-100">
            <span className="text-slate-500 font-medium block">Renewal Terms</span>
            <span className="text-slate-700 leading-relaxed">{analysis.renewalConditions}</span>
          </div>
        </div>

        {/* Key Terms */}
        <div className="space-y-2">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[#1E3A8A]">
            Key Terms
          </div>

          <div className="rounded-lg bg-slate-50 border border-slate-200/80 p-2.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#1E3A8A] mb-1 flex items-center gap-1.5">
              <CreditCard className="w-3.5 h-3.5 text-[#2563EB]" />
              <span>Payment Terms</span>
            </div>
            <p className="text-slate-700 leading-relaxed">{analysis.paymentTerms}</p>
          </div>

          {analysis.partyResponsibilities && analysis.partyResponsibilities.length > 0 && (
            <div className="rounded-lg bg-slate-50 border border-slate-200/80 p-2.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#1E3A8A] mb-1 flex items-center gap-1.5">
                <CheckSquare className="w-3.5 h-3.5 text-[#2563EB]" />
                <span>Responsibilities</span>
              </div>
              <ul className="space-y-1 text-slate-700">
                {analysis.partyResponsibilities.slice(0, 5).map((item, idx) => (
                  <li key={idx} className="flex items-start gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#2563EB] mt-1.5 shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {analysis.keyObligations.length > 0 && (
            <div className="rounded-lg bg-slate-50 border border-slate-200/80 p-2.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#1E3A8A] mb-1">
                Important Obligations
              </div>
              <ul className="space-y-1 text-slate-700">
                {analysis.keyObligations.slice(0, 5).map((item, idx) => (
                  <li key={idx} className="flex items-start gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#2563EB] mt-1.5 shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="rounded-lg bg-slate-50 border border-slate-200/80 p-2.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#1E3A8A] mb-1">
              Termination Conditions
            </div>
            <p className="text-slate-700 leading-relaxed">{analysis.terminationClauses}</p>
          </div>

          {analysis.confidentialityClauses && (
            <div className="rounded-lg bg-slate-50 border border-slate-200/80 p-2.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#1E3A8A] mb-1">
                Confidentiality
              </div>
              <p className="text-slate-700 leading-relaxed">{analysis.confidentialityClauses}</p>
            </div>
          )}
        </div>

        {/* Potential Risks */}
        {analysis.riskyClausesForReview.length > 0 && (
          <div className="rounded-lg bg-amber-50/70 border border-amber-200 p-2.5 space-y-2">
            <div className="text-[10px] font-bold uppercase tracking-wider text-amber-900 flex items-center gap-1.5">
              <ShieldAlert className="w-3.5 h-3.5 text-amber-700" />
              <span>Potential Risks (Review Recommended)</span>
            </div>
            {analysis.riskyClausesForReview.map((flag, i) => (
              <div
                key={i}
                className="bg-white/90 rounded-md p-2 border border-amber-200/70 space-y-0.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[#0B1528] text-[11.5px]">
                    {flag.clauseTitle}
                  </span>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[9.5px] font-bold uppercase ${
                      flag.severity === 'High'
                        ? 'bg-rose-100 text-rose-800 border border-rose-200'
                        : flag.severity === 'Medium'
                        ? 'bg-amber-100 text-amber-900 border border-amber-200'
                        : 'bg-blue-100 text-blue-800 border border-blue-200'
                    }`}
                  >
                    {flag.severity} Risk
                  </span>
                </div>
                <p className="text-[11px] text-slate-700">{flag.reasonForHumanReview}</p>
                {flag.excerpt && (
                  <p className="text-[10.5px] text-slate-500 italic border-l-2 border-amber-300 pl-2 mt-1">
                    &ldquo;{flag.excerpt}&rdquo;
                  </p>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Recommended Actions */}
        {analysis.recommendedActions && analysis.recommendedActions.length > 0 && (
          <div className="rounded-lg bg-[#EFF6FF] border border-blue-200 p-2.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#1E3A8A] mb-1">
              Recommended Actions
            </div>
            <ul className="space-y-1 text-slate-700">
              {analysis.recommendedActions.slice(0, 5).map((act, idx) => (
                <li key={idx} className="flex items-start gap-1.5">
                  <span className="text-[#1D4ED8] font-bold">{idx + 1}.</span>
                  <span>{act}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Quick follow-up buttons for this document */}
        <div className="pt-1 flex flex-wrap gap-1.5">
          {[
            {
              label: 'Explain in simple English',
              prompt: `Explain ${analysis.fileName} in simple English, highlighting what we must watch out for.`,
            },
            {
              label: 'Actions before expiry',
              prompt: `What actions should I take before ${analysis.fileName} expires or auto-renews?`,
            },
            {
              label: 'Major risks & termination',
              prompt: `Explain the major risks and termination clauses in ${analysis.fileName}.`,
            },
          ].map((btn, i) => (
            <button
              key={i}
              type="button"
              onClick={() => onQuickAsk(btn.prompt)}
              className="px-2 py-1 rounded-lg bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#1E3A8A] border border-blue-200 text-[10.5px] font-semibold transition-colors cursor-pointer"
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// MAIN ASK AI FLOATING WIDGET & CHAT PANEL
// ============================================================================

export const AIAssistantDrawer: React.FC<AIAssistantDrawerProps> = ({
  isOpen,
  onOpen,
  onClose,
  contracts,
  documents = [],
  currentLanguage,
  companyName = 'Contract Guard Organization',
  currentUser,
  isAuthenticated = true,
  onOpenAuth,
  onSelectContract,
}) => {
  const storageKey = useMemo(
    () => `contractguard_askai_history_${currentUser?.id || 'guest'}`,
    [currentUser?.id]
  );

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isUploadingDoc, setIsUploadingDoc] = useState(false);
  const [loadingStatus, setLoadingStatus] = useState('Querying contract database...');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [selectedContractId, setSelectedContractId] = useState<string>('all');
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const [attachedDocs, setAttachedDocs] = useState<AttachedDocument[]>([]);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [authNotice, setAuthNotice] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Compute live portfolio metrics for welcome card
  const portfolioStats = useMemo(() => {
    const now = new Date();
    const todayMidnight = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
    );
    let active = 0;
    let expired = 0;
    let expiring30 = 0;

    for (const c of contracts) {
      const expStr = c.expiryDate || c.endDate || c.renewalDate;
      const expDate = expStr ? new Date(expStr) : null;
      const daysDiff =
        expDate && !Number.isNaN(expDate.getTime())
          ? Math.round((expDate.getTime() - todayMidnight.getTime()) / (1000 * 60 * 60 * 24))
          : null;

      if (c.status === 'Expired' || (daysDiff !== null && daysDiff < 0)) {
        expired++;
      } else {
        active++;
        if (daysDiff !== null && daysDiff >= 0 && daysDiff <= 30) {
          expiring30++;
        }
      }
    }
    return { total: contracts.length, active, expired, expiring30 };
  }, [contracts]);

  const buildWelcomeMessage = (): ChatMessage => ({
    id: 'msg-welcome',
    role: 'model',
    text: `Hello! I'm **Ask AI (Contract Guard AI Assistant)** — here to help you manage, understand, and track your contracts in simple language.

I'm connected to your live Contract Guard repository (**${portfolioStats.total} records**: **${portfolioStats.active} active**, **${portfolioStats.expired} expired**, **${portfolioStats.expiring30} expiring within 30 days**) and can also analyze uploaded **PDF & DOCX** contracts.

- **Contract Questions:** I check your database records and uploaded documents and cite exact sources.
- **General Guidance:** I can also explain legal or business terms and answer general questions, clearly separated from your contract data.

How can I help you today?`,
    timestamp: formatNowTime(),
  });

  // Load persisted chat history on mount or user switch
  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setMessages(parsed);
          return;
        }
      }
    } catch {
      // ignore storage read errors
    }
    setMessages([buildWelcomeMessage()]);
  }, [storageKey]);

  // Persist chat history whenever messages update
  useEffect(() => {
    if (messages.length === 0) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(messages.slice(-40)));
    } catch {
      // ignore storage quota errors
    }
  }, [messages, storageKey]);

  // Auto-scroll to latest message
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isLoading, isUploadingDoc, isOpen]);

  // Auto-focus composer when panel opens
  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => inputRef.current?.focus(), 160);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  const suggestedQuestions = [
    {
      label: 'Upcoming Renewals',
      query: 'Show my upcoming contract renewals and key notice deadlines in a clear table.',
    },
    {
      label: 'Major Risks',
      query: 'What are the major risks and potentially risky clauses across my contracts?',
    },
    {
      label: 'Expiring in 7 / 15 / 30 Days',
      query:
        'Which contracts are expiring in 7, 15, or 30 days, and what actions should I take before they expire?',
    },
    {
      label: 'Summarize a Contract',
      query:
        selectedContractId !== 'all'
          ? 'Summarize this contract in simple English using the structured Contract Overview format.'
          : 'Summarize our most urgent contract in simple English using the structured Contract Overview format.',
    },
    {
      label: 'Compare Two Contracts',
      query: 'Compare our top two software license or vendor contracts side by side in a table.',
    },
    {
      label: 'Explain Legal Terms',
      query:
        'In simple English, what is an evergreen auto-renewal clause and how should businesses manage it?',
    },
  ];

  const buildAuthHeaders = (): Record<string, string> => {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (isAuthenticated && currentUser?.email) {
      headers['x-contractguard-auth'] = 'authenticated';
      headers['x-contractguard-user'] = currentUser.email;
    }
    return headers;
  };

  const handleSendMessage = async (textOverride?: string) => {
    const textToSend = (textOverride ?? input).trim();
    if (!textToSend || isLoading || isUploadingDoc) return;

    setErrorBanner(null);
    setLastFailedPrompt(null);
    setAuthNotice(false);

    const userMsg: ChatMessage = {
      id: `usr-${Date.now()}`,
      role: 'user',
      text: textToSend,
      timestamp: formatNowTime(),
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    if (textOverride === undefined) setInput('');
    setIsLoading(true);
    setLoadingStatus(
      attachedDocs.length > 0
        ? 'Analyzing contract records & attached documents...'
        : 'Querying Contract Guard database...'
    );

    try {
      // Send clean conversation history (excluding welcome placeholder and error messages)
      const historyPayload = messages
        .filter((m) => m.id !== 'msg-welcome' && !m.isError)
        .slice(-10)
        .map((m) => ({
          role: m.role,
          text: m.text,
        }));

      const res = await fetch('/api/ask-ai/chat', {
        method: 'POST',
        headers: buildAuthHeaders(),
        body: JSON.stringify({
          message: textToSend,
          history: historyPayload,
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
          attachedDocIds: attachedDocs.map((d) => d.id),
          companyName,
          language: currentLanguage.englishName,
          focusedContractId: selectedContractId !== 'all' ? selectedContractId : undefined,
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok || !data.success) {
        throw new Error(
          data.error || `Ask AI could not complete this request (HTTP ${res.status}).`
        );
      }

      const botMsg: ChatMessage = {
        id: `bot-${Date.now()}`,
        role: 'model',
        text: data.reply,
        timestamp: formatNowTime(),
        citedContractIds:
          Array.isArray(data.citedContractIds) && data.citedContractIds.length > 0
            ? data.citedContractIds
            : undefined,
        toolsUsed:
          Array.isArray(data.toolsUsed) && data.toolsUsed.length > 0
            ? data.toolsUsed
            : undefined,
      };

      setMessages((prev) => [...prev, botMsg]);
    } catch (err: any) {
      const errMsg =
        err?.message || 'Unable to reach Ask AI right now. Please try again.';
      setErrorBanner(errMsg);
      setLastFailedPrompt(textToSend);
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'model',
          text: `**Request could not be completed:** ${errMsg}`,
          timestamp: formatNowTime(),
          isError: true,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleUploadFile = async (file: File) => {
    setErrorBanner(null);

    if (!isAuthenticated || !currentUser?.email) {
      setAuthNotice(true);
      return;
    }

    const lower = file.name.toLowerCase();
    const isPdf = lower.endsWith('.pdf') || file.type === 'application/pdf';
    const isDocx =
      lower.endsWith('.docx') ||
      file.type ===
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

    if (!isPdf && !isDocx) {
      setErrorBanner('Please upload a PDF (.pdf) or Word (.docx) contract document.');
      return;
    }

    if (file.size > MAX_CLIENT_UPLOAD_BYTES) {
      setErrorBanner('Document exceeds the 15 MB size limit. Please upload a smaller file.');
      return;
    }

    setIsUploadingDoc(true);
    setLoadingStatus(`Extracting & analyzing ${file.name}...`);

    const userNoticeMsg: ChatMessage = {
      id: `usr-doc-${Date.now()}`,
      role: 'user',
      text: `Uploaded contract document for intelligence analysis: **${file.name}**`,
      timestamp: formatNowTime(),
    };
    setMessages((prev) => [...prev, userNoticeMsg]);

    try {
      const base64 = await fileToBase64(file);
      const res = await fetch('/api/ask-ai/upload-document', {
        method: 'POST',
        headers: buildAuthHeaders(),
        body: JSON.stringify({
          fileName: file.name,
          mimeType: file.type,
          fileBase64: base64,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success || !data.analysis) {
        throw new Error(
          data.error || `Failed to analyze document (HTTP ${res.status}).`
        );
      }

      const analysis: DocumentIntelligenceAnalysis = data.analysis;

      setAttachedDocs((prev) => [
        ...prev.filter((d) => d.id !== analysis.documentId),
        {
          id: analysis.documentId,
          fileName: analysis.fileName,
          fileType: analysis.fileType,
          analysis,
        },
      ]);

      const botMsg: ChatMessage = {
        id: `bot-doc-${Date.now()}`,
        role: 'model',
        text: `Document intelligence extraction is complete for **${analysis.fileName}**. You can now ask follow-up questions about any clause, date, obligation, or payment term in this document.`,
        timestamp: formatNowTime(),
        documentAnalysis: analysis,
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch (err: any) {
      const errMsg =
        err?.message || 'Unable to analyze the uploaded document. Please try again.';
      setErrorBanner(errMsg);
      setMessages((prev) => [
        ...prev,
        {
          id: `err-doc-${Date.now()}`,
          role: 'model',
          text: `**Document analysis failed:** ${errMsg}`,
          timestamp: formatNowTime(),
          isError: true,
        },
      ]);
    } finally {
      setIsUploadingDoc(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleRemoveAttachedDoc = async (docId: string) => {
    setAttachedDocs((prev) => prev.filter((d) => d.id !== docId));
    try {
      await fetch(`/api/ask-ai/document/${encodeURIComponent(docId)}`, {
        method: 'DELETE',
        headers: buildAuthHeaders(),
      });
    } catch {
      // ignore cleanup errors
    }
  };

  const handleClearChat = () => {
    const freshWelcome = buildWelcomeMessage();
    setMessages([freshWelcome]);
    setInput('');
    setErrorBanner(null);
    setLastFailedPrompt(null);
    setAuthNotice(false);
    try {
      localStorage.setItem(storageKey, JSON.stringify([freshWelcome]));
    } catch {
      // ignore
    }
  };

  const handleCopyText = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingFile(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleUploadFile(e.dataTransfer.files[0]);
    }
  };

  const activeFocusedContract =
    selectedContractId !== 'all'
      ? contracts.find((c) => c.id === selectedContractId) || null
      : null;

  // ============================================================================
  // FLOATING BOTTOM-RIGHT LAUNCHER BUTTON (When Panel Is Closed)
  // ============================================================================
  if (!isOpen) {
    return (
      <button
        id="ask-ai-floating-btn"
        type="button"
        onClick={() => onOpen && onOpen()}
        aria-label="Open Ask AI Contract Assistant"
        className="fixed bottom-5 right-5 sm:bottom-6 sm:right-6 z-40 group flex items-center gap-2.5 pl-3.5 pr-4 py-3 rounded-2xl bg-[#0B1528] hover:bg-[#13264A] text-white border border-blue-400/30 shadow-[0_14px_34px_-8px_rgba(11,21,40,0.55)] hover:shadow-[0_18px_40px_-8px_rgba(37,99,235,0.45)] transition-all duration-200 hover:-translate-y-0.5 active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2"
      >
        <span className="relative flex items-center justify-center w-8 h-8 rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 text-white shadow-inner">
          <Sparkles className="w-4 h-4" />
          <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-sky-300 ring-2 ring-[#0B1528] animate-pulse" />
        </span>
        <div className="text-left leading-tight">
          <span className="block text-sm font-bold tracking-tight text-white">
            Ask AI
          </span>
          <span className="block text-[10px] font-medium text-blue-200/90">
            Contract Intelligence
          </span>
        </div>
        {attachedDocs.length > 0 && (
          <span className="ml-0.5 px-1.5 py-0.5 rounded-md bg-blue-500/30 border border-blue-300/40 text-[10px] font-bold text-blue-100">
            {attachedDocs.length} doc
          </span>
        )}
      </button>
    );
  }

  // ============================================================================
  // MODERN FLOATING ASK AI CHAT PANEL (Navy Blue, White & Soft Blue Theme)
  // ============================================================================
  return (
    <div
      role="dialog"
      aria-label="Ask AI Contract Guard Assistant"
      onDragOver={(e) => {
        e.preventDefault();
        setIsDraggingFile(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget.contains(e.relatedTarget as Node)) return;
        setIsDraggingFile(false);
      }}
      onDrop={handleDrop}
      className={`fixed bottom-3 right-3 sm:bottom-5 sm:right-5 z-50 flex flex-col bg-white rounded-2xl border border-blue-200/90 shadow-[0_24px_64px_-12px_rgba(11,21,40,0.42)] overflow-hidden transition-all duration-200 animate-in fade-in slide-in-from-bottom-4 ${
        isExpanded
          ? 'w-[calc(100vw-24px)] sm:w-[660px] h-[min(840px,calc(100vh-40px))]'
          : 'w-[calc(100vw-24px)] sm:w-[440px] md:w-[470px] h-[min(680px,calc(100vh-84px))]'
      }`}
    >
      {/* Hidden File Input for PDF & DOCX Upload */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleUploadFile(f);
        }}
      />

      {/* Drag & Drop Upload Overlay */}
      {isDraggingFile && (
        <div className="absolute inset-0 z-30 bg-[#0B1528]/85 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center text-white border-2 border-dashed border-blue-400 rounded-2xl m-2 pointer-events-none">
          <div className="w-14 h-14 rounded-2xl bg-blue-600/30 border border-blue-400/50 flex items-center justify-center mb-3">
            <UploadCloud className="w-7 h-7 text-blue-300" />
          </div>
          <p className="text-base font-bold">Drop PDF or DOCX Contract</p>
          <p className="text-xs text-blue-200 mt-1 max-w-xs">
            Ask AI will extract important dates, renewal terms, payment terms, obligations, and risky clauses for human review.
          </p>
        </div>
      )}

      {/* 1. Deep Navy Header */}
      <div className="px-4 py-3.5 bg-gradient-to-r from-[#0B1528] via-[#10203E] to-[#162C54] text-white flex items-center justify-between gap-2 shrink-0 border-b border-blue-900/60">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-blue-500/20 border border-blue-400/35 flex items-center justify-center shrink-0">
            <Sparkles className="w-4.5 h-4.5 text-sky-300" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold tracking-tight text-white">Ask AI</h2>
              <span className="px-2 py-0.5 rounded-md bg-blue-500/25 border border-blue-300/30 text-[10px] font-semibold text-blue-100">
                Contract Guard
              </span>
            </div>
            <p className="text-[11px] text-blue-200/90 flex items-center gap-1.5 truncate">
              <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-pulse shrink-0" />
              <span className="truncate">
                Connected to {contracts.length} live contract records
              </span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setIsExpanded((prev) => !prev)}
            className="hidden sm:inline-flex p-1.5 rounded-lg text-blue-200 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            title={isExpanded ? 'Compact panel size' : 'Expand panel size'}
            aria-label={isExpanded ? 'Compact panel size' : 'Expand panel size'}
          >
            {isExpanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={handleClearChat}
            className="p-1.5 rounded-lg text-blue-200 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            title="Clear chat history"
            aria-label="Clear chat history"
          >
            <Trash2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-blue-200 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            title="Close Ask AI"
            aria-label="Close Ask AI"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>
      </div>

      {/* 2. Soft Blue Context & Document Intelligence Toolbar */}
      <div className="px-3.5 py-2.5 bg-[#EFF6FF] border-b border-blue-100 space-y-2 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0 flex-1">
            <Layers className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
            <select
              value={selectedContractId}
              onChange={(e) => setSelectedContractId(e.target.value)}
              aria-label="Filter Ask AI contract scope"
              className="w-full text-xs px-2.5 py-1.5 rounded-lg border border-blue-200 bg-white font-medium text-[#0B1528] focus:outline-none focus:ring-2 focus:ring-blue-500/30 cursor-pointer truncate"
            >
              <option value="all">All Contracts ({contracts.length} Records)</option>
              {contracts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.contractNumber})
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => {
              if (!isAuthenticated || !currentUser?.email) {
                setAuthNotice(true);
                return;
              }
              fileInputRef.current?.click();
            }}
            disabled={isUploadingDoc || isLoading}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white hover:bg-blue-50 text-[#0B1528] border border-blue-200 text-xs font-semibold transition-colors cursor-pointer shrink-0 disabled:opacity-50"
            title="Upload PDF or DOCX contract for AI Document Intelligence"
          >
            {isUploadingDoc ? (
              <Loader2 className="w-3.5 h-3.5 text-[#2563EB] animate-spin" />
            ) : (
              <Paperclip className="w-3.5 h-3.5 text-[#2563EB]" />
            )}
            <span>PDF / DOCX</span>
          </button>
        </div>

        {/* Active Focused Contract Indicator */}
        {activeFocusedContract && (
          <div className="flex items-center justify-between gap-2 px-2.5 py-1 rounded-lg bg-white border border-blue-200 text-[11px] text-[#1E3A8A]">
            <span className="truncate font-medium">
              Focused: <strong>{activeFocusedContract.contractNumber}</strong> &middot; Expiry{' '}
              {activeFocusedContract.expiryDate || activeFocusedContract.endDate} &middot;{' '}
              {activeFocusedContract.noticePeriodDays}d notice
            </span>
            <button
              type="button"
              onClick={() => setSelectedContractId('all')}
              className="text-blue-500 hover:text-[#0B1528] cursor-pointer shrink-0"
              title="Reset scope to all contracts"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        )}

        {/* Attached Uploaded Documents Chips */}
        {attachedDocs.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {attachedDocs.map((doc) => (
              <div
                key={doc.id}
                className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-white border border-blue-200 text-[11px] text-[#0B1528] max-w-full"
              >
                <FileText className="w-3 h-3 text-[#2563EB] shrink-0" />
                <span className="truncate max-w-[170px] font-medium">{doc.fileName}</span>
                <span className="text-[9.5px] uppercase font-bold px-1 py-0.2 rounded bg-blue-100 text-[#1E3A8A]">
                  {doc.fileType}
                </span>
                <button
                  type="button"
                  onClick={() => handleRemoveAttachedDoc(doc.id)}
                  className="text-slate-400 hover:text-rose-600 cursor-pointer"
                  title="Remove document from chat context"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Auth Gate Notice for Document Intelligence */}
      {authNotice && (
        <div className="px-3.5 py-2.5 bg-blue-50 border-b border-blue-200 text-[#0B1528] text-xs flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-[#1D4ED8] shrink-0" />
            <span>Sign in as an authorized user to upload &amp; analyze PDF/DOCX contracts.</span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {onOpenAuth && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAuth('login');
                }}
                className="px-2.5 py-1 rounded-md bg-[#0B1528] text-white text-[11px] font-semibold hover:bg-[#162C54] cursor-pointer"
              >
                Sign In
              </button>
            )}
            <button
              type="button"
              onClick={() => setAuthNotice(false)}
              className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Error Banner */}
      {errorBanner && (
        <div className="px-3.5 py-2 bg-rose-50 border-b border-rose-200 text-rose-900 text-xs flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span className="truncate">{errorBanner}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {lastFailedPrompt && (
              <button
                type="button"
                onClick={() => handleSendMessage(lastFailedPrompt)}
                className="text-rose-800 hover:text-rose-950 font-bold underline cursor-pointer text-[11px]"
              >
                Retry
              </button>
            )}
            <button
              type="button"
              onClick={() => setErrorBanner(null)}
              className="text-rose-500 hover:text-rose-800 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* 3. Chat History Stream */}
      <div className="flex-1 overflow-y-auto px-3.5 py-4 space-y-3.5 bg-white">
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <div
              key={msg.id}
              className={`flex gap-2.5 ${isUser ? 'justify-end' : 'justify-start'}`}
            >
              {!isUser && (
                <div className="w-7 h-7 rounded-xl bg-[#0B1528] text-sky-300 flex items-center justify-center shrink-0 mt-0.5 shadow-2xs">
                  <Bot className="w-4 h-4" />
                </div>
              )}

              <div
                className={`max-w-[86%] rounded-2xl px-3.5 py-2.5 ${
                  isUser
                    ? 'bg-[#0B1528] text-white rounded-br-sm shadow-xs'
                    : msg.isError
                    ? 'bg-rose-50 border border-rose-200 text-rose-900 rounded-bl-sm'
                    : 'bg-[#F4F8FF] border border-blue-100 text-slate-900 rounded-bl-sm'
                }`}
              >
                {/* Message Header & Timestamp */}
                <div
                  className={`flex items-center justify-between gap-3 mb-1 text-[10px] ${
                    isUser ? 'text-blue-200/80' : 'text-slate-500'
                  }`}
                >
                  <span
                    className={`font-semibold uppercase tracking-wider ${
                      isUser ? 'text-blue-100' : 'text-[#1E3A8A]'
                    }`}
                  >
                    {isUser ? currentUser?.name?.split(' ')[0] || 'You' : 'Ask AI'}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span>{msg.timestamp}</span>
                    {!isUser && !msg.isError && (
                      <button
                        type="button"
                        onClick={() => handleCopyText(msg.id, msg.text)}
                        className="hover:text-[#0B1528] transition-colors cursor-pointer p-0.5"
                        title="Copy response"
                      >
                        {copiedId === msg.id ? (
                          <Check className="w-3 h-3 text-[#2563EB]" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                      </button>
                    )}
                  </div>
                </div>

                {/* Message Body */}
                {isUser ? (
                  <p className="text-[13px] whitespace-pre-wrap leading-relaxed text-white">
                    {msg.text}
                  </p>
                ) : (
                  <div>
                    <SafeMarkdownContent
                      text={msg.text}
                      contracts={contracts}
                      onSelectContract={onSelectContract}
                    />

                    {/* Inline Structured Document Analysis Card */}
                    {msg.documentAnalysis && (
                      <DocumentIntelligenceCard
                        analysis={msg.documentAnalysis}
                        onQuickAsk={(prompt) => handleSendMessage(prompt)}
                      />
                    )}

                    {/* Referenced Database Contracts */}
                    {msg.citedContractIds && msg.citedContractIds.length > 0 && (
                      <div className="mt-2.5 pt-2 border-t border-blue-100 flex flex-wrap items-center gap-1.5">
                        <span className="text-[10px] uppercase font-bold text-[#1E3A8A]/70 flex items-center gap-1">
                          <Database className="w-2.5 h-2.5" />
                          Records:
                        </span>
                        {msg.citedContractIds.slice(0, 6).map((cId) => {
                          const contract = contracts.find((c) => c.id === cId);
                          if (!contract) return null;
                          return (
                            <button
                              key={cId}
                              type="button"
                              onClick={() => onSelectContract && onSelectContract(contract)}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-white hover:bg-blue-100 text-[#0B1528] border border-blue-200 transition-colors cursor-pointer"
                              title={`Inspect ${contract.name}`}
                            >
                              <FileText className="w-3 h-3 text-[#2563EB]" />
                              <span>{contract.contractNumber}</span>
                              <ExternalLink className="w-2.5 h-2.5 text-blue-500" />
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {isUser && (
                <div className="w-7 h-7 rounded-xl bg-[#DBEAFE] text-[#0B1528] flex items-center justify-center shrink-0 mt-0.5">
                  <UserIcon className="w-3.5 h-3.5" />
                </div>
              )}
            </div>
          );
        })}

        {/* Typing Indicator */}
        {(isLoading || isUploadingDoc) && (
          <div className="flex items-start gap-2.5">
            <div className="w-7 h-7 rounded-xl bg-[#0B1528] text-sky-300 flex items-center justify-center shrink-0 mt-0.5">
              <Bot className="w-4 h-4 animate-pulse" />
            </div>
            <div className="px-3.5 py-2.5 rounded-2xl rounded-bl-sm bg-[#F4F8FF] border border-blue-100 space-y-1">
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#1D4ED8] animate-bounce" />
                  <span
                    className="w-1.5 h-1.5 rounded-full bg-[#2563EB] animate-bounce"
                    style={{ animationDelay: '150ms' }}
                  />
                  <span
                    className="w-1.5 h-1.5 rounded-full bg-sky-500 animate-bounce"
                    style={{ animationDelay: '300ms' }}
                  />
                </div>
                <span className="text-[11px] font-semibold text-[#0B1528]">
                  {loadingStatus}
                </span>
              </div>
              <p className="text-[10px] text-slate-500">
                Verifying actual Contract Guard records &amp; clauses...
              </p>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* 4. Suggested Questions Strip */}
      <div className="px-3.5 py-2 bg-[#F8FBFF] border-t border-blue-100 shrink-0">
        <div className="text-[10px] uppercase font-bold text-[#1E3A8A]/75 mb-1.5 tracking-wider flex items-center gap-1">
          <MessageSquare className="w-3 h-3 text-[#2563EB]" />
          <span>Suggested Questions</span>
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {suggestedQuestions.map((item, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handleSendMessage(item.query)}
              disabled={isLoading || isUploadingDoc}
              className="whitespace-nowrap px-2.5 py-1 text-[11px] font-semibold rounded-lg border border-blue-200/90 bg-white hover:bg-[#EFF6FF] hover:border-blue-300 text-[#0B1528] transition-colors cursor-pointer shrink-0 disabled:opacity-50"
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* 5. Composer Footer */}
      <div className="p-3 bg-white border-t border-blue-100 shrink-0">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage();
          }}
          className="flex items-end gap-2"
        >
          <button
            type="button"
            onClick={() => {
              if (!isAuthenticated || !currentUser?.email) {
                setAuthNotice(true);
                return;
              }
              fileInputRef.current?.click();
            }}
            disabled={isLoading || isUploadingDoc}
            className="p-2.5 rounded-xl border border-blue-200 bg-[#F4F8FF] hover:bg-[#DBEAFE] text-[#1E3A8A] transition-colors cursor-pointer shrink-0 disabled:opacity-50"
            title="Upload PDF or DOCX contract"
            aria-label="Upload PDF or DOCX contract"
          >
            <Paperclip className="w-4 h-4" />
          </button>

          <div className="flex-1">
            <textarea
              ref={inputRef}
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={
                activeFocusedContract
                  ? `Ask about ${activeFocusedContract.name}...`
                  : attachedDocs.length > 0
                  ? `Ask about ${attachedDocs[attachedDocs.length - 1].fileName} or your contracts...`
                  : 'Ask about active contracts, expiries, renewals, or upload a PDF/DOCX...'
              }
              disabled={isLoading || isUploadingDoc}
              className="w-full px-3 py-2 text-[13px] rounded-xl border border-blue-200 bg-[#F8FBFF] focus:bg-white text-[#0B1528] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={!input.trim() || isLoading || isUploadingDoc}
            className="p-2.5 rounded-xl bg-[#0B1528] hover:bg-[#162C54] disabled:bg-slate-300 text-white transition-colors cursor-pointer shrink-0 disabled:cursor-not-allowed shadow-xs"
            title="Send message"
            aria-label="Send message"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
        <div className="mt-1.5 px-1 flex items-center justify-between text-[10px] text-slate-400">
          <span className="flex items-center gap-1">
            <FileWarning className="w-3 h-3 text-blue-400 shrink-0" />
            Not legal advice &middot; Consult a qualified legal professional
          </span>
          <span className="shrink-0">Enter to send &middot; {currentLanguage.englishName}</span>
        </div>
      </div>
    </div>
  );
};
