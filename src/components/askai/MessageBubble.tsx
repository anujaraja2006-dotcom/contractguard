import React, { useState } from 'react';
import {
  Bot,
  User as UserIcon,
  Copy,
  Check,
  RotateCcw,
  Pencil,
  Trash2,
  FileText,
  FileSpreadsheet,
  Image as ImageIcon,
  ExternalLink,
  X,
} from 'lucide-react';
import { Contract } from '../../types';
import {
  AskAiMessage,
  formatFileSize,
  formatMessageTimestamp,
} from './types';
import { MarkdownRenderer } from './MarkdownRenderer';

interface MessageBubbleProps {
  message: AskAiMessage;
  contracts: Contract[];
  darkMode: boolean;
  isLastAssistant: boolean;
  isStreamingGlobal: boolean;
  userDisplayName: string;
  onSelectContract?: (contract: Contract) => void;
  onRegenerate: (assistantMessageId: string) => void;
  onEditAndResend: (userMessageId: string, newContent: string) => void;
  onDeleteMessage: (messageId: string) => void;
}

export const MessageBubble: React.FC<MessageBubbleProps> = ({
  message,
  contracts,
  darkMode,
  isLastAssistant,
  isStreamingGlobal,
  userDisplayName,
  onSelectContract,
  onRegenerate,
  onEditAndResend,
  onDeleteMessage,
}) => {
  const [copied, setCopied] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editDraft, setEditDraft] = useState(message.content);
  const [lightboxImage, setLightboxImage] = useState<{ src: string; name: string } | null>(null);

  const isUser = message.role === 'user';

  const handleCopy = () => {
    navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleSaveEdit = () => {
    const trimmed = editDraft.trim();
    if (!trimmed) return;
    setIsEditing(false);
    onEditAndResend(message.id, trimmed);
  };

  const citedContracts = (message.citedContractIds || [])
    .map((id) => contracts.find((c) => c.id === id))
    .filter((c): c is Contract => Boolean(c));

  const renderAttachmentIcon = (ext: string, isImage: boolean) => {
    if (isImage) return <ImageIcon className="w-4 h-4 shrink-0 text-sky-600" />;
    if (['csv', 'xls', 'xlsx'].includes(ext.toLowerCase())) {
      return <FileSpreadsheet className="w-4 h-4 shrink-0 text-emerald-600" />;
    }
    return <FileText className="w-4 h-4 shrink-0 text-[#1E3A8A]" />;
  };

  return (
    <div className="group py-4">
      <div className={`max-w-3xl mx-auto px-4 sm:px-6 flex gap-3.5 ${isUser ? 'justify-end' : 'justify-start'}`}>
        {/* Assistant Avatar */}
        {!isUser && (
          <div
            className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 border ${
              darkMode
                ? 'bg-[#13223D] border-slate-700 text-sky-300'
                : 'bg-[#0B1528] border-[#0B1528] text-white'
            }`}
          >
            <Bot className="w-4 h-4" />
          </div>
        )}

        {/* Message Column */}
        <div className={`min-w-0 ${isUser ? 'max-w-[85%] sm:max-w-[78%]' : 'flex-1'}`}>
          {/* Quiet Header Metadata */}
          <div
            className={`flex items-center gap-2 mb-1 text-[11px] ${
              isUser ? 'justify-end' : 'justify-start'
            } ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}
          >
            <span className={`font-medium ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>
              {isUser ? userDisplayName : 'Contract Guard AI'}
            </span>
            {message.createdAt && (
              <>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{formatMessageTimestamp(message.createdAt)}</span>
              </>
            )}
          </div>

          {/* Attached Files & Image Previews */}
          {message.attachments && message.attachments.length > 0 && (
            <div className={`mb-2 flex flex-wrap gap-2 ${isUser ? 'justify-end' : 'justify-start'}`}>
              {message.attachments.map((att) => (
                <div
                  key={att.id}
                  className={`rounded-xl border overflow-hidden ${
                    darkMode
                      ? 'bg-slate-900 border-slate-700 text-slate-200'
                      : 'bg-white border-slate-200 text-slate-800 shadow-2xs'
                  }`}
                >
                  {att.isImage && att.previewDataUrl ? (
                    <button
                      type="button"
                      onClick={() =>
                        setLightboxImage({ src: att.previewDataUrl!, name: att.fileName })
                      }
                      className="block text-left cursor-pointer group/img"
                      title={`Preview ${att.fileName}`}
                    >
                      <img
                        src={att.previewDataUrl}
                        alt={att.fileName}
                        className="w-40 h-28 object-cover group-hover/img:opacity-90 transition-opacity"
                      />
                      <div className="px-2.5 py-1.5 text-[11px] flex items-center justify-between gap-2 max-w-[160px]">
                        <span className="truncate font-medium">{att.fileName}</span>
                        <span className="text-[10px] text-slate-400 shrink-0">
                          {formatFileSize(att.fileSize)}
                        </span>
                      </div>
                    </button>
                  ) : (
                    <div className="px-3 py-2 flex items-center gap-2.5 max-w-[240px]">
                      {renderAttachmentIcon(att.fileExt, att.isImage)}
                      <div className="min-w-0">
                        <div className="text-xs font-medium truncate">{att.fileName}</div>
                        <div className="text-[10.5px] text-slate-400 uppercase">
                          {att.fileExt} · {formatFileSize(att.fileSize)}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Bubble Body */}
          {isEditing ? (
            <div
              className={`rounded-2xl border p-3 space-y-2.5 ${
                darkMode
                  ? 'bg-slate-900 border-slate-700'
                  : 'bg-white border-slate-300 shadow-xs'
              }`}
            >
              <textarea
                value={editDraft}
                onChange={(e) => setEditDraft(e.target.value)}
                rows={3}
                autoFocus
                className={`w-full text-sm resize-y bg-transparent focus:outline-none ${
                  darkMode ? 'text-slate-100' : 'text-slate-900'
                }`}
              />
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsEditing(false);
                    setEditDraft(message.content);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                    darkMode
                      ? 'text-slate-300 hover:bg-slate-800'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveEdit}
                  disabled={!editDraft.trim()}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[#0B1528] hover:bg-[#162642] text-white cursor-pointer disabled:opacity-50"
                >
                  Save &amp; Resend
                </button>
              </div>
            </div>
          ) : isUser ? (
            <div className="inline-block text-left px-4 py-3 rounded-2xl rounded-tr-sm bg-[#0B1528] text-white text-[14.5px] leading-relaxed whitespace-pre-wrap shadow-2xs">
              {message.content}
            </div>
          ) : (
            <div
              className={`rounded-2xl px-4 py-3.5 border ${
                message.isError
                  ? darkMode
                    ? 'bg-rose-950/40 border-rose-800/70 text-rose-200'
                    : 'bg-rose-50 border-rose-200 text-rose-900'
                  : darkMode
                  ? 'bg-[#111827] border-slate-800 text-slate-100'
                  : 'bg-[#F8F9FB] border-slate-200/80 text-slate-800'
              }`}
            >
              <MarkdownRenderer
                text={message.content}
                contracts={contracts}
                darkMode={darkMode}
                onSelectContract={onSelectContract}
              />
              {message.isStreaming && (
                <span className="inline-block w-2 h-4 ml-1 align-middle bg-[#0B1528] dark:bg-sky-400 animate-pulse rounded-xs" />
              )}

              {/* Referenced Contract Guard Records */}
              {!message.isStreaming && citedContracts.length > 0 && (
                <div
                  className={`mt-3 pt-2.5 border-t flex flex-wrap items-center gap-2 text-xs ${
                    darkMode ? 'border-slate-800' : 'border-slate-200/80'
                  }`}
                >
                  <span className={darkMode ? 'text-slate-400' : 'text-slate-500'}>
                    Referenced contracts:
                  </span>
                  {citedContracts.slice(0, 6).map((contract) => (
                    <button
                      key={contract.id}
                      type="button"
                      onClick={() => onSelectContract && onSelectContract(contract)}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg font-medium border transition-colors cursor-pointer ${
                        darkMode
                          ? 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-sky-300'
                          : 'bg-white hover:bg-slate-100 border-slate-200 text-[#0B1528]'
                      }`}
                    >
                      <FileText className="w-3 h-3" />
                      <span>{contract.contractNumber}</span>
                      <ExternalLink className="w-2.5 h-2.5 opacity-70" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Action Toolbar (Copy, Regenerate, Edit, Delete) */}
          {!message.isStreaming && !isEditing && (
            <div
              className={`mt-1.5 flex items-center gap-1 ${
                isUser ? 'justify-end' : 'justify-start'
              } opacity-80 sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100 transition-opacity`}
            >
              <button
                type="button"
                onClick={handleCopy}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] transition-colors cursor-pointer ${
                  darkMode
                    ? 'text-slate-400 hover:text-white hover:bg-slate-800'
                    : 'text-slate-500 hover:text-[#0B1528] hover:bg-slate-100'
                }`}
                title="Copy message"
              >
                {copied ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>

              {isUser && !isStreamingGlobal && (
                <button
                  type="button"
                  onClick={() => {
                    setEditDraft(message.content);
                    setIsEditing(true);
                  }}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] transition-colors cursor-pointer ${
                    darkMode
                      ? 'text-slate-400 hover:text-white hover:bg-slate-800'
                      : 'text-slate-500 hover:text-[#0B1528] hover:bg-slate-100'
                  }`}
                  title="Edit and resend"
                >
                  <Pencil className="w-3 h-3" />
                  <span>Edit</span>
                </button>
              )}

              {!isUser && isLastAssistant && !isStreamingGlobal && (
                <button
                  type="button"
                  onClick={() => onRegenerate(message.id)}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] transition-colors cursor-pointer ${
                    darkMode
                      ? 'text-slate-400 hover:text-white hover:bg-slate-800'
                      : 'text-slate-500 hover:text-[#0B1528] hover:bg-slate-100'
                  }`}
                  title="Regenerate response"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Regenerate</span>
                </button>
              )}

              {!isStreamingGlobal && !message.id.startsWith('temp-') && (
                <button
                  type="button"
                  onClick={() => onDeleteMessage(message.id)}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] transition-colors cursor-pointer ${
                    darkMode
                      ? 'text-slate-500 hover:text-rose-400 hover:bg-slate-800'
                      : 'text-slate-400 hover:text-rose-600 hover:bg-rose-50'
                  }`}
                  title="Delete message"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              )}
            </div>
          )}
        </div>

        {/* User Avatar */}
        {isUser && (
          <div
            className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
              darkMode
                ? 'bg-slate-800 text-slate-200 border border-slate-700'
                : 'bg-slate-200 text-[#0B1528]'
            }`}
          >
            <UserIcon className="w-4 h-4" />
          </div>
        )}
      </div>

      {/* Image Lightbox Modal */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-[80] bg-black/80 backdrop-blur-xs flex items-center justify-center p-6"
          onClick={() => setLightboxImage(null)}
        >
          <div
            className="relative max-w-4xl max-h-[85vh] flex flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxImage(null)}
              className="absolute -top-10 right-0 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              aria-label="Close image preview"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={lightboxImage.src}
              alt={lightboxImage.name}
              className="max-w-full max-h-[80vh] rounded-xl object-contain shadow-2xl"
            />
            <div className="mt-2 text-xs text-slate-300">{lightboxImage.name}</div>
          </div>
        </div>
      )}
    </div>
  );
};
