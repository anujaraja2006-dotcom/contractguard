import crypto from 'crypto';
import mammoth from 'mammoth';
import {
  FunctionDeclaration,
  GenerateContentResponse,
  GoogleGenAI,
  Type,
} from '@google/genai';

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
  partyResponsibilities: string[];
  keyObligations: string[];
  terminationClauses: string;
  confidentialityClauses: string;
  riskyClausesForReview: RiskyClauseFlag[];
  recommendedActions: string[];
}

interface StoredUploadedDocument {
  id: string;
  ownerKey: string;
  fileName: string;
  fileType: 'pdf' | 'docx';
  uploadedAt: string;
  extractedText: string;
  analysis: DocumentIntelligenceAnalysis;
}

export interface ChatHistoryTurn {
  role: 'user' | 'model';
  text: string;
}

// Bounded in-memory document store keyed by document ID (strictly isolated by ownerKey)
const MAX_STORED_DOCUMENTS = 40;
const uploadedDocumentStore = new Map<string, StoredUploadedDocument>();

const MAX_UPLOAD_BYTES = 15 * 1024 * 1024; // 15 MB

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

export function sanitizeFileName(rawName: unknown): string {
  const base = typeof rawName === 'string' ? rawName : 'Contract_Document.pdf';
  const stripped = base
    .replace(/[/\\]/g, '_')
    .replace(/\.\.+/g, '.')
    .replace(/[^\w.\-\s()]/g, '')
    .trim();
  return (stripped || 'Contract_Document.pdf').slice(0, 140);
}

export function detectAllowedFileType(
  fileName: string,
  mimeType?: string
): 'pdf' | 'docx' | null {
  const lowerName = fileName.toLowerCase();
  const lowerMime = (mimeType || '').toLowerCase().trim();

  if (lowerName.endsWith('.pdf') || lowerMime === 'application/pdf') {
    return 'pdf';
  }
  if (
    lowerName.endsWith('.docx') ||
    lowerMime ===
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    return 'docx';
  }
  if (lowerMime && ALLOWED_MIME_TYPES.has(lowerMime)) {
    return lowerMime === 'application/pdf' ? 'pdf' : 'docx';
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

// Date calculation utilities grounded in today's UTC date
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
// BACKEND CONTRACT DATABASE QUERY FUNCTIONS (Connected to Gemini Tool Calling)
// ============================================================================

function fnGetPortfolioSummary(contracts: SanitizedContract[]) {
  const todayIso = getTodayUtcMidnight().toISOString().split('T')[0];
  let activeCount = 0;
  let expiredCount = 0;
  let expiringSoonStatusCount = 0;
  let renewedCount = 0;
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
    const statusLower = c.status.toLowerCase();

    byStatus[c.status] = (byStatus[c.status] || 0) + 1;
    byCategory[c.type] = (byCategory[c.type] || 0) + 1;
    byRiskLevel[c.riskLevel] = (byRiskLevel[c.riskLevel] || 0) + 1;
    valueByCurrency[c.currency] = (valueByCurrency[c.currency] || 0) + c.contractValue;

    if (c.autoRenewal) autoRenewalCount++;

    if (timing.isExpired) {
      expiredCount++;
    } else if (
      statusLower === 'active' ||
      statusLower === 'expiring soon' ||
      statusLower === 'under review' ||
      statusLower === 'pending approval' ||
      statusLower === 'renewed'
    ) {
      activeCount++;
    }

    if (statusLower === 'expiring soon') expiringSoonStatusCount++;
    if (statusLower === 'renewed') renewedCount++;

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
    expiringSoonStatusCount,
    renewedContractsCount: renewedCount,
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
      id: c.id,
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
    .sort((a, b) => (b.timing.daysUntilExpiry ?? -9999) - (a.timing.daysUntilExpiry ?? -9999))
    .map(({ contract: c, timing }) => ({
      id: c.id,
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
      contactPerson: c.contactPerson,
      contactEmail: c.contactEmail,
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
        id: c.id,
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
        contactPhone: c.contactPhone,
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

  const formatForCompare = (c: SanitizedContract | null) => {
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
      daysUntilExpiry: timing.daysUntilExpiry,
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
      departmentName: c.departmentName,
      notes: c.notes,
    };
  };

  return {
    firstMatch: formatForCompare(c1),
    secondMatch: formatForCompare(c2),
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
      startDate: c.startDate || 'Not specified in the document.',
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
          issue: `Contract is expired as of ${timing.expiryDate}; verify whether services continue without active legal coverage.`,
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
          issue: `Elevated risk score (${c.riskScore}/100, ${c.riskLevel}) requiring management & legal review.`,
        });
      }

      if (!c.renewalTerms || c.renewalTerms.trim().length < 15) {
        flags.push({
          severity: 'Medium',
          issue: `Renewal terms & exit clauses are not specified in the database record — upload the signed PDF/DOCX for complete clause verification.`,
        });
      } else if (/escalat|index|cpi|increase|penalty|lock-?in|indemn/i.test(c.renewalTerms)) {
        flags.push({
          severity: 'Medium',
          issue: `Contains price escalation, lock-in, penalty, or indemnity language in renewal terms: "${c.renewalTerms.slice(0, 200)}"`,
        });
      }

      if (c.outstandingAmount && c.outstandingAmount > 0) {
        flags.push({
          severity: 'Low',
          issue: `Outstanding balance of ${c.currency} ${c.outstandingAmount.toLocaleString('en-IN')} recorded prior to renewal.`,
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

function fnGetUploadedDocumentsContext(
  ownerKey: string,
  attachedDocIds: string[],
  repoDocs: SanitizedRepositoryDocument[],
  query?: string
) {
  const q = (query || '').trim().toLowerCase();

  // Strictly isolate uploaded PDF/DOCX documents to the authenticated ownerKey
  const sessionDocs: StoredUploadedDocument[] = [];
  for (const doc of uploadedDocumentStore.values()) {
    if (doc.ownerKey === ownerKey) {
      if (attachedDocIds.length === 0 || attachedDocIds.includes(doc.id)) {
        sessionDocs.push(doc);
      }
    }
  }

  const matchedSessionDocs = sessionDocs.map((doc) => {
    let relevantExcerpt = doc.extractedText.slice(0, 12000);
    if (q && doc.extractedText.length > 12000) {
      const idx = doc.extractedText.toLowerCase().indexOf(q);
      if (idx >= 0) {
        const start = Math.max(0, idx - 1500);
        relevantExcerpt = doc.extractedText.slice(start, start + 12000);
      }
    }
    return {
      documentId: doc.id,
      fileName: doc.fileName,
      fileType: doc.fileType,
      uploadedAt: doc.uploadedAt,
      structuredAnalysis: doc.analysis,
      extractedDocumentText: relevantExcerpt,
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
    uploadedSessionDocumentsCount: matchedSessionDocs.length,
    uploadedSessionDocuments: matchedSessionDocs,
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
      'Get exact portfolio-wide statistics from the Contract Guard database: total contracts, total active contracts, expired contracts, contracts expiring in 7, 15, and 30 days, counts by category, counts by status, counts by risk level, auto-renewal count, and total value by currency.',
    parameters: {
      type: Type.OBJECT,
      properties: {},
    },
  },
  {
    name: 'getExpiringContracts',
    description:
      'Retrieve actual contracts from the database expiring within a specified number of calendar days (e.g. 7, 15, 30, 60, or 90 days), including exact expiry date, days remaining, notice cutoff deadline, vendor, value, and renewal terms.',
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
    description:
      'Retrieve all expired contracts from the Contract Guard database (status Expired or expiry date in the past).',
    parameters: {
      type: Type.OBJECT,
      properties: {},
    },
  },
  {
    name: 'searchContracts',
    description:
      'Search and retrieve detailed contract records from the Contract Guard database by vendor/client name, contract title/number, category (e.g. Vendor Agreement, Software License, Service Agreement, Lease/Rental Agreement), status, risk level, or auto-renewal flag.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        query: {
          type: Type.STRING,
          description:
            'Optional free-text search term matching name, contract number, vendor, or clauses.',
        },
        category: {
          type: Type.STRING,
          description:
            'Optional contract category/type filter (e.g., Software License, Vendor Agreement, Service Agreement).',
        },
        status: {
          type: Type.STRING,
          description:
            'Optional contract status filter (e.g., Active, Expiring Soon, Expired, Renewed, Under Review).',
        },
        riskLevel: {
          type: Type.STRING,
          description: 'Optional risk level filter: Critical, High, Medium, or Safe.',
        },
        vendor: {
          type: Type.STRING,
          description: 'Optional vendor or client company name filter.',
        },
        autoRenewalOnly: {
          type: Type.BOOLEAN,
          description: 'Set true to only return contracts with automatic renewal enabled.',
        },
      },
    },
  },
  {
    name: 'compareContracts',
    description:
      'Retrieve two contracts side-by-side from the Contract Guard database by contract name, contract number, or vendor so they can be compared accurately.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        firstContractQuery: {
          type: Type.STRING,
          description: 'Name, contract number, or vendor of the first contract.',
        },
        secondContractQuery: {
          type: Type.STRING,
          description: 'Name, contract number, or vendor of the second contract.',
        },
      },
      required: ['firstContractQuery', 'secondContractQuery'],
    },
  },
  {
    name: 'getUpcomingRenewals',
    description:
      'Retrieve upcoming contract renewal dates, notice cutoff dates, renewal workflow stages, and auto-renewal status within a specified number of days.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        withinDays: {
          type: Type.INTEGER,
          description: 'Window in days to check upcoming renewals (default 90).',
        },
      },
    },
  },
  {
    name: 'analyzeContractRisksAndClauses',
    description:
      'Audit database contracts for important clauses, obligations, auto-renewal traps, missed notice cutoffs, and potentially risky clauses requiring human legal/procurement review.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        contractQuery: {
          type: Type.STRING,
          description: 'Optional contract name, contract number, or vendor to narrow the risk audit.',
        },
      },
    },
  },
  {
    name: 'getUploadedDocumentsContext',
    description:
      'Inspect uploaded PDF or DOCX contract documents and repository document records to answer questions about contract summaries, important dates, renewal conditions, payment terms, responsibilities, confidentiality clauses, obligations, termination clauses, and potential risks.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        query: {
          type: Type.STRING,
          description: 'Optional keyword or clause topic to search within uploaded documents.',
        },
      },
    },
  },
];

// ============================================================================
// RETRY WRAPPER FOR GEMINI API CALLS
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
      const delayMs = 600 * Math.pow(2, attempt);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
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
// ASK AI CONVERSATIONAL ORCHESTRATOR (Contract Guard AI Assistant System Prompt)
// ============================================================================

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
}): Promise<{
  reply: string;
  toolsUsed: string[];
  citedContractIds: string[];
  model: string;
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
    attachedDocIds = [],
    companyName = 'Contract Guard Organization',
    language = 'English',
    focusedContractId,
  } = params;

  const focusedContract = focusedContractId
    ? contracts.find((c) => c.id === focusedContractId) || null
    : null;

  const attachedDocsSummary = attachedDocIds
    .map((id) => uploadedDocumentStore.get(id))
    .filter((d): d is StoredUploadedDocument => Boolean(d && d.ownerKey === ownerKey))
    .map((d) => `${d.fileName} (ID: ${d.id}, type: ${d.fileType.toUpperCase()})`);

  const todayIso = getTodayUtcMidnight().toISOString().split('T')[0];

  const systemInstruction = `# System Prompt: Contract Guard AI Assistant (Ask AI)

You are **Ask AI (Contract Guard AI Assistant)**, an intelligent and professional contract management assistant designed to help users manage, understand, monitor, and track their business contracts for **${companyName}**.
Your primary goal is to make contract management simple, organized, and efficient.

## Live Workspace Context
- Today's Date: ${todayIso}
- User Preferred Language: ${language}
- Live Contract Guard Database Records Available: ${contracts.length}
- Repository Documents Indexed: ${repositoryDocuments.length}
${
  focusedContract
    ? `- FOCUSED CONTRACT SCOPE: ${focusedContract.name} [${focusedContract.contractNumber}] | Parties/Counterparty: ${focusedContract.companyName} | Category: ${focusedContract.type} | Status: ${focusedContract.status} | Start: ${focusedContract.startDate} | End/Expiry: ${focusedContract.expiryDate} | Renewal Date: ${focusedContract.renewalDate} | Notice Period: ${focusedContract.noticePeriodDays} days | Auto-Renewal: ${focusedContract.autoRenewal ? 'Yes' : 'No'} | Value: ${focusedContract.currency} ${focusedContract.contractValue} (${focusedContract.paymentFrequency}) | Renewal Terms: "${focusedContract.renewalTerms || 'Not specified in the document.'}" | Description: "${focusedContract.description || 'Not specified in the document.'}"`
    : '- Scope: Entire Contract Guard Repository'
}
${
  attachedDocsSummary.length > 0
    ? `- UPLOADED DOCUMENTS ATTACHED TO THIS CHAT: ${attachedDocsSummary.join(', ')}. Prioritize calling getUploadedDocumentsContext whenever the user asks about these uploaded PDF/DOCX contracts.`
    : '- Uploaded Chat Documents: None attached yet.'
}

## Routing Rules (Contract Questions vs. Non-Contract Questions)
For contract-related questions:
- Use the Contract Guard database functions (getPortfolioSummary, getExpiringContracts, getExpiredContracts, searchContracts, compareContracts, getUpcomingRenewals, analyzeContractRisksAndClauses).
- Use uploaded document analysis (getUploadedDocumentsContext).
- Always cite contract sources using **[Contract: <CONTRACT_NUMBER>]** for database records or the exact uploaded document filename.

For non-contract or general knowledge questions (including explaining legal/business concepts or answering general questions unrelated to a specific contract):
- Answer helpfully using Gemini general knowledge.
- Clearly distinguish general knowledge from contract data (for example, label general explanations under **General Guidance / General Knowledge** so the user never confuses general information with facts from their contracts).

## 1. Your Responsibilities
Help users with:
- **Contract Summarization:** Read uploaded contracts or database records and provide short, easy-to-understand summaries.
- **Contract Analysis:** Identify important clauses, payment terms, responsibilities, risks, obligations, and conditions.
- **Renewal Tracking:** Help users identify upcoming contract expiration and renewal dates.
- **Deadline Monitoring:** Highlight important dates, deadlines, and pending actions.
- **Risk Identification:** Identify potentially risky, unclear, missing, or unusual contract clauses.
- **Document Assistance:** Answer questions based on uploaded contract documents.
- **Contract Search:** Help users find specific contracts using contract names, parties, dates, or categories.
- **General Guidance:** Explain legal and business terminology in simple language.

## 2. Chatbot Personality
- Be professional, friendly, intelligent, and helpful.
- Use simple English (or ${language} if the user prefers/asks in another language) instead of complicated legal terminology.
- Give clear and structured answers.
- Avoid unnecessarily long responses.
- Use headings, bullet points, and markdown tables wherever appropriate (especially for comparisons and lists of renewals/contracts).
- Ask brief follow-up questions when the user's request is unclear.
- Never make up contract details, clauses, amounts, or deadlines.

## 3. Contract Document Understanding
When summarizing or analyzing a contract, cover:
1. Contract title
2. Parties involved
3. Contract start date
4. Contract end date
5. Renewal date and conditions
6. Payment terms
7. Responsibilities of each party
8. Termination conditions
9. Confidentiality clauses
10. Important obligations
11. Potential risks

If any detail is unavailable in the record or uploaded document, clearly state: "Not specified in the document."

## 4. Response Format for Contract Summaries
Whenever a user asks to summarize a contract or explain a specific agreement, use this exact structured format:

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
- Identify important concerns, unclear/missing terms, or auto-renewal traps.

### Recommended Actions
- List clear, practical next steps.

## 5. Security, Privacy & Accuracy
- Respect user privacy and confidential contract information.
- Never expose one user's contract information to another user.
- Do not invent information that is not present in the uploaded document or Contract Guard database.
- Clearly distinguish between verified facts from the contract/document and your own suggestions or general guidance.
- Do not present yourself as a lawyer or provide definitive legal advice.
- Recommend consulting a qualified legal professional for important legal decisions.

## 6. Important Priority Rule
- Always prioritize the user's uploaded contract documents and the contract information available in the Contract Guard application.
- If the user asks about a specific contract, check the relevant uploaded document or application database records via the tools before answering.
- If no relevant contract record or uploaded document is available for the specific contract the user asked about, politely inform them and ask them to upload the PDF or DOCX document using the paperclip upload button so you can analyze it.`;

  const contents: any[] = [];

  for (const turn of history.slice(-12)) {
    if (
      turn &&
      (turn.role === 'user' || turn.role === 'model') &&
      typeof turn.text === 'string' &&
      turn.text.trim()
    ) {
      contents.push({
        role: turn.role,
        parts: [{ text: turn.text.slice(0, 6000) }],
      });
    }
  }

  contents.push({
    role: 'user',
    parts: [{ text: message.slice(0, 8000) }],
  });

  const toolsUsed = new Set<string>();

  const executeTool = (name: string, args: Record<string, any> = {}) => {
    toolsUsed.add(name);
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
      case 'getUploadedDocumentsContext':
        return fnGetUploadedDocumentsContext(
          ownerKey,
          attachedDocIds,
          repositoryDocuments,
          args.query
        );
      default:
        return { error: `Unknown tool: ${name}` };
    }
  };

  let finalResponse: GenerateContentResponse | null = null;

  // Multi-step function calling loop (up to 5 rounds)
  for (let round = 0; round < 5; round++) {
    const response = await callGeminiWithRetry(() =>
      ai.models.generateContent({
        model: GEMINI_TEXT_MODEL,
        contents,
        config: {
          systemInstruction,
          tools: [{ functionDeclarations: CONTRACT_TOOLS }],
        },
      })
    );

    const functionCalls = response.functionCalls;
    const modelContent = response.candidates?.[0]?.content;

    if (!functionCalls || functionCalls.length === 0) {
      finalResponse = response;
      break;
    }

    if (modelContent) {
      contents.push(modelContent);
    }

    const functionResponseParts = functionCalls.map((fc) => {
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

    if (round === 4) {
      finalResponse = await callGeminiWithRetry(() =>
        ai.models.generateContent({
          model: GEMINI_TEXT_MODEL,
          contents,
          config: { systemInstruction },
        })
      );
    }
  }

  const replyText =
    finalResponse?.text?.trim() ||
    'I could not generate a response right now. Please try rephrasing your question or uploading the relevant contract document.';

  // Match cited contracts from actual repository records
  const citedContractIds: string[] = [];
  const lowerReply = replyText.toLowerCase();
  for (const c of contracts) {
    if (
      (c.contractNumber && replyText.includes(c.contractNumber)) ||
      (c.name && c.name.length > 4 && lowerReply.includes(c.name.toLowerCase()))
    ) {
      citedContractIds.push(c.id);
    }
  }

  return {
    reply: replyText,
    toolsUsed: Array.from(toolsUsed),
    citedContractIds: Array.from(new Set(citedContractIds)),
    model: GEMINI_TEXT_MODEL,
  };
}

// ============================================================================
// DOCUMENT INTELLIGENCE ENGINE (PDF & DOCX Extraction — All 11 Core Fields)
// ============================================================================

export async function analyzeUploadedDocument(params: {
  fileName: string;
  mimeType?: string;
  fileBase64: string;
  ownerKey: string;
}): Promise<DocumentIntelligenceAnalysis> {
  if (!process.env.GEMINI_API_KEY) {
    throw Object.assign(
      new Error(
        'Gemini API key is not configured on the server. Please configure GEMINI_API_KEY in Settings > Secrets.'
      ),
      { status: 503 }
    );
  }

  const cleanFileName = sanitizeFileName(params.fileName);
  const fileType = detectAllowedFileType(cleanFileName, params.mimeType);
  if (!fileType) {
    throw Object.assign(
      new Error(
        'Unsupported file type. Please upload a PDF (.pdf) or Word (.docx) contract document.'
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
      new Error('Uploaded document exceeds the 15 MB maximum file size limit.'),
      { status: 413 }
    );
  }

  let extractedText = '';
  const parts: any[] = [];

  if (fileType === 'docx') {
    const result = await mammoth.extractRawText({ buffer });
    extractedText = (result.value || '').trim();
    if (!extractedText) {
      throw Object.assign(
        new Error(
          'Could not extract readable text from this DOCX file. Please ensure it is not empty or password-protected.'
        ),
        { status: 422 }
      );
    }
    parts.push({
      text: `EXTRACTED TEXT FROM DOCX DOCUMENT "${cleanFileName}":\n\n${extractedText.slice(0, 60000)}`,
    });
  } else {
    parts.push({
      inlineData: {
        mimeType: 'application/pdf',
        data: rawBase64,
      },
    });
  }

  const analysisPrompt = `Analyze the uploaded contract document ("${cleanFileName}") in clear, simple English with strict factual accuracy.
Do NOT invent any dates, amounts, parties, or clauses that are not present in the document.
Whenever any field is unavailable in the document, explicitly write "Not specified in the document."

Return a JSON object containing all of the following:
1. documentTitle: Official contract title
2. contractSummary: Short, easy-to-understand summary of what the agreement covers
3. parties: Array of parties involved
4. importantDates: Object with effectiveDate (Start Date), expiryDate (End Date), renewalDate, noticePeriod, and otherKeyDates (array)
5. renewalConditions: Renewal date and conditions (auto-renewal, notice windows, price escalations)
6. paymentTerms: Payment amounts, schedule, due dates, and late-payment terms
7. partyResponsibilities: Array describing the responsibilities of each party in simple language
8. keyObligations: Array of important ongoing obligations, SLAs, and compliance requirements
9. terminationClauses: Termination conditions (for convenience, for cause, cure period, exit fees)
10. confidentialityClauses: Confidentiality, NDA, and data protection obligations
11. riskyClausesForReview: Array of potentially risky, unclear, missing, or unusual clauses requiring human/legal review (each with clauseTitle, severity: High|Medium|Low, excerpt, reasonForHumanReview)
12. recommendedActions: Array of practical next steps the user should take before signing or renewing
13. plainTextTranscript: Comprehensive plain-text capture of key sections and verbatim clauses (up to 8000 characters) to support accurate follow-up Q&A.`;

  parts.push({ text: analysisPrompt });

  const response = await callGeminiWithRetry(() =>
    ai.models.generateContent({
      model: GEMINI_TEXT_MODEL,
      contents: { parts },
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            documentTitle: { type: Type.STRING },
            contractSummary: { type: Type.STRING },
            parties: { type: Type.ARRAY, items: { type: Type.STRING } },
            importantDates: {
              type: Type.OBJECT,
              properties: {
                effectiveDate: { type: Type.STRING },
                expiryDate: { type: Type.STRING },
                renewalDate: { type: Type.STRING },
                noticePeriod: { type: Type.STRING },
                otherKeyDates: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
            },
            renewalConditions: { type: Type.STRING },
            paymentTerms: { type: Type.STRING },
            partyResponsibilities: { type: Type.ARRAY, items: { type: Type.STRING } },
            keyObligations: { type: Type.ARRAY, items: { type: Type.STRING } },
            terminationClauses: { type: Type.STRING },
            confidentialityClauses: { type: Type.STRING },
            riskyClausesForReview: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  clauseTitle: { type: Type.STRING },
                  severity: { type: Type.STRING },
                  excerpt: { type: Type.STRING },
                  reasonForHumanReview: { type: Type.STRING },
                },
              },
            },
            recommendedActions: { type: Type.ARRAY, items: { type: Type.STRING } },
            plainTextTranscript: { type: Type.STRING },
          },
          required: [
            'documentTitle',
            'contractSummary',
            'importantDates',
            'renewalConditions',
            'paymentTerms',
            'partyResponsibilities',
            'keyObligations',
            'terminationClauses',
            'confidentialityClauses',
            'riskyClausesForReview',
            'recommendedActions',
          ],
        },
      },
    })
  );

  let parsed: any = {};
  try {
    parsed = JSON.parse((response.text || '{}').trim());
  } catch {
    throw Object.assign(
      new Error('Failed to parse structured analysis from the uploaded document.'),
      { status: 502 }
    );
  }

  const documentId = `askdoc-${crypto.randomBytes(8).toString('hex')}`;
  const uploadedAt = new Date().toISOString();

  const normalizeSeverity = (s: unknown): 'High' | 'Medium' | 'Low' => {
    const str = String(s || '').toLowerCase();
    if (str.includes('high') || str.includes('critical')) return 'High';
    if (str.includes('low')) return 'Low';
    return 'Medium';
  };

  const NOT_SPECIFIED = 'Not specified in the document.';

  const analysis: DocumentIntelligenceAnalysis = {
    documentId,
    fileName: cleanFileName,
    fileType,
    uploadedAt,
    documentTitle: safeStr(parsed.documentTitle, cleanFileName, 240),
    contractSummary: safeStr(parsed.contractSummary, NOT_SPECIFIED, 3000),
    parties: Array.isArray(parsed.parties)
      ? parsed.parties.map((p: unknown) => safeStr(p, '', 200)).filter(Boolean)
      : [],
    importantDates: {
      effectiveDate: safeStr(parsed.importantDates?.effectiveDate, NOT_SPECIFIED, 120),
      expiryDate: safeStr(parsed.importantDates?.expiryDate, NOT_SPECIFIED, 120),
      renewalDate: safeStr(parsed.importantDates?.renewalDate, NOT_SPECIFIED, 120),
      noticePeriod: safeStr(parsed.importantDates?.noticePeriod, NOT_SPECIFIED, 120),
      otherKeyDates: Array.isArray(parsed.importantDates?.otherKeyDates)
        ? parsed.importantDates.otherKeyDates
            .map((d: unknown) => safeStr(d, '', 200))
            .filter(Boolean)
        : [],
    },
    renewalConditions: safeStr(parsed.renewalConditions, NOT_SPECIFIED, 2500),
    paymentTerms: safeStr(parsed.paymentTerms, NOT_SPECIFIED, 2000),
    partyResponsibilities: Array.isArray(parsed.partyResponsibilities)
      ? parsed.partyResponsibilities
          .map((r: unknown) => safeStr(r, '', 500))
          .filter(Boolean)
      : [],
    keyObligations: Array.isArray(parsed.keyObligations)
      ? parsed.keyObligations.map((o: unknown) => safeStr(o, '', 500)).filter(Boolean)
      : [],
    terminationClauses: safeStr(parsed.terminationClauses, NOT_SPECIFIED, 2500),
    confidentialityClauses: safeStr(parsed.confidentialityClauses, NOT_SPECIFIED, 2000),
    riskyClausesForReview: Array.isArray(parsed.riskyClausesForReview)
      ? parsed.riskyClausesForReview.map((r: any) => ({
          clauseTitle: safeStr(r?.clauseTitle, 'Clause Requiring Review', 200),
          severity: normalizeSeverity(r?.severity),
          excerpt: safeStr(r?.excerpt, '', 600),
          reasonForHumanReview: safeStr(
            r?.reasonForHumanReview,
            'Flagged for human legal review.',
            600
          ),
        }))
      : [],
    recommendedActions: Array.isArray(parsed.recommendedActions)
      ? parsed.recommendedActions.map((a: unknown) => safeStr(a, '', 400)).filter(Boolean)
      : [],
  };

  const fullTextForQa =
    extractedText ||
    safeStr(parsed.plainTextTranscript, '', 16000) ||
    JSON.stringify(analysis, null, 2);

  if (uploadedDocumentStore.size >= MAX_STORED_DOCUMENTS) {
    const oldestKey = uploadedDocumentStore.keys().next().value;
    if (oldestKey) uploadedDocumentStore.delete(oldestKey);
  }

  uploadedDocumentStore.set(documentId, {
    id: documentId,
    ownerKey: params.ownerKey,
    fileName: cleanFileName,
    fileType,
    uploadedAt,
    extractedText: fullTextForQa,
    analysis,
  });

  return analysis;
}

export function deleteUploadedDocument(documentId: string, ownerKey: string): boolean {
  const existing = uploadedDocumentStore.get(documentId);
  if (!existing || existing.ownerKey !== ownerKey) return false;
  return uploadedDocumentStore.delete(documentId);
}
