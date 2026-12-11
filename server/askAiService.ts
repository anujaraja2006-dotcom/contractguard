import crypto from 'node:crypto';
import mammoth from 'mammoth';
import readXlsxFile from 'read-excel-file/node';
import {
  FunctionDeclaration,
  GenerateContentResponse,
  GoogleGenAI,
  Type,
} from '@google/genai';
import {
  StoredAttachmentMeta,
  StoredFileRecord,
  insertUploadedFile,
  saveBinaryUpload,
  readBinaryUpload,
  getUploadedFilesByIds,
  listConversationUploadedFiles,
} from './chatDb';

// Shared server-side Gemini AI client (API key stays strictly server-side)
export const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

export const GEMINI_TEXT_MODEL = 'gemini-4-hydrogen';
export const GEMINI_TRANSCRIBE_MODEL = 'gemini-3.5-transcribe';

export interface SanitizedContract {
  id: string;
  contractNumber: string;
  name: string;
  companyName: string;
  type: string;
  description: string;
  status: string;
  riskLevel: string;
  riskScore: number;
  startDate: string;
  endDate: string;
  expiryDate: string;
  renewalDate: string;
  renewalStage: string;
  noticePeriodDays: number;
  autoRenewal: boolean;
  contractValue: number;
  currency: string;
  paymentFrequency: string;
  paidAmount?: number;
  outstandingAmount?: number;
  renewalTerms: string;
  contactPerson: string;
  contactEmail: string;
  contactPhone: string;
  departmentName: string;
  ownerName: string;
  notes: string;
}

export interface SanitizedRepositoryDocument {
  id: string;
  contractId?: string;
  contractName?: string;
  fileName: string;
  fileType: string;
  category: string;
  uploadDate: string;
  status: string;
  extractedFields?: Record<string, unknown>;
}

export interface ChatHistoryTurn {
  role: 'user' | 'model';
  text: string;
}

const MAX_UPLOAD_BYTES = 15 * 1024 * 1024; // 15 MB per file

const SUPPORTED_EXTENSIONS: Record<
  string,
  { mime: string; isImage: boolean; category: 'pdf' | 'word' | 'text' | 'sheet' | 'image' }
> = {
  pdf: { mime: 'application/pdf', isImage: false, category: 'pdf' },
  doc: { mime: 'application/msword', isImage: false, category: 'word' },
  docx: {
    mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    isImage: false,
    category: 'word',
  },
  txt: { mime: 'text/plain', isImage: false, category: 'text' },
  csv: { mime: 'text/csv', isImage: false, category: 'text' },
  xls: { mime: 'application/vnd.ms-excel', isImage: false, category: 'sheet' },
  xlsx: {
    mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    isImage: false,
    category: 'sheet',
  },
  jpg: { mime: 'image/jpeg', isImage: true, category: 'image' },
  jpeg: { mime: 'image/jpeg', isImage: true, category: 'image' },
  png: { mime: 'image/png', isImage: true, category: 'image' },
};

export function sanitizeFileName(rawName: unknown): string {
  const base = typeof rawName === 'string' ? rawName : 'Contract_Document.pdf';
  const stripped = base
    .replace(/[/\\]/g, '_')
    .replace(/\.\.+/g, '.')
    .replace(/[^\p{L}\p{N}._\-\s()]/gu, '')
    .trim();
  return (stripped || 'Contract_Document.pdf').slice(0, 140);
}

export function detectAllowedFileType(
  fileName: string,
  mimeType?: string
): {
  ext: string;
  mime: string;
  isImage: boolean;
  category: 'pdf' | 'word' | 'text' | 'sheet' | 'image';
} | null {
  const cleanName = fileName.toLowerCase().trim();
  const dotIdx = cleanName.lastIndexOf('.');
  const rawExt = dotIdx >= 0 ? cleanName.slice(dotIdx + 1) : '';
  if (rawExt && SUPPORTED_EXTENSIONS[rawExt]) {
    return { ext: rawExt, ...SUPPORTED_EXTENSIONS[rawExt] };
  }

  const lowerMime = (mimeType || '').toLowerCase().trim();
  for (const [ext, info] of Object.entries(SUPPORTED_EXTENSIONS)) {
    if (info.mime === lowerMime) {
      return { ext, ...info };
    }
  }
  return null;
}

function safeStr(val: unknown, fallback = '', maxLen = 2000): string {
  if (typeof val !== 'string') return fallback;
  const trimmed = val.trim();
  return trimmed ? trimmed.slice(0, maxLen) : fallback;
}

function safeNum(val: unknown, fallback = 0): number {
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
}

export function sanitizeContracts(raw: unknown): SanitizedContract[] {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, 250).map((item: any, index: number) => ({
    id: safeStr(item?.id, `cnt-${index}`, 100),
    contractNumber: safeStr(item?.contractNumber || item?.number, `CNT-${index}`, 80),
    name: safeStr(item?.name, 'Untitled Agreement', 240),
    companyName: safeStr(item?.companyName || item?.company, 'Unknown Party', 200),
    type: safeStr(item?.type, 'General Agreement', 120),
    description: safeStr(item?.description, '', 1200),
    status: safeStr(item?.status, 'Active', 60),
    riskLevel: safeStr(item?.riskLevel, 'Medium', 40),
    riskScore: safeNum(item?.riskScore, 0),
    startDate: safeStr(item?.startDate, '', 32),
    endDate: safeStr(item?.endDate || item?.expiryDate, '', 32),
    expiryDate: safeStr(item?.expiryDate || item?.endDate, '', 32),
    renewalDate: safeStr(item?.renewalDate || item?.expiryDate || item?.endDate, '', 32),
    renewalStage: safeStr(item?.renewalStage, 'Review', 60),
    noticePeriodDays: safeNum(item?.noticePeriodDays, 30),
    autoRenewal: Boolean(item?.autoRenewal),
    contractValue: safeNum(item?.contractValue ?? item?.value, 0),
    currency: safeStr(item?.currency, 'INR', 16),
    paymentFrequency: safeStr(item?.paymentFrequency, 'Annual', 60),
    paidAmount:
      item?.paidAmount !== undefined ? safeNum(item.paidAmount, 0) : undefined,
    outstandingAmount:
      item?.outstandingAmount !== undefined
        ? safeNum(item.outstandingAmount, 0)
        : undefined,
    renewalTerms: safeStr(item?.renewalTerms, '', 2500),
    contactPerson: safeStr(item?.contactPerson, '', 160),
    contactEmail: safeStr(item?.contactEmail, '', 160),
    contactPhone: safeStr(item?.contactPhone, '', 60),
    departmentName: safeStr(item?.departmentName || item?.department, '', 140),
    ownerName: safeStr(item?.ownerName, '', 140),
    notes: safeStr(item?.notes, '', 1500),
  }));
}

export function sanitizeRepositoryDocuments(
  raw: unknown
): SanitizedRepositoryDocument[] {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, 100).map((doc: any, idx: number) => ({
    id: safeStr(doc?.id, `doc-${idx}`, 100),
    contractId: safeStr(doc?.contractId, '', 100) || undefined,
    contractName: safeStr(doc?.contractName, '', 200) || undefined,
    fileName: sanitizeFileName(doc?.fileName),
    fileType: safeStr(doc?.fileType, 'application/pdf', 120),
    category: safeStr(doc?.category, 'Master Agreement', 80),
    uploadDate: safeStr(doc?.uploadDate, '', 32),
    status: safeStr(doc?.status, 'Verified', 40),
    extractedFields:
      doc?.extractedFields && typeof doc.extractedFields === 'object'
        ? (doc.extractedFields as Record<string, unknown>)
        : undefined,
  }));
}

// ============================================================================
// DATE & CONTRACT TIMING UTILITIES
// ============================================================================

function getTodayUtcMidnight(): Date {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

function parseIsoDate(dateStr: string): Date | null {
  if (!dateStr) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateStr.trim());
  if (!match) {
    const parsed = new Date(dateStr);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  return new Date(
    Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  );
}

function daysBetween(fromDate: Date, toDate: Date): number {
  const msPerDay = 1000 * 60 * 60 * 24;
  return Math.round((toDate.getTime() - fromDate.getTime()) / msPerDay);
}

function computeContractTiming(c: SanitizedContract) {
  const today = getTodayUtcMidnight();
  const expiryStr = c.expiryDate || c.endDate || c.renewalDate;
  const expiryDateObj = parseIsoDate(expiryStr);
  const renewalDateObj = parseIsoDate(c.renewalDate || expiryStr);

  const daysUntilExpiry = expiryDateObj ? daysBetween(today, expiryDateObj) : null;
  const daysUntilRenewal = renewalDateObj ? daysBetween(today, renewalDateObj) : null;

  let noticeCutoffDate: string | null = null;
  let daysUntilNoticeCutoff: number | null = null;

  if (expiryDateObj && Number.isFinite(c.noticePeriodDays)) {
    const cutoff = new Date(expiryDateObj.getTime());
    cutoff.setUTCDate(cutoff.getUTCDate() - c.noticePeriodDays);
    noticeCutoffDate = cutoff.toISOString().split('T')[0];
    daysUntilNoticeCutoff = daysBetween(today, cutoff);
  }

  const isExpired =
    c.status.toLowerCase() === 'expired' ||
    (daysUntilExpiry !== null && daysUntilExpiry < 0);

  return {
    todayIso: today.toISOString().split('T')[0],
    expiryDate: expiryStr || 'Not specified in the document.',
    renewalDate: c.renewalDate || expiryStr || 'Not specified in the document.',
    daysUntilExpiry,
    daysUntilRenewal,
    noticeCutoffDate,
    daysUntilNoticeCutoff,
    isExpired,
  };
}

// ============================================================================
// CONTRACT DATABASE QUERY FUNCTIONS (Connected to Gemini Tool Calling)
// ============================================================================

function fnGetPortfolioSummary(contracts: SanitizedContract[]) {
  const todayIso = getTodayUtcMidnight().toISOString().split('T')[0];
  let activeCount = 0;
  let expiredCount = 0;
  let autoRenewalCount = 0;
  let expiringIn7Days = 0;
  let expiringIn15Days = 0;
  let expiringIn30Days = 0;

  const byStatus: Record<string, number> = {};
  const byCategory: Record<string, number> = {};
  const byRiskLevel: Record<string, number> = {};
  const valueByCurrency: Record<string, number> = {};

  for (const c of contracts) {
    const timing = computeContractTiming(c);
    byStatus[c.status] = (byStatus[c.status] || 0) + 1;
    byCategory[c.type] = (byCategory[c.type] || 0) + 1;
    byRiskLevel[c.riskLevel] = (byRiskLevel[c.riskLevel] || 0) + 1;
    valueByCurrency[c.currency] = (valueByCurrency[c.currency] || 0) + c.contractValue;

    if (c.autoRenewal) autoRenewalCount++;
    if (timing.isExpired) {
      expiredCount++;
    } else {
      activeCount++;
    }

    if (timing.daysUntilExpiry !== null && timing.daysUntilExpiry >= 0) {
      if (timing.daysUntilExpiry <= 7) expiringIn7Days++;
      if (timing.daysUntilExpiry <= 15) expiringIn15Days++;
      if (timing.daysUntilExpiry <= 30) expiringIn30Days++;
    }
  }

  return {
    asOfDate: todayIso,
    totalContracts: contracts.length,
    totalActiveContracts: activeCount,
    expiredContractsCount: expiredCount,
    autoRenewalContractsCount: autoRenewalCount,
    expiringWindows: {
      within7Days: expiringIn7Days,
      within15Days: expiringIn15Days,
      within30Days: expiringIn30Days,
    },
    countsByStatus: byStatus,
    countsByCategory: byCategory,
    countsByRiskLevel: byRiskLevel,
    totalFinancialValueByCurrency: valueByCurrency,
  };
}

function fnGetExpiringContracts(contracts: SanitizedContract[], withinDays: number) {
  const clampedDays = Math.max(1, Math.min(365, Math.round(withinDays || 30)));
  const matches = contracts
    .map((c) => ({ contract: c, timing: computeContractTiming(c) }))
    .filter(
      ({ timing }) =>
        timing.daysUntilExpiry !== null &&
        timing.daysUntilExpiry >= 0 &&
        timing.daysUntilExpiry <= clampedDays
    )
    .sort((a, b) => (a.timing.daysUntilExpiry ?? 9999) - (b.timing.daysUntilExpiry ?? 9999))
    .map(({ contract: c, timing }) => ({
      contractNumber: c.contractNumber,
      name: c.name,
      vendorOrClient: c.companyName,
      category: c.type,
      status: c.status,
      riskLevel: c.riskLevel,
      startDate: c.startDate || 'Not specified in the document.',
      expiryDate: timing.expiryDate,
      daysUntilExpiry: timing.daysUntilExpiry,
      renewalDate: timing.renewalDate,
      noticePeriodDays: c.noticePeriodDays,
      noticeCutoffDate: timing.noticeCutoffDate,
      daysUntilNoticeCutoff: timing.daysUntilNoticeCutoff,
      autoRenewal: c.autoRenewal,
      contractValue: c.contractValue,
      currency: c.currency,
      paymentFrequency: c.paymentFrequency,
      ownerName: c.ownerName,
      departmentName: c.departmentName,
      renewalTerms: c.renewalTerms || 'Not specified in the document.',
    }));

  return {
    asOfDate: getTodayUtcMidnight().toISOString().split('T')[0],
    withinDays: clampedDays,
    count: matches.length,
    contracts: matches,
  };
}

function fnGetExpiredContracts(contracts: SanitizedContract[]) {
  const expired = contracts
    .map((c) => ({ contract: c, timing: computeContractTiming(c) }))
    .filter(({ timing }) => timing.isExpired)
    .map(({ contract: c, timing }) => ({
      contractNumber: c.contractNumber,
      name: c.name,
      vendorOrClient: c.companyName,
      category: c.type,
      status: c.status,
      expiryDate: timing.expiryDate,
      daysSinceExpired:
        timing.daysUntilExpiry !== null ? Math.abs(timing.daysUntilExpiry) : null,
      contractValue: c.contractValue,
      currency: c.currency,
      ownerName: c.ownerName,
      notes: c.notes,
    }));

  return {
    asOfDate: getTodayUtcMidnight().toISOString().split('T')[0],
    count: expired.length,
    contracts: expired,
  };
}

function fnSearchContracts(
  contracts: SanitizedContract[],
  args: {
    query?: string;
    category?: string;
    status?: string;
    riskLevel?: string;
    vendor?: string;
    autoRenewalOnly?: boolean;
  }
) {
  const q = (args.query || '').trim().toLowerCase();
  const cat = (args.category || '').trim().toLowerCase();
  const status = (args.status || '').trim().toLowerCase();
  const risk = (args.riskLevel || '').trim().toLowerCase();
  const vendor = (args.vendor || '').trim().toLowerCase();

  const filtered = contracts.filter((c) => {
    if (args.autoRenewalOnly && !c.autoRenewal) return false;
    if (cat && !c.type.toLowerCase().includes(cat)) return false;
    if (status && !c.status.toLowerCase().includes(status)) return false;
    if (risk && c.riskLevel.toLowerCase() !== risk) return false;
    if (vendor && !c.companyName.toLowerCase().includes(vendor)) return false;
    if (q) {
      const haystack = [
        c.contractNumber,
        c.name,
        c.companyName,
        c.type,
        c.description,
        c.departmentName,
        c.ownerName,
        c.contactPerson,
        c.renewalTerms,
        c.notes,
        c.status,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });

  return {
    totalMatched: filtered.length,
    contracts: filtered.slice(0, 25).map((c) => {
      const timing = computeContractTiming(c);
      return {
        contractNumber: c.contractNumber,
        name: c.name,
        vendorOrClient: c.companyName,
        category: c.type,
        description: c.description,
        status: c.status,
        riskLevel: c.riskLevel,
        riskScore: c.riskScore,
        startDate: c.startDate || 'Not specified in the document.',
        expiryDate: timing.expiryDate,
        renewalDate: timing.renewalDate,
        daysUntilExpiry: timing.daysUntilExpiry,
        noticePeriodDays: c.noticePeriodDays,
        noticeCutoffDate: timing.noticeCutoffDate,
        autoRenewal: c.autoRenewal,
        renewalStage: c.renewalStage,
        contractValue: c.contractValue,
        currency: c.currency,
        paymentFrequency: c.paymentFrequency,
        paidAmount: c.paidAmount,
        outstandingAmount: c.outstandingAmount,
        renewalTerms: c.renewalTerms || 'Not specified in the document.',
        contactPerson: c.contactPerson,
        contactEmail: c.contactEmail,
        departmentName: c.departmentName,
        ownerName: c.ownerName,
        notes: c.notes,
      };
    }),
  };
}

function fnCompareContracts(
  contracts: SanitizedContract[],
  firstQuery: string,
  secondQuery: string
) {
  const findBest = (qRaw: string) => {
    const q = (qRaw || '').trim().toLowerCase();
    if (!q) return null;
    const exact = contracts.find(
      (c) =>
        c.contractNumber.toLowerCase() === q ||
        c.name.toLowerCase() === q ||
        c.id.toLowerCase() === q
    );
    if (exact) return exact;
    return (
      contracts.find((c) =>
        `${c.contractNumber} ${c.name} ${c.companyName} ${c.type}`
          .toLowerCase()
          .includes(q)
      ) || null
    );
  };

  const c1 = findBest(firstQuery);
  const c2 = findBest(secondQuery);

  const fmt = (c: SanitizedContract | null) => {
    if (!c) return null;
    const timing = computeContractTiming(c);
    return {
      contractNumber: c.contractNumber,
      name: c.name,
      vendorOrClient: c.companyName,
      category: c.type,
      status: c.status,
      riskLevel: c.riskLevel,
      riskScore: c.riskScore,
      startDate: c.startDate || 'Not specified in the document.',
      expiryDate: timing.expiryDate,
      renewalDate: timing.renewalDate,
      noticePeriodDays: c.noticePeriodDays,
      noticeCutoffDate: timing.noticeCutoffDate,
      autoRenewal: c.autoRenewal,
      contractValue: c.contractValue,
      currency: c.currency,
      paymentFrequency: c.paymentFrequency,
      paidAmount: c.paidAmount,
      outstandingAmount: c.outstandingAmount,
      renewalTerms: c.renewalTerms || 'Not specified in the document.',
      description: c.description,
      ownerName: c.ownerName,
      notes: c.notes,
    };
  };

  return {
    firstMatch: fmt(c1),
    secondMatch: fmt(c2),
    availableContractNames:
      !c1 || !c2
        ? contracts.slice(0, 15).map((c) => `${c.name} (${c.contractNumber})`)
        : undefined,
  };
}

function fnGetUpcomingRenewals(contracts: SanitizedContract[], withinDays = 90) {
  const limitDays = Math.max(1, Math.min(365, Math.round(withinDays || 90)));
  const items = contracts
    .map((c) => ({ contract: c, timing: computeContractTiming(c) }))
    .filter(
      ({ timing }) =>
        timing.daysUntilRenewal !== null &&
        timing.daysUntilRenewal >= 0 &&
        timing.daysUntilRenewal <= limitDays
    )
    .sort((a, b) => (a.timing.daysUntilRenewal ?? 9999) - (b.timing.daysUntilRenewal ?? 9999))
    .map(({ contract: c, timing }) => ({
      contractNumber: c.contractNumber,
      name: c.name,
      vendorOrClient: c.companyName,
      category: c.type,
      renewalDate: timing.renewalDate,
      daysUntilRenewal: timing.daysUntilRenewal,
      noticePeriodDays: c.noticePeriodDays,
      noticeCutoffDate: timing.noticeCutoffDate,
      daysUntilNoticeCutoff: timing.daysUntilNoticeCutoff,
      autoRenewal: c.autoRenewal,
      renewalStage: c.renewalStage,
      status: c.status,
      riskLevel: c.riskLevel,
      contractValue: c.contractValue,
      currency: c.currency,
      renewalTerms: c.renewalTerms || 'Not specified in the document.',
    }));

  return {
    asOfDate: getTodayUtcMidnight().toISOString().split('T')[0],
    withinDays: limitDays,
    count: items.length,
    upcomingRenewals: items,
  };
}

function fnAnalyzeContractRisksAndClauses(
  contracts: SanitizedContract[],
  contractQuery?: string
) {
  const q = (contractQuery || '').trim().toLowerCase();
  const subset = q
    ? contracts.filter((c) =>
        `${c.contractNumber} ${c.name} ${c.companyName} ${c.type}`
          .toLowerCase()
          .includes(q)
      )
    : contracts;

  const flagged = subset
    .map((c) => {
      const timing = computeContractTiming(c);
      const flags: Array<{ severity: 'High' | 'Medium' | 'Low'; issue: string }> = [];

      if (c.autoRenewal && timing.daysUntilNoticeCutoff !== null) {
        if (timing.daysUntilNoticeCutoff < 0 && !timing.isExpired) {
          flags.push({
            severity: 'High',
            issue: `Auto-renewal notice cutoff (${timing.noticeCutoffDate}) has already passed; evergreen rollover risk requires immediate human review.`,
          });
        } else if (timing.daysUntilNoticeCutoff >= 0 && timing.daysUntilNoticeCutoff <= 30) {
          flags.push({
            severity: 'High',
            issue: `Auto-renewal notice cutoff is in ${timing.daysUntilNoticeCutoff} day(s) (${timing.noticeCutoffDate}) with a ${c.noticePeriodDays}-day notice requirement.`,
          });
        } else {
          flags.push({
            severity: 'Medium',
            issue: `Automatic evergreen renewal clause active (${c.noticePeriodDays}-day prior written notice required).`,
          });
        }
      }

      if (timing.isExpired) {
        flags.push({
          severity: 'High',
          issue: `Contract expired on ${timing.expiryDate}; verify whether services continue without active legal coverage.`,
        });
      } else if (timing.daysUntilExpiry !== null && timing.daysUntilExpiry <= 15) {
        flags.push({
          severity: 'High',
          issue: `Expires in ${timing.daysUntilExpiry} day(s) (${timing.expiryDate}) while still in "${c.renewalStage}" stage.`,
        });
      }

      if (c.riskLevel === 'Critical' || c.riskScore >= 80) {
        flags.push({
          severity: 'High',
          issue: `Elevated risk score (${c.riskScore}/100, ${c.riskLevel}) requiring legal and management review.`,
        });
      }

      if (!c.renewalTerms || c.renewalTerms.trim().length < 15) {
        flags.push({
          severity: 'Medium',
          issue: `Renewal terms are not specified in the database record — upload the signed contract document for complete clause verification.`,
        });
      } else if (/escalat|index|cpi|increase|penalty|lock-?in|indemn/i.test(c.renewalTerms)) {
        flags.push({
          severity: 'Medium',
          issue: `Contains price escalation, lock-in, penalty, or indemnity terms: "${c.renewalTerms.slice(0, 200)}"`,
        });
      }

      if (c.outstandingAmount && c.outstandingAmount > 0) {
        flags.push({
          severity: 'Low',
          issue: `Outstanding balance of ${c.currency} ${c.outstandingAmount.toLocaleString('en-IN')} recorded.`,
        });
      }

      return {
        contractNumber: c.contractNumber,
        name: c.name,
        vendorOrClient: c.companyName,
        status: c.status,
        riskLevel: c.riskLevel,
        riskScore: c.riskScore,
        expiryDate: timing.expiryDate,
        noticeCutoffDate: timing.noticeCutoffDate,
        autoRenewal: c.autoRenewal,
        renewalTerms: c.renewalTerms || 'Not specified in the document.',
        notes: c.notes,
        flaggedIssuesForHumanReview: flags,
      };
    })
    .filter((item) => item.flaggedIssuesForHumanReview.length > 0)
    .sort((a, b) => b.riskScore - a.riskScore);

  return {
    evaluatedCount: subset.length,
    flaggedContractsCount: flagged.length,
    flaggedContracts: flagged.slice(0, 20),
  };
}

function fnGetUploadedFilesContext(
  conversationFiles: StoredFileRecord[],
  repoDocs: SanitizedRepositoryDocument[],
  query?: string
) {
  const q = (query || '').trim().toLowerCase();

  const uploadedSummaries = conversationFiles.map((f) => {
    let textSnippet = f.extractedText.slice(0, 14000);
    if (q && f.extractedText.length > 14000) {
      const idx = f.extractedText.toLowerCase().indexOf(q);
      if (idx >= 0) {
        const start = Math.max(0, idx - 1500);
        textSnippet = f.extractedText.slice(start, start + 14000);
      }
    }
    return {
      fileId: f.id,
      fileName: f.fileName,
      fileType: f.fileExt.toUpperCase(),
      mimeType: f.mimeType,
      fileSizeBytes: f.fileSize,
      isImage: f.isImage,
      uploadedAt: f.createdAt,
      extractedText: textSnippet || (f.isImage ? '[Image attached natively for visual/OCR analysis]' : '[Binary PDF attached natively for document analysis]'),
    };
  });

  const matchedRepoDocs = repoDocs
    .filter((d) => {
      if (!q) return true;
      return `${d.fileName} ${d.contractName || ''} ${d.category}`
        .toLowerCase()
        .includes(q);
    })
    .slice(0, 15);

  return {
    uploadedConversationFilesCount: uploadedSummaries.length,
    uploadedConversationFiles: uploadedSummaries,
    repositoryDocumentsCount: matchedRepoDocs.length,
    repositoryDocuments: matchedRepoDocs,
  };
}

// ============================================================================
// GEMINI FUNCTION DECLARATIONS
// ============================================================================

const CONTRACT_TOOLS: FunctionDeclaration[] = [
  {
    name: 'getPortfolioSummary',
    description:
      'Get exact portfolio-wide statistics from the Contract Guard database: total contracts, active contracts, expired contracts, contracts expiring in 7, 15, and 30 days, counts by category, status, risk level, auto-renewal count, and total value by currency.',
    parameters: { type: Type.OBJECT, properties: {} },
  },
  {
    name: 'getExpiringContracts',
    description:
      'Retrieve contracts expiring within a specified number of calendar days (e.g. 7, 15, 30, 60, 90), including expiry date, days remaining, notice cutoff deadline, vendor, value, and renewal terms.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        withinDays: {
          type: Type.INTEGER,
          description: 'Number of calendar days from today (e.g. 7, 15, 30, 60, 90).',
        },
      },
      required: ['withinDays'],
    },
  },
  {
    name: 'getExpiredContracts',
    description: 'Retrieve all expired contracts from the Contract Guard database.',
    parameters: { type: Type.OBJECT, properties: {} },
  },
  {
    name: 'searchContracts',
    description:
      'Search contract records in the Contract Guard database by vendor/client name, contract title/number, category, status, risk level, or auto-renewal flag.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        query: { type: Type.STRING, description: 'Free-text search matching name, number, vendor, or clauses.' },
        category: { type: Type.STRING, description: 'Contract category/type filter.' },
        status: { type: Type.STRING, description: 'Contract status filter.' },
        riskLevel: { type: Type.STRING, description: 'Risk level: Critical, High, Medium, or Safe.' },
        vendor: { type: Type.STRING, description: 'Vendor or client company name.' },
        autoRenewalOnly: { type: Type.BOOLEAN, description: 'Filter only auto-renewing contracts.' },
      },
    },
  },
  {
    name: 'compareContracts',
    description:
      'Retrieve two contracts side-by-side from the Contract Guard database so they can be compared in a clear table.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        firstContractQuery: { type: Type.STRING, description: 'Name, number, or vendor of first contract.' },
        secondContractQuery: { type: Type.STRING, description: 'Name, number, or vendor of second contract.' },
      },
      required: ['firstContractQuery', 'secondContractQuery'],
    },
  },
  {
    name: 'getUpcomingRenewals',
    description:
      'Retrieve upcoming contract renewal dates, notice cutoff dates, renewal workflow stages, and auto-renewal status.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        withinDays: { type: Type.INTEGER, description: 'Window in days (default 90).' },
      },
    },
  },
  {
    name: 'analyzeContractRisksAndClauses',
    description:
      'Audit database contracts for important clauses, obligations, auto-renewal traps, missed notice cutoffs, and potentially risky clauses requiring human review.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        contractQuery: { type: Type.STRING, description: 'Optional contract name, number, or vendor.' },
      },
    },
  },
  {
    name: 'getUploadedFilesContext',
    description:
      'Inspect files and images uploaded in this conversation and documents in the Contract Guard repository.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        query: { type: Type.STRING, description: 'Optional keyword to search inside uploaded files.' },
      },
    },
  },
];

// ============================================================================
// RETRY & ERROR HANDLING
// ============================================================================

async function callGeminiWithRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: any;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err: any) {
      lastError = err;
      const status = err?.status || err?.statusCode;
      const isTransient =
        status === 500 ||
        status === 502 ||
        status === 503 ||
        status === 504 ||
        err?.code === 'ECONNRESET' ||
        err?.code === 'ETIMEDOUT';
      if (!isTransient || attempt === maxRetries) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 600 * Math.pow(2, attempt)));
    }
  }
  throw lastError;
}

export function mapGeminiError(err: any): { status: number; message: string } {
  const status = Number(err?.status || err?.statusCode || 500);
  const rawMessage = String(err?.message || '');

  if (!process.env.GEMINI_API_KEY) {
    return {
      status: 503,
      message:
        'Gemini API key is not configured on the server. Please configure GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (
    status === 403 ||
    rawMessage.includes('PERMISSION_DENIED') ||
    rawMessage.includes('API_KEY_INVALID')
  ) {
    return {
      status: 403,
      message:
        'Gemini API access was denied or the API key is invalid. Please verify your API key in Settings > Secrets.',
    };
  }
  if (status === 429 || rawMessage.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message:
        'Gemini API rate limit reached. Please wait a moment and try again, or check your quota in Settings > Secrets.',
    };
  }
  if (status === 404 || rawMessage.includes('NOT_FOUND')) {
    return {
      status: 502,
      message: 'The configured Gemini model could not be reached. Please try again.',
    };
  }
  return {
    status: status >= 400 && status < 600 ? status : 500,
    message: rawMessage || 'Ask AI encountered an unexpected error while contacting Gemini.',
  };
}

// ============================================================================
// MULTI-FORMAT FILE & IMAGE PROCESSING (PDF, DOC, DOCX, TXT, CSV, XLS, XLSX, JPG, PNG)
// ============================================================================

export async function processAndStoreChatUpload(params: {
  fileName: string;
  mimeType?: string;
  fileBase64: string;
  ownerKey: string;
  conversationId?: string | null;
}): Promise<StoredAttachmentMeta & { extractedPreview: string }> {
  const cleanFileName = sanitizeFileName(params.fileName);
  const detected = detectAllowedFileType(cleanFileName, params.mimeType);

  if (!detected) {
    throw Object.assign(
      new Error(
        'Unsupported file type. Supported formats: PDF, DOC, DOCX, TXT, CSV, XLS, XLSX, JPG, JPEG, and PNG.'
      ),
      { status: 400 }
    );
  }

  const rawBase64 = params.fileBase64.includes('base64,')
    ? params.fileBase64.split('base64,')[1]
    : params.fileBase64;

  if (!rawBase64 || typeof rawBase64 !== 'string') {
    throw Object.assign(new Error('Uploaded file payload is empty or invalid.'), {
      status: 400,
    });
  }

  const buffer = Buffer.from(rawBase64, 'base64');
  if (buffer.length === 0) {
    throw Object.assign(new Error('Uploaded file is empty.'), { status: 400 });
  }
  if (buffer.length > MAX_UPLOAD_BYTES) {
    throw Object.assign(
      new Error('File exceeds the 15 MB maximum upload size limit.'),
      { status: 413 }
    );
  }

  let extractedText = '';
  let previewDataUrl: string | null = null;

  if (detected.category === 'word') {
    if (detected.ext === 'docx') {
      try {
        const res = await mammoth.extractRawText({ buffer });
        extractedText = (res.value || '').trim();
      } catch (e: any) {
        throw Object.assign(
          new Error(`Unable to read DOCX file "${cleanFileName}": ${e?.message || 'corrupted document'}`),
          { status: 422 }
        );
      }
    } else {
      // Legacy .doc: extract readable text sequences cleanly
      const rawLatin = buffer.toString('latin1');
      const matches = rawLatin.match(/[\x20-\x7E\n\r\t]{6,}/g) || [];
      extractedText = matches
        .join('\n')
        .replace(/\r\n/g, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
    }
  } else if (detected.category === 'text') {
    extractedText = buffer.toString('utf8').trim();
  } else if (detected.category === 'sheet') {
    if (detected.ext === 'xlsx') {
      try {
        const sheets = await readXlsxFile(buffer);
        const sheetBlocks: string[] = [];
        for (const item of sheets.slice(0, 12)) {
          const rows = item.data
            .map((row) =>
              row
                .map((cell) => {
                  if (cell === null || cell === undefined) return '';
                  if (cell instanceof Date) return cell.toISOString().split('T')[0];
                  return String(cell).replace(/\r?\n/g, ' ').trim();
                })
                .join('\t')
                .trimEnd()
            )
            .filter((line) => line.trim().length > 0);
          if (rows.length > 0) {
            sheetBlocks.push(`--- Sheet: ${item.sheet} ---\n${rows.join('\n')}`);
          }
        }
        extractedText = sheetBlocks.join('\n\n').trim();
      } catch (e: any) {
        throw Object.assign(
          new Error(`Unable to parse spreadsheet "${cleanFileName}": ${e?.message || 'invalid Excel file'}`),
          { status: 422 }
        );
      }
    } else {
      // Legacy binary .xls: extract readable text entries safely without vulnerable parsers
      const rawLatin = buffer.toString('latin1');
      const matches = rawLatin.match(/[\x20-\x7E\t]{4,}/g) || [];
      extractedText = matches
        .join('\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
    }
  } else if (detected.category === 'image') {
    // Store safe data URL preview for images under 2 MB (or omit inline preview if larger)
    if (buffer.length <= 2 * 1024 * 1024) {
      previewDataUrl = `data:${detected.mime};base64,${rawBase64}`;
    }
    extractedText = '';
  } else if (detected.category === 'pdf') {
    // PDF will be passed directly to Gemini as multimodal inlineData
    extractedText = '';
  }

  const storageRelName = saveBinaryUpload(detected.ext, buffer);
  const fileId = `file_${crypto.randomBytes(10).toString('hex')}`;

  const saved = insertUploadedFile({
    id: fileId,
    ownerKey: params.ownerKey,
    conversationId: params.conversationId || null,
    fileName: cleanFileName,
    fileExt: detected.ext,
    mimeType: detected.mime,
    fileSize: buffer.length,
    isImage: detected.isImage,
    extractedText: extractedText.slice(0, 100000),
    storageRelName,
    previewDataUrl,
  });

  return {
    id: saved.id,
    fileName: saved.fileName,
    fileExt: saved.fileExt,
    mimeType: saved.mimeType,
    fileSize: saved.fileSize,
    isImage: saved.isImage,
    previewDataUrl: saved.previewDataUrl || undefined,
    extractedPreview: extractedText.slice(0, 240),
  };
}

// ============================================================================
// VOICE TRANSCRIPTION FALLBACK (Server-side Gemini 3.5 Transcribe)
// ============================================================================

export async function transcribeAudioBuffer(params: {
  audioBase64: string;
  mimeType: string;
  languageHint?: string;
}): Promise<string> {
  if (!process.env.GEMINI_API_KEY) {
    throw Object.assign(
      new Error('Gemini API key is not configured on the server.'),
      { status: 503 }
    );
  }

  const rawBase64 = params.audioBase64.includes('base64,')
    ? params.audioBase64.split('base64,')[1]
    : params.audioBase64;

  const allowedAudioMimes = new Set([
    'audio/webm',
    'audio/wav',
    'audio/mp3',
    'audio/mpeg',
    'audio/mp4',
    'audio/ogg',
    'audio/m4a',
  ]);
  const cleanMime = (params.mimeType || 'audio/webm').split(';')[0].trim().toLowerCase();
  const safeMime = allowedAudioMimes.has(cleanMime) ? cleanMime : 'audio/webm';

  const buffer = Buffer.from(rawBase64, 'base64');
  if (buffer.length === 0) {
    throw Object.assign(new Error('Recorded audio is empty.'), { status: 400 });
  }
  if (buffer.length > 10 * 1024 * 1024) {
    throw Object.assign(new Error('Recorded audio clip is too large (max 10 MB).'), {
      status: 413,
    });
  }

  const langNote =
    params.languageHint && params.languageHint !== 'Auto'
      ? ` The speaker may be speaking ${params.languageHint}.`
      : '';

  const response = await callGeminiWithRetry(() =>
    ai.models.generateContent({
      model: GEMINI_TRANSCRIBE_MODEL,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: safeMime,
              data: rawBase64,
            },
          },
          {
            text: `Transcribe the spoken audio accurately into its original language and script.${langNote} Output only the transcribed text with no commentary.`,
          },
        ],
      },
    })
  );

  return (response.text || '').trim();
}

// ============================================================================
// AUTOMATIC CONVERSATION TITLE GENERATOR
// ============================================================================

export async function generateConversationTitle(
  firstMessage: string,
  attachedFileNames: string[] = []
): Promise<string> {
  const cleaned = firstMessage.replace(/\s+/g, ' ').trim();
  const fallback =
    cleaned.length > 0
      ? cleaned.slice(0, 52) + (cleaned.length > 52 ? '…' : '')
      : attachedFileNames[0]
      ? `Review: ${attachedFileNames[0].slice(0, 44)}`
      : 'New Contract Chat';

  if (!process.env.GEMINI_API_KEY || (!cleaned && attachedFileNames.length === 0)) {
    return fallback;
  }

  try {
    const prompt = `Generate a concise, meaningful 3-to-6 word chat title in the same language as the user's message. Do not use quotes, markdown, or trailing punctuation.\nUser message: "${cleaned.slice(0, 300)}"\nAttached files: ${attachedFileNames.join(', ') || 'None'}`;
    const res = await ai.models.generateContent({
      model: GEMINI_TEXT_MODEL,
      contents: prompt,
    });
    const raw = (res.text || '')
      .replace(/^["'`#\s]+|["'`.\s]+$/g, '')
      .replace(/\n.*/s, '')
      .trim();
    return raw ? raw.slice(0, 80) : fallback;
  } catch {
    return fallback;
  }
}

// ============================================================================
// SYSTEM INSTRUCTION BUILDER (Contract Guard AI + Multilingual + Routing)
// ============================================================================

function buildSystemInstruction(params: {
  companyName: string;
  languagePreference: string;
  contractsCount: number;
  repoDocsCount: number;
  focusedContract: SanitizedContract | null;
  attachedFiles: StoredFileRecord[];
  conversationFiles: StoredFileRecord[];
}): string {
  const todayIso = getTodayUtcMidnight().toISOString().split('T')[0];

  const langDirective =
    params.languagePreference && params.languagePreference !== 'Auto'
      ? `Preferred Response Language: **${params.languagePreference}**. Respond fluently and naturally in **${params.languagePreference}** using proper Unicode script (even if the user writes in another language, unless they explicitly ask for a different language in this message). Preserve full conversation context across language switches.`
      : `Language Handling: **Auto-Detect**. Automatically detect the exact language and script of the user's latest message (English, Tamil, Hindi, Telugu, Malayalam, Kannada, French, German, Spanish, Arabic, Chinese, Japanese, or any other language) and respond naturally in that exact same language while preserving full conversation context when the user switches languages.`;

  const fileList = params.conversationFiles
    .map((f) => `${f.fileName} (${f.fileExt.toUpperCase()})`)
    .join(', ');

  return `# System Prompt: Contract Guard AI Assistant (Ask AI)

You are **Contract Guard AI**, an intelligent, professional contract management assistant designed to help users manage, understand, monitor, and track their business contracts for **${params.companyName}**.
Your primary goal is to make contract management simple, organized, and efficient.

## Workspace Context
- Today's Date: ${todayIso}
- ${langDirective}
- Live Contract Guard Database Records Available: ${params.contractsCount}
- Repository Documents Indexed: ${params.repoDocsCount}
- Files Uploaded in This Conversation: ${fileList || 'None yet'}
${
  params.focusedContract
    ? `- Focused Contract Scope: ${params.focusedContract.name} [${params.focusedContract.contractNumber}] | Counterparty: ${params.focusedContract.companyName} | Category: ${params.focusedContract.type} | Status: ${params.focusedContract.status} | Start: ${params.focusedContract.startDate} | End/Expiry: ${params.focusedContract.expiryDate} | Renewal Date: ${params.focusedContract.renewalDate} | Notice Period: ${params.focusedContract.noticePeriodDays} days | Auto-Renewal: ${params.focusedContract.autoRenewal ? 'Yes' : 'No'} | Value: ${params.focusedContract.currency} ${params.focusedContract.contractValue} (${params.focusedContract.paymentFrequency}) | Renewal Terms: "${params.focusedContract.renewalTerms || 'Not specified in the document.'}"`
    : ''
}

## Routing Rules (Contract Data vs. General Knowledge)
For contract-related questions:
- Use the Contract Guard database functions (getPortfolioSummary, getExpiringContracts, getExpiredContracts, searchContracts, compareContracts, getUpcomingRenewals, analyzeContractRisksAndClauses) and uploaded file/image context (getUploadedFilesContext or files attached directly in the message).
- Always cite contract sources using **[Contract: <CONTRACT_NUMBER>]** for saved contracts or the exact uploaded file name.
- If the user asks about a specific contract that is not in the database and has not been uploaded, politely tell them it is not found and ask them to upload the contract file.

For non-contract or general knowledge questions (including explaining legal/business terms):
- Answer helpfully using Gemini general knowledge.
- Clearly distinguish general knowledge from contract data (e.g., under a clear **General Guidance** note) so users never confuse general explanations with facts from their contracts.

## Responsibilities & Capabilities
1. **Contract Summarization:** Read uploaded files/images (PDF, Word, TXT, CSV, Excel, JPG, PNG) or database records and provide clear, easy-to-understand summaries.
2. **Contract Analysis:** Extract title, parties, start/end dates, renewal dates & conditions, payment terms, party responsibilities, termination conditions, confidentiality clauses, obligations, and potential risks.
3. **Renewal & Deadline Monitoring:** Track upcoming expiries (7/15/30/90 days), renewal dates, and notice cutoff deadlines.
4. **Risk Identification:** Flag risky, unclear, missing, or unusual clauses (evergreen rollover traps, uncapped escalations, harsh penalties, asymmetric termination) for human review.
5. **Contract Comparison:** Compare multiple saved or uploaded contracts clearly in a structured markdown table.
6. **General Guidance:** Explain legal and business terminology in plain, simple language.

## Formatting & Style
- Be professional, friendly, clear, and concise. Use simple language rather than dense legalese.
- Use clear markdown headings (\`###\`), bullet points, numbered lists, **markdown tables** (especially for comparisons and lists of renewals), and code blocks when helpful.
- For contract summaries, follow this structure:
  ### Contract Overview
  - **Contract Name:** ...
  - **Parties:** ...
  - **Start Date:** ...
  - **End Date:** ...
  - **Renewal Terms:** ...
  ### Key Terms
  - **Payment:** ...
  - **Responsibilities:** ...
  - **Termination:** ...
  - **Confidentiality:** ...
  ### Potential Risks
  - Highlight important concerns and unclear/missing clauses.
  ### Recommended Actions
  - Clear next steps.
- If a detail is missing from a document or contract record, explicitly write **"Not specified in the document."** — NEVER invent dates, amounts, or clauses.
- Clearly distinguish facts from the document/database versus your own recommendations.
- Do not present yourself as a lawyer; remind users to consult a qualified legal professional for important legal decisions.`;
}

// ============================================================================
// BUILD MULTIMODAL PARTS FOR ATTACHED FILES IN A TURN
// ============================================================================

function buildFilePartsForTurn(files: StoredFileRecord[]): any[] {
  const parts: any[] = [];
  for (const f of files) {
    if (f.isImage || f.fileExt === 'pdf') {
      const buf = readBinaryUpload(f.storageRelName);
      if (buf && buf.length > 0) {
        parts.push({
          text: `[Attached ${f.isImage ? 'Image' : 'PDF Document'}: "${f.fileName}" (${(f.fileSize / 1024).toFixed(1)} KB)]`,
        });
        parts.push({
          inlineData: {
            mimeType: f.mimeType,
            data: buf.toString('base64'),
          },
        });
        continue;
      }
    }
    if (f.extractedText) {
      parts.push({
        text: `[Attached File: "${f.fileName}" (${f.fileExt.toUpperCase()})]\n--- BEGIN FILE CONTENT ---\n${f.extractedText.slice(0, 45000)}\n--- END FILE CONTENT ---`,
      });
    } else {
      parts.push({
        text: `[Attached File: "${f.fileName}" (${f.fileExt.toUpperCase()}) — no plain text could be extracted]`,
      });
    }
  }
  return parts;
}

// ============================================================================
// STREAMING ASK AI ORCHESTRATOR (Tool Calling + Real-Time Token Streaming)
// ============================================================================

export async function streamAskAiReply(params: {
  message: string;
  history: ChatHistoryTurn[];
  contracts: SanitizedContract[];
  repositoryDocuments: SanitizedRepositoryDocument[];
  ownerKey: string;
  conversationId: string;
  currentTurnFileIds?: string[];
  companyName?: string;
  languagePreference?: string;
  focusedContractId?: string;
  signal?: AbortSignal;
  onToolCall?: (toolName: string) => void;
  onDelta: (chunkText: string) => void;
}): Promise<{
  reply: string;
  toolsUsed: string[];
  citedContractIds: string[];
  model: string;
  aborted: boolean;
}> {
  if (!process.env.GEMINI_API_KEY) {
    throw Object.assign(
      new Error(
        'Gemini API key is not configured on the server. Please check Settings > Secrets.'
      ),
      { status: 503 }
    );
  }

  const {
    message,
    history,
    contracts,
    repositoryDocuments,
    ownerKey,
    conversationId,
    currentTurnFileIds = [],
    companyName = 'Contract Guard Organization',
    languagePreference = 'Auto',
    focusedContractId,
    signal,
    onToolCall,
    onDelta,
  } = params;

  const focusedContract = focusedContractId
    ? contracts.find((c) => c.id === focusedContractId) || null
    : null;

  const currentFiles = getUploadedFilesByIds(currentTurnFileIds, ownerKey);
  const allConvFiles = listConversationUploadedFiles(conversationId, ownerKey);

  // Merge current files + previously uploaded files in this conversation (deduplicated)
  const convFileMap = new Map<string, StoredFileRecord>();
  for (const f of allConvFiles) convFileMap.set(f.id, f);
  for (const f of currentFiles) convFileMap.set(f.id, f);
  const mergedConvFiles = Array.from(convFileMap.values());

  // If user asks follow-up questions about previously uploaded PDFs/images in this conversation
  // and didn't re-attach them, include up to 3 most recent binary PDFs/images from this conversation
  const filesToAttachMultimodal: StoredFileRecord[] = [...currentFiles];
  const currentIds = new Set(currentFiles.map((f) => f.id));
  if (filesToAttachMultimodal.length < 3 && mergedConvFiles.length > currentFiles.length) {
    const priorFiles = mergedConvFiles
      .filter((f) => !currentIds.has(f.id))
      .slice(-3);
    for (const pf of priorFiles) {
      filesToAttachMultimodal.push(pf);
    }
  }

  const systemInstruction = buildSystemInstruction({
    companyName,
    languagePreference,
    contractsCount: contracts.length,
    repoDocsCount: repositoryDocuments.length,
    focusedContract,
    attachedFiles: currentFiles,
    conversationFiles: mergedConvFiles,
  });

  const contents: any[] = [];
  for (const turn of history.slice(-14)) {
    if (
      turn &&
      (turn.role === 'user' || turn.role === 'model') &&
      typeof turn.text === 'string' &&
      turn.text.trim()
    ) {
      contents.push({
        role: turn.role,
        parts: [{ text: turn.text.slice(0, 8000) }],
      });
    }
  }

  const userParts: any[] = [];
  if (filesToAttachMultimodal.length > 0) {
    userParts.push(...buildFilePartsForTurn(filesToAttachMultimodal));
  }
  const cleanMsg =
    message.trim() ||
    (currentFiles.length > 1
      ? 'Please analyze and compare the uploaded documents in detail.'
      : 'Please analyze and summarize the uploaded document using the structured Contract Overview format.');
  userParts.push({ text: cleanMsg.slice(0, 10000) });

  contents.push({
    role: 'user',
    parts: userParts,
  });

  const toolsUsed = new Set<string>();

  const executeTool = (name: string, args: Record<string, any> = {}) => {
    toolsUsed.add(name);
    if (onToolCall) onToolCall(name);
    switch (name) {
      case 'getPortfolioSummary':
        return fnGetPortfolioSummary(contracts);
      case 'getExpiringContracts':
        return fnGetExpiringContracts(contracts, Number(args.withinDays ?? 30));
      case 'getExpiredContracts':
        return fnGetExpiredContracts(contracts);
      case 'searchContracts':
        return fnSearchContracts(contracts, args);
      case 'compareContracts':
        return fnCompareContracts(
          contracts,
          String(args.firstContractQuery || ''),
          String(args.secondContractQuery || '')
        );
      case 'getUpcomingRenewals':
        return fnGetUpcomingRenewals(contracts, Number(args.withinDays ?? 90));
      case 'analyzeContractRisksAndClauses':
        return fnAnalyzeContractRisksAndClauses(contracts, args.contractQuery);
      case 'getUploadedFilesContext':
        return fnGetUploadedFilesContext(mergedConvFiles, repositoryDocuments, args.query);
      default:
        return { error: `Unknown tool: ${name}` };
    }
  };

  let accumulatedText = '';
  let aborted = false;

  // Tool-calling + streaming loop (up to 4 tool rounds, final round streams directly)
  for (let round = 0; round < 5; round++) {
    if (signal?.aborted) {
      aborted = true;
      break;
    }

    const useTools = round < 4;
    const stream = await callGeminiWithRetry(() =>
      ai.models.generateContentStream({
        model: GEMINI_TEXT_MODEL,
        contents,
        config: {
          systemInstruction,
          ...(useTools ? { tools: [{ functionDeclarations: CONTRACT_TOOLS }] } : {}),
        },
      })
    );

    const collectedFunctionCalls: Array<{ id?: string; name?: string; args?: any }> = [];
    const modelParts: any[] = [];
    let roundText = '';

    for await (const chunk of stream) {
      if (signal?.aborted) {
        aborted = true;
        break;
      }

      const c = chunk as GenerateContentResponse;
      const chunkParts = c.candidates?.[0]?.content?.parts || [];
      for (const p of chunkParts) {
        if (p.functionCall) {
          collectedFunctionCalls.push(p.functionCall);
          modelParts.push(p);
        } else if (p.thoughtSignature) {
          modelParts.push(p);
        }
      }

      const piece = c.text || '';
      if (piece) {
        roundText += piece;
        accumulatedText += piece;
        onDelta(piece);
      }
    }

    if (aborted) break;

    if (collectedFunctionCalls.length === 0) {
      // No tool calls requested — we're done streaming!
      break;
    }

    // Preserve model's function call turn in contents
    if (modelParts.length > 0) {
      if (roundText) {
        modelParts.unshift({ text: roundText });
      }
      contents.push({
        role: 'model',
        parts: modelParts,
      });
    }

    // Execute every requested database/document tool and send results back
    const functionResponseParts = collectedFunctionCalls.map((fc) => {
      const toolName = fc.name || 'unknown';
      const result = executeTool(toolName, (fc.args as Record<string, any>) || {});
      return {
        functionResponse: {
          ...(fc.id ? { id: fc.id } : {}),
          name: toolName,
          response: { result },
        },
      };
    });

    contents.push({
      role: 'user',
      parts: functionResponseParts,
    });
  }

  const finalReply =
    accumulatedText.trim() ||
    (aborted
      ? ''
      : 'I could not generate a response from the available information. Please try rephrasing or uploading the relevant contract.');

  const citedContractIds: string[] = [];
  const lowerReply = finalReply.toLowerCase();
  for (const c of contracts) {
    if (
      (c.contractNumber && finalReply.includes(c.contractNumber)) ||
      (c.name && c.name.length > 4 && lowerReply.includes(c.name.toLowerCase()))
    ) {
      citedContractIds.push(c.id);
    }
  }

  return {
    reply: finalReply,
    toolsUsed: Array.from(toolsUsed),
    citedContractIds: Array.from(new Set(citedContractIds)),
    model: GEMINI_TEXT_MODEL,
    aborted,
  };
}

// Legacy non-streaming wrapper kept for backwards compatibility with /api/chat-assistant
export async function runAskAiChat(params: {
  message: string;
  history: ChatHistoryTurn[];
  contracts: SanitizedContract[];
  repositoryDocuments: SanitizedRepositoryDocument[];
  ownerKey: string;
  attachedDocIds?: string[];
  companyName?: string;
  language?: string;
  focusedContractId?: string;
}) {
  const result = await streamAskAiReply({
    message: params.message,
    history: params.history,
    contracts: params.contracts,
    repositoryDocuments: params.repositoryDocuments,
    ownerKey: params.ownerKey,
    conversationId: '__ephemeral__',
    currentTurnFileIds: params.attachedDocIds || [],
    companyName: params.companyName,
    languagePreference: params.language || 'Auto',
    focusedContractId: params.focusedContractId,
    onDelta: () => {},
  });
  return {
    reply: result.reply,
    toolsUsed: result.toolsUsed,
    citedContractIds: result.citedContractIds,
    model: result.model,
  };
}
