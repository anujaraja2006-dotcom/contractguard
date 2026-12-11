import React, { useState } from 'react';
import {
  UploadCloud,
  FileText,
  Search,
  Sparkles,
  Eye,
  Download,
  X,
  FileCheck,
  Camera,
} from 'lucide-react';
import { ContractDocument, Contract } from '../types';
import { TranslationDictionary } from '../i18n/translations';
import { formatCurrency, formatDate } from '../utils/contractUtils';
import { extractContractTermsFromDocument } from '../utils/documentProcessor';
import { CameraContractScannerModal } from './CameraContractScannerModal';

interface DocumentsViewProps {
  documents: ContractDocument[];
  contracts: Contract[];
  t: TranslationDictionary;
  onUploadDocument: (newDoc: ContractDocument) => void;
  onLinkExtractedToContract?: (extractedData: any) => void;
}

export const DocumentsView: React.FC<DocumentsViewProps> = ({
  documents,
  contracts,
  t,
  onUploadDocument,
  onLinkExtractedToContract,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [isCameraScannerOpen, setIsCameraScannerOpen] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  // OCR Extraction States
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractedData, setExtractedData] = useState<any>(null);
  const [uploadedFileTemp, setUploadedFileTemp] = useState<File | null>(null);

  const filteredDocs = documents.filter((doc) => {
    const matchesSearch =
      doc.fileName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (doc.contractName && doc.contractName.toLowerCase().includes(searchQuery.toLowerCase()));
    if (!matchesSearch) return false;
    if (categoryFilter !== 'all' && doc.category !== categoryFilter) return false;
    return true;
  });

  const categories = ['Master Agreement', 'NDA', 'License', 'Amendment', 'Invoice', 'Other'];

  const handleFileDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processDocumentOcr(e.dataTransfer.files[0]);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processDocumentOcr(e.target.files[0]);
    }
  };

  const processDocumentOcr = async (file: File) => {
    setUploadedFileTemp(file);
    setIsExtracting(true);

    try {
      const result = await extractContractTermsFromDocument({ file });
      if (result.success && result.data) {
        setExtractedData({
          contractName:
            result.data.contractName || file.name.replace(/\.[^/.]+$/, '').replace(/_/g, ' '),
          vendorName: result.data.companyName || 'Enterprise Partner Ltd',
          startDate: result.data.startDate || new Date().toISOString().split('T')[0],
          endDate: result.data.expiryDate,
          expiryDate: result.data.expiryDate,
          renewalDate: result.data.renewalDate || result.data.expiryDate,
          renewalTerms: result.data.renewalTerms,
          noticePeriod: result.data.noticePeriodDays || 30,
          contractValue: result.data.contractValue || 1500000,
          currency: result.data.currency || 'INR',
          paymentTerms: result.data.paymentFrequency || 'Annual Net 30',
          autoRenewal: result.data.autoRenewal ?? true,
        });
      }
    } catch (e) {
      console.error('Error in document OCR:', e);
    } finally {
      setIsExtracting(false);
    }
  };

  const handleConfirmOcrSave = () => {
    if (!uploadedFileTemp) return;

    const newDoc: ContractDocument = {
      id: `doc-${Date.now()}`,
      fileName: uploadedFileTemp.name,
      fileType: uploadedFileTemp.type || 'application/pdf',
      fileSize: `${(uploadedFileTemp.size / (1024 * 1024)).toFixed(1)} MB`,
      category: 'Master Agreement',
      uploadDate: new Date().toISOString().split('T')[0],
      uploadedBy: 'Anuj Raja',
      version: 'v1.0',
      status: 'Verified',
      extractedFields: extractedData,
      contractName: extractedData?.contractName,
    };

    onUploadDocument(newDoc);
    setIsUploadModalOpen(false);
    setExtractedData(null);
    setUploadedFileTemp(null);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8 text-[#0F172A]">
      {/* 1. Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <span className="text-xs sm:text-sm uppercase tracking-widest text-[#C84B31] font-bold">
            Repository &amp; OCR Engine
          </span>
          <h1 className="font-serif text-4xl sm:text-5xl font-bold text-[#0F172A] mt-1.5 tracking-tight">
            Your Documents, Organized.
          </h1>
          <p className="text-sm sm:text-base text-slate-600 mt-1.5">
            Keep executed agreements, addendums, and invoices securely archived with automated
            OCR key-term extraction.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => setIsCameraScannerOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold uppercase tracking-wider rounded-xl bg-white hover:bg-slate-50 text-[#0B1528] border border-slate-200 shadow-2xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
            title="Scan physical contract using device camera"
          >
            <Camera className="w-4 h-4 text-[#C84B31]" />
            <span>Scan with Camera</span>
          </button>
          <button
            onClick={() => setIsUploadModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 text-xs sm:text-sm font-bold uppercase tracking-wider rounded-xl bg-[#0B1528] hover:bg-[#16243D] text-white shadow-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <UploadCloud className="w-4 h-4" />
            <span>Upload Agreement</span>
          </button>
        </div>
      </div>

      {/* 2. Search & Category Filter */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search documents by file name or agreement..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-slate-200 bg-slate-50 text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0B1528]/15"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by Category"
            className="px-3.5 py-2.5 text-sm font-semibold rounded-xl border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#0B1528]/15 cursor-pointer"
          >
            <option value="all">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 3. Documents Cards Grid */}
      {filteredDocs.length === 0 ? (
        <div className="bg-white p-12 text-center rounded-2xl border border-slate-200 text-slate-500 shadow-xs">
          <p className="text-base font-medium text-slate-900">
            No archived documents match your search criteria.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredDocs.map((doc) => (
            <div
              key={doc.id}
              className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs hover:shadow-md hover:border-slate-300 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-3.5">
                  <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-lg bg-slate-100 text-slate-700 border border-slate-200">
                    {doc.category}
                  </span>
                  <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-lg border border-emerald-200">
                    {doc.status}
                  </span>
                </div>

                <div className="flex items-center gap-3 mb-3">
                  <div className="w-11 h-11 rounded-xl bg-blue-50 border border-blue-200 text-[#0B1528] flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div className="overflow-hidden">
                    <h3
                      className="text-sm font-bold text-slate-900 truncate"
                      title={doc.fileName}
                    >
                      {doc.fileName}
                    </h3>
                    <p className="text-xs text-slate-500 truncate mt-0.5">
                      {doc.contractName || 'General Document'}
                    </p>
                  </div>
                </div>

                {doc.extractedFields && (
                  <div className="mt-3 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-2">
                    <div className="flex items-center justify-between text-slate-500">
                      <span>Expiry Date:</span>
                      <strong className="text-slate-900 font-bold tabular-nums">
                        {formatDate(
                          doc.extractedFields.expiryDate || doc.extractedFields.endDate || ''
                        )}
                      </strong>
                    </div>
                    {doc.extractedFields.renewalTerms && (
                      <div className="text-[11px] text-slate-700 line-clamp-2 italic bg-white p-2 rounded-lg border border-slate-200">
                        &ldquo;{doc.extractedFields.renewalTerms}&rdquo;
                      </div>
                    )}
                    <div className="flex items-center justify-between text-slate-500">
                      <span>Extracted Value:</span>
                      <strong className="text-[#0B1528] font-bold tabular-nums">
                        {formatCurrency(
                          doc.extractedFields.contractValue || 0,
                          doc.extractedFields.currency || 'INR'
                        )}
                      </strong>
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-5 pt-3.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span className="tabular-nums">
                  {doc.fileSize} • {doc.version}
                </span>
                <div className="flex items-center gap-1.5">
                  {onLinkExtractedToContract && doc.extractedFields && (
                    <button
                      onClick={() => {
                        onLinkExtractedToContract({
                          name: doc.contractName || doc.extractedFields?.contractName,
                          companyName: doc.extractedFields?.vendorName,
                          endDate: doc.extractedFields?.expiryDate || doc.extractedFields?.endDate,
                          expiryDate:
                            doc.extractedFields?.expiryDate || doc.extractedFields?.endDate,
                          renewalDate: doc.extractedFields?.renewalDate,
                          renewalTerms: doc.extractedFields?.renewalTerms,
                          startDate: doc.extractedFields?.startDate,
                          noticePeriodDays: doc.extractedFields?.noticePeriod,
                          contractValue: doc.extractedFields?.contractValue,
                          currency: doc.extractedFields?.currency,
                          autoRenewal: doc.extractedFields?.autoRenewal,
                        });
                      }}
                      className="py-1 px-2.5 rounded-lg bg-[#0B1528] hover:bg-[#16243D] text-white text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
                      title="Auto-Fill New Contract Form with Extracted Terms"
                    >
                      <Sparkles className="w-3 h-3 text-[#E8836B]" />
                      <span>Auto-Fill Form</span>
                    </button>
                  )}
                  <button
                    className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600 hover:text-[#0B1528] transition-colors cursor-pointer"
                    title="Preview document"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                  <button
                    className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600 hover:text-[#0B1528] transition-colors cursor-pointer"
                    title="Download copy"
                  >
                    <Download className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 4. Upload & OCR Extraction Modal */}
      {isUploadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl max-w-xl w-full p-6 sm:p-8 space-y-6 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <div>
                <span className="text-[11px] uppercase font-bold tracking-wider text-[#C84B31] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>AI OCR Extraction Engine</span>
                </span>
                <h3 className="font-serif text-2xl font-bold text-[#0F172A] mt-0.5">
                  Upload Contract Document
                </h3>
              </div>
              <button
                onClick={() => {
                  setIsUploadModalOpen(false);
                  setExtractedData(null);
                  setUploadedFileTemp(null);
                }}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Drag and Drop Zone */}
            {!extractedData && (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleFileDrop}
                className={`border-2 border-dashed rounded-2xl p-8 text-center transition-all cursor-pointer ${
                  dragOver
                    ? 'border-[#0B1528] bg-blue-50/50'
                    : 'border-slate-300 bg-slate-50 hover:border-slate-400'
                }`}
              >
                <UploadCloud className="w-10 h-10 text-[#0B1528] mx-auto mb-3" />
                <h4 className="text-sm font-semibold text-slate-900">
                  Drag and drop your contract PDF, DOCX, or scanned image
                </h4>
                <p className="text-xs text-slate-500 mt-1">
                  Supports PDF, DOCX, PNG up to 25MB
                </p>
                <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                  <label className="inline-block px-4 py-2.5 text-xs font-bold uppercase tracking-wider rounded-xl bg-[#0B1528] text-white hover:bg-[#16243D] transition-colors cursor-pointer shadow-xs">
                    Browse Files
                    <input
                      type="file"
                      accept=".pdf,.docx,.png,.jpg,.jpeg"
                      onChange={handleFileInput}
                      className="hidden"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setIsUploadModalOpen(false);
                      setIsCameraScannerOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold uppercase tracking-wider rounded-xl bg-white hover:bg-slate-100 text-[#0B1528] border border-slate-200 transition-colors cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5 text-[#C84B31]" />
                    <span>Scan with Camera</span>
                  </button>
                </div>

                {isExtracting && (
                  <div className="mt-4 p-3 rounded-xl bg-white border border-slate-200 text-slate-800 text-xs flex items-center justify-center gap-2">
                    <span className="w-3.5 h-3.5 border-2 border-[#0B1528] border-t-transparent rounded-full animate-spin"></span>
                    <span>
                      Extracting renewal clauses, counterparty, and financial terms...
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* OCR Confirmation Screen (Never overwrite without user confirmation) */}
            {extractedData && (
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
                  <div className="flex items-center gap-2 text-emerald-900 font-bold text-xs">
                    <FileCheck className="w-4 h-4 text-emerald-600" />
                    <span>OCR Extraction Preview (Please Confirm Before Saving)</span>
                  </div>
                  <p className="text-[11px] text-emerald-800 mt-1">
                    The engine extracted the following attributes from{' '}
                    <strong className="text-emerald-950">{uploadedFileTemp?.name}</strong>. Verify
                    accuracy before committing to the database.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                    <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">
                      Contract Name
                    </span>
                    <input
                      type="text"
                      value={extractedData.contractName}
                      onChange={(e) =>
                        setExtractedData({ ...extractedData, contractName: e.target.value })
                      }
                      className="w-full mt-1 font-semibold text-slate-900 bg-transparent border-b border-slate-300 focus:border-[#0B1528] focus:outline-none pb-0.5"
                    />
                  </div>

                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                    <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">
                      Counterparty
                    </span>
                    <input
                      type="text"
                      value={extractedData.vendorName}
                      onChange={(e) =>
                        setExtractedData({ ...extractedData, vendorName: e.target.value })
                      }
                      className="w-full mt-1 font-semibold text-slate-900 bg-transparent border-b border-slate-300 focus:border-[#0B1528] focus:outline-none pb-0.5"
                    />
                  </div>

                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                    <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">
                      Renewal Date
                    </span>
                    <input
                      type="date"
                      value={extractedData.renewalDate}
                      onChange={(e) =>
                        setExtractedData({ ...extractedData, renewalDate: e.target.value })
                      }
                      className="w-full mt-1 font-semibold text-slate-900 bg-transparent border-b border-slate-300 focus:border-[#0B1528] focus:outline-none pb-0.5"
                    />
                  </div>

                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                    <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">
                      Notice Period
                    </span>
                    <input
                      type="number"
                      value={extractedData.noticePeriod}
                      onChange={(e) =>
                        setExtractedData({
                          ...extractedData,
                          noticePeriod: parseInt(e.target.value) || 0,
                        })
                      }
                      className="w-full mt-1 font-semibold text-slate-900 bg-transparent border-b border-slate-300 focus:border-[#0B1528] focus:outline-none pb-0.5 tabular-nums"
                    />
                  </div>

                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                    <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">
                      Contract Value
                    </span>
                    <input
                      type="number"
                      value={extractedData.contractValue}
                      onChange={(e) =>
                        setExtractedData({
                          ...extractedData,
                          contractValue: parseFloat(e.target.value) || 0,
                        })
                      }
                      className="w-full mt-1 font-semibold text-slate-900 bg-transparent border-b border-slate-300 focus:border-[#0B1528] focus:outline-none pb-0.5 tabular-nums"
                    />
                  </div>

                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                    <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">
                      Payment Terms
                    </span>
                    <input
                      type="text"
                      value={extractedData.paymentTerms}
                      onChange={(e) =>
                        setExtractedData({ ...extractedData, paymentTerms: e.target.value })
                      }
                      className="w-full mt-1 font-semibold text-slate-900 bg-transparent border-b border-slate-300 focus:border-[#0B1528] focus:outline-none pb-0.5"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2.5 pt-4 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => setExtractedData(null)}
                    className="px-3.5 py-2 text-xs font-semibold text-slate-500 hover:text-slate-900 cursor-pointer"
                  >
                    Re-upload
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmOcrSave}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 text-xs font-bold uppercase tracking-wider rounded-xl shadow-2xs cursor-pointer"
                  >
                    Archive Only
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const dataToLink = { ...extractedData };
                      handleConfirmOcrSave();
                      if (onLinkExtractedToContract) {
                        onLinkExtractedToContract({
                          name: dataToLink.contractName,
                          companyName: dataToLink.vendorName,
                          endDate: dataToLink.expiryDate || dataToLink.endDate,
                          expiryDate: dataToLink.expiryDate || dataToLink.endDate,
                          renewalDate: dataToLink.renewalDate || dataToLink.endDate,
                          renewalTerms: dataToLink.renewalTerms,
                          startDate: dataToLink.startDate,
                          noticePeriodDays: dataToLink.noticePeriod,
                          contractValue: dataToLink.contractValue,
                          currency: dataToLink.currency,
                          autoRenewal: dataToLink.autoRenewal ?? true,
                        });
                      }
                    }}
                    className="px-4 py-2 bg-[#C84B31] hover:bg-[#b03e26] text-white text-xs font-bold uppercase tracking-wider rounded-xl shadow-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-white" />
                    <span>Auto-Fill Contract Form</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Camera Physical Contract Scanner Modal */}
      <CameraContractScannerModal
        isOpen={isCameraScannerOpen}
        onClose={() => setIsCameraScannerOpen(false)}
        onDocumentScannedAndAttached={(scannedDoc, extractedTerms) => {
          onUploadDocument(scannedDoc);
          if (onLinkExtractedToContract) {
            onLinkExtractedToContract({
              ...extractedTerms,
              attachedDocumentId: scannedDoc.id,
              attachedDocumentName: scannedDoc.fileName,
            });
          }
        }}
      />
    </div>
  );
};
