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
  analyzeUploadedDocument,
  deleteUploadedDocument,
  sanitizeContracts,
  sanitizeRepositoryDocuments,
  sanitizeFileName,
  detectAllowedFileType,
  mapGeminiError,
} from './server/askAiService';

dotenv.config();

const app = express();
const PORT = parseInt(process.env.PORT || '3000', 10);

app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ extended: true, limit: '25mb' }));

// Helper to verify authorized user identity from request headers
function getAuthorizedOwnerKey(req: express.Request): string | null {
  const authFlag = String(req.header('x-contractguard-auth') || '').trim().toLowerCase();
  const userEmail = String(req.header('x-contractguard-user') || '').trim().toLowerCase();
  if (authFlag !== 'authenticated' || !userEmail || userEmail.length > 200) {
    return null;
  }
  return userEmail;
}

// Automated Document Processing API endpoint for contract PDFs & DOCX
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
      const detectedType = detectAllowedFileType(cleanFileName, mimeType);

      if (detectedType === 'docx') {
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
1. 'expiryDate': The exact expiration or termination date of the agreement (format: YYYY-MM-DD). If not stated as a fixed calendar date, calculate it from the effective/commencement date plus the term (e.g., 1 year, 2 years, 3 years from start date).
2. 'renewalTerms': A thorough, complete extraction of the Renewal Terms and Conditions clause. Include:
   - Notice deadline requirement (e.g. 30, 45, 60, or 90 days prior written notice)
   - Auto-renewal / evergreen renewal provisions (e.g. automatically renews for successive 1-year terms unless terminated)
   - Price adjustment or escalation caps upon renewal (e.g. CPI indexation, max 5% increase)
   - Extension options and mutual consent requirements
   - Termination for convenience window before renewal cutoff

Also extract:
3. 'contractName': Official agreement title.
4. 'companyName': Counterparty / vendor / client company entity name.
5. 'startDate': Contract commencement or effective date (format: YYYY-MM-DD).
6. 'renewalDate': Target milestone date when renewal decision must be enacted (format: YYYY-MM-DD, typically 30-60 days before expiry date).
7. 'noticePeriodDays': Number of days required for renewal notice.
8. 'autoRenewal': Boolean indicating if automatic renewal is enabled.
9. 'contractValue': Monetary value or annual commitment amount as a number.
10. 'currency': Currency symbol or code (INR, USD, EUR, GBP).
11. 'type': One of: Vendor Agreement, Service Agreement, Software License, Lease/Rental Agreement, Maintenance Agreement, Non-Disclosure Agreement (NDA), Employment Contract, Partnership Agreement, Customer Agreement.
12. 'paymentFrequency': Monthly, Quarterly, Half-yearly, Annual, One-time.
13. 'description': Executive summary of scope and deliverables.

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
            expiryDate: {
              type: Type.STRING,
              description: 'The exact contract expiry date or end date in YYYY-MM-DD format.',
            },
            renewalTerms: {
              type: Type.STRING,
              description:
                'Detailed extraction of the renewal terms and conditions: renewal notice deadlines, evergreen provisions, auto-extension clauses, price escalation caps, renegotiation conditions, and cancellation windows.',
            },
            contractName: {
              type: Type.STRING,
              description: 'Official title or name of the agreement.',
            },
            companyName: {
              type: Type.STRING,
              description: 'Name of the vendor, counterparty, client, or supplier.',
            },
            startDate: {
              type: Type.STRING,
              description: 'Contract commencement or effective date in YYYY-MM-DD format.',
            },
            renewalDate: {
              type: Type.STRING,
              description:
                'The scheduled date when renewal decision or notice must be given in YYYY-MM-DD format.',
            },
            noticePeriodDays: {
              type: Type.INTEGER,
              description: 'Number of calendar days required for prior written notice.',
            },
            autoRenewal: {
              type: Type.BOOLEAN,
              description: 'True if contract contains automatic renewal or rollover clause.',
            },
            contractValue: {
              type: Type.NUMBER,
              description: 'Total financial commitment or annual value as a numeric amount.',
            },
            currency: {
              type: Type.STRING,
              description: 'INR, USD, EUR, or GBP.',
            },
            type: {
              type: Type.STRING,
              description:
                'Vendor Agreement, Service Agreement, Software License, Lease/Rental Agreement, etc.',
            },
            paymentFrequency: {
              type: Type.STRING,
              description: 'Monthly, Quarterly, Half-yearly, Annual, One-time.',
            },
            description: {
              type: Type.STRING,
              description: 'Executive summary of scope, service levels, and key deliverables.',
            },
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

// Health check endpoint
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'ContractGuard Ask AI & Document Intelligence API' });
});

// Shared handler for Ask AI conversational contract & document intelligence
async function handleAskAiChatRequest(req: express.Request, res: express.Response) {
  try {
    const {
      message,
      history = [],
      contracts = [],
      documents = [],
      attachedDocIds = [],
      companyName = 'Contract Guard Organization',
      language = 'English',
      focusedContractId,
    } = req.body || {};

    if (!message || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({
        success: false,
        error: 'Please enter a message to ask Ask AI.',
      });
    }

    if (message.length > 8000) {
      return res.status(400).json({
        success: false,
        error: 'Message is too long. Please keep questions under 8,000 characters.',
      });
    }

    // Resolve authorized owner key for uploaded document isolation
    const authorizedOwner = getAuthorizedOwnerKey(req);
    const safeAttachedDocIds =
      authorizedOwner && Array.isArray(attachedDocIds)
        ? attachedDocIds
            .filter((id): id is string => typeof id === 'string' && id.startsWith('askdoc-'))
            .slice(0, 10)
        : [];

    const sanitizedContracts = sanitizeContracts(contracts);
    const sanitizedDocs = sanitizeRepositoryDocuments(documents);
    const sanitizedHistory = Array.isArray(history)
      ? history
          .filter(
            (h: any) =>
              h &&
              (h.role === 'user' || h.role === 'model') &&
              typeof h.text === 'string'
          )
          .slice(-16)
      : [];

    const result = await runAskAiChat({
      message: message.trim(),
      history: sanitizedHistory,
      contracts: sanitizedContracts,
      repositoryDocuments: sanitizedDocs,
      ownerKey: authorizedOwner || 'guest',
      attachedDocIds: safeAttachedDocIds,
      companyName: typeof companyName === 'string' ? companyName.slice(0, 160) : 'Contract Guard',
      language: typeof language === 'string' ? language.slice(0, 60) : 'English',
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
    console.error('Server error in Ask AI chat endpoint:', err?.message || err);
    const mapped = mapGeminiError(err);
    return res.status(mapped.status).json({
      success: false,
      error: mapped.message,
    });
  }
}

app.post('/api/ask-ai/chat', handleAskAiChatRequest);
app.post('/api/chat-assistant', handleAskAiChatRequest);

// Document Intelligence Upload & Analysis endpoint (PDF & DOCX — authorized users only)
app.post('/api/ask-ai/upload-document', async (req, res) => {
  try {
    const ownerKey = getAuthorizedOwnerKey(req);
    if (!ownerKey) {
      return res.status(401).json({
        success: false,
        error:
          'Authentication required. Please sign in to upload and analyze PDF or DOCX contracts with Ask AI.',
      });
    }

    const { fileName, mimeType, fileBase64 } = req.body || {};
    if (!fileBase64 || typeof fileBase64 !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'No document file was provided.',
      });
    }

    const analysis = await analyzeUploadedDocument({
      fileName: typeof fileName === 'string' ? fileName : 'Contract.pdf',
      mimeType: typeof mimeType === 'string' ? mimeType : undefined,
      fileBase64,
      ownerKey,
    });

    return res.json({
      success: true,
      analysis,
      source: GEMINI_TEXT_MODEL,
    });
  } catch (err: any) {
    console.error('Server error in Ask AI document upload:', err?.message || err);
    const mapped = mapGeminiError(err);
    return res.status(mapped.status).json({
      success: false,
      error: mapped.message,
    });
  }
});

// Remove uploaded document from active Ask AI session
app.delete('/api/ask-ai/document/:docId', (req, res) => {
  const ownerKey = getAuthorizedOwnerKey(req);
  if (!ownerKey) {
    return res.status(401).json({ success: false, error: 'Authentication required.' });
  }
  const docId = String(req.params.docId || '').slice(0, 100);
  const removed = deleteUploadedDocument(docId, ownerKey);
  return res.json({ success: true, removed });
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
