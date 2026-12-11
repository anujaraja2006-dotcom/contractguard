import React, { useRef, useState, useEffect } from 'react';
import {
  Paperclip,
  Image as ImageIcon,
  Mic,
  Square,
  ArrowUp,
  Globe,
  X,
  FileText,
  FileSpreadsheet,
  AlertCircle,
  Loader2,
  CheckCircle2,
} from 'lucide-react';
import {
  ASK_AI_LANGUAGES,
  PendingUploadItem,
  formatFileSize,
} from './types';

interface ChatComposerProps {
  value: string;
  onChange: (val: string) => void;
  onSend: () => void;
  onStopGenerating: () => void;
  isStreaming: boolean;
  disabled?: boolean;
  language: string;
  onLanguageChange: (langId: string) => void;
  pendingUploads: PendingUploadItem[];
  onFilesSelected: (files: FileList | File[]) => void;
  onRemovePendingUpload: (tempId: string) => void;
  onTranscribeAudioFallback: (audioBlob: Blob, mimeType: string) => Promise<string>;
  darkMode: boolean;
}

export const ChatComposer: React.FC<ChatComposerProps> = ({
  value,
  onChange,
  onSend,
  onStopGenerating,
  isStreaming,
  disabled = false,
  language,
  onLanguageChange,
  pendingUploads,
  onFilesSelected,
  onRemovePendingUpload,
  onTranscribeAudioFallback,
  darkMode,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  // Voice input states
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [voiceMode, setVoiceMode] = useState<'browser' | 'server' | null>(null);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [interimTranscript, setInterimTranscript] = useState('');

  const recognitionRef = useRef<any>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const baseTextBeforeVoiceRef = useRef<string>('');
  const latestValueRef = useRef<string>(value);
  latestValueRef.current = value;

  const selectedLangObj =
    ASK_AI_LANGUAGES.find((l) => l.id === language) || ASK_AI_LANGUAGES[0];

  // Auto-expand textarea height
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    const nextHeight = Math.min(Math.max(el.scrollHeight, 44), 180);
    el.style.height = `${nextHeight}px`;
  }, [value]);

  // Recording duration timer
  useEffect(() => {
    if (!isRecording) {
      setRecordingSeconds(0);
      return;
    }
    const interval = setInterval(() => {
      setRecordingSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [isRecording]);

  // Clean up audio streams on unmount
  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop?.();
      } catch {
        // ignore
      }
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const stopVoiceInput = () => {
    if (voiceMode === 'browser' && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
    }
    if (voiceMode === 'server' && mediaRecorderRef.current) {
      try {
        if (mediaRecorderRef.current.state !== 'inactive') {
          mediaRecorderRef.current.stop();
        }
      } catch {
        // ignore
      }
    }
    setIsRecording(false);
    setInterimTranscript('');
  };

  const startServerAudioFallback = async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setVoiceError(
        'Voice input is not supported in this browser. Please type your message instead.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      const preferredMime = MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : MediaRecorder.isTypeSupported('audio/mp4')
        ? 'audio/mp4'
        : '';

      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);

      audioChunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        mediaStreamRef.current = null;

        const mime = recorder.mimeType || preferredMime || 'audio/webm';
        const blob = new Blob(audioChunksRef.current, { type: mime });
        if (blob.size < 250) return;

        setIsTranscribing(true);
        setVoiceError(null);
        try {
          const text = await onTranscribeAudioFallback(blob, mime);
          if (text) {
            const prefix = latestValueRef.current.trim();
            onChange(prefix ? `${prefix} ${text}` : text);
            textareaRef.current?.focus();
          } else {
            setVoiceError('No speech was detected. Please try speaking clearly.');
          }
        } catch (err: any) {
          setVoiceError(err?.message || 'Could not transcribe voice recording.');
        } finally {
          setIsTranscribing(false);
        }
      };

      mediaRecorderRef.current = recorder;
      setVoiceMode('server');
      setVoiceError(null);
      setIsRecording(true);
      recorder.start();
    } catch (err: any) {
      if (err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError') {
        setVoiceError(
          'Microphone permission was denied. Please allow microphone access in your browser settings.'
        );
      } else {
        setVoiceError(err?.message || 'Unable to access microphone.');
      }
      setIsRecording(false);
    }
  };

  const handleToggleVoice = async () => {
    setVoiceError(null);

    if (isRecording) {
      stopVoiceInput();
      return;
    }

    const SpeechRecognitionCtor =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (SpeechRecognitionCtor) {
      try {
        const recognition = new SpeechRecognitionCtor();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = selectedLangObj.speechCode || 'en-US';

        baseTextBeforeVoiceRef.current = latestValueRef.current.trim();
        let finalizedSessionText = '';

        recognition.onstart = () => {
          setVoiceMode('browser');
          setIsRecording(true);
          setVoiceError(null);
        };

        recognition.onresult = (event: any) => {
          let interim = '';
          for (let i = event.resultIndex; i < event.results.length; i++) {
            const transcript = event.results[i][0]?.transcript || '';
            if (event.results[i].isFinal) {
              finalizedSessionText += (finalizedSessionText ? ' ' : '') + transcript.trim();
            } else {
              interim += transcript;
            }
          }
          setInterimTranscript(interim);
          const combined = [baseTextBeforeVoiceRef.current, finalizedSessionText, interim.trim()]
            .filter(Boolean)
            .join(' ');
          onChange(combined);
        };

        recognition.onerror = (event: any) => {
          const code = event?.error;
          if (code === 'not-allowed' || code === 'service-not-allowed') {
            setVoiceError(
              'Microphone permission was denied. Please enable microphone access to use voice input.'
            );
          } else if (code === 'no-speech') {
            setVoiceError('No speech detected. Try speaking closer to the microphone.');
          } else if (code === 'audio-capture') {
            setVoiceError('No microphone detected on this device.');
          } else if (code !== 'aborted') {
            // Fall back to MediaRecorder + Gemini transcription
            setIsRecording(false);
            setInterimTranscript('');
            startServerAudioFallback();
            return;
          }
          setIsRecording(false);
          setInterimTranscript('');
        };

        recognition.onend = () => {
          setIsRecording(false);
          setInterimTranscript('');
          textareaRef.current?.focus();
        };

        recognitionRef.current = recognition;
        recognition.start();
        return;
      } catch {
        // Fallback to MediaRecorder + server transcription
      }
    }

    await startServerAudioFallback();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (canSend) onSend();
    }
  };

  const hasUploadingFiles = pendingUploads.some((u) => u.status === 'uploading');
  const readyUploadsCount = pendingUploads.filter((u) => u.status === 'ready').length;
  const canSend =
    !disabled &&
    !isStreaming &&
    !hasUploadingFiles &&
    !isTranscribing &&
    (value.trim().length > 0 || readyUploadsCount > 0);

  const formatTimer = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <div
      className={`shrink-0 border-t px-3 sm:px-6 py-3 transition-colors ${
        darkMode
          ? 'bg-[#0B0F1A] border-slate-800/90'
          : 'bg-white border-slate-200/90'
      }`}
    >
      {/* Hidden file inputs */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept=".pdf,.doc,.docx,.txt,.csv,.xls,.xlsx,.jpg,.jpeg,.png"
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            onFilesSelected(e.target.files);
          }
          e.target.value = '';
        }}
      />
      <input
        ref={imageInputRef}
        type="file"
        multiple
        accept=".jpg,.jpeg,.png,image/jpeg,image/png"
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            onFilesSelected(e.target.files);
          }
          e.target.value = '';
        }}
      />

      <div className="max-w-3xl mx-auto space-y-2">
        {/* Recording / Transcribing Status Bar */}
        {(isRecording || isTranscribing) && (
          <div
            className={`flex items-center justify-between gap-3 px-3.5 py-2 rounded-xl border text-xs ${
              darkMode
                ? 'bg-rose-950/35 border-rose-800/60 text-rose-200'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              {isTranscribing ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
              ) : (
                <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse shrink-0" />
              )}
              <span className="font-medium truncate">
                {isTranscribing
                  ? 'Transcribing speech...'
                  : `Listening (${selectedLangObj.label}) · ${formatTimer(recordingSeconds)}`}
              </span>
              {interimTranscript && (
                <span className="text-[11px] opacity-75 truncate italic">
                  {interimTranscript}
                </span>
              )}
            </div>
            {isRecording && (
              <button
                type="button"
                onClick={stopVoiceInput}
                className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-semibold cursor-pointer shrink-0"
              >
                Stop
              </button>
            )}
          </div>
        )}

        {/* Voice Permission / Error Message */}
        {voiceError && (
          <div
            className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs ${
              darkMode
                ? 'bg-amber-950/40 border-amber-800/60 text-amber-200'
                : 'bg-amber-50 border-amber-200 text-amber-900'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span className="truncate">{voiceError}</span>
            </div>
            <button
              type="button"
              onClick={() => setVoiceError(null)}
              className="p-0.5 opacity-70 hover:opacity-100 cursor-pointer"
              aria-label="Dismiss microphone notice"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Composer Box */}
        <div
          className={`rounded-2xl border transition-all shadow-xs ${
            darkMode
              ? 'bg-[#111827] border-slate-700/90 focus-within:border-slate-500'
              : 'bg-[#F8F9FB] border-slate-300/90 focus-within:bg-white focus-within:border-[#0B1528]/50 focus-within:shadow-sm'
          }`}
        >
          {/* Pending Attachments Preview Strip */}
          {pendingUploads.length > 0 && (
            <div
              className={`px-3 pt-3 pb-1 flex flex-wrap gap-2 border-b ${
                darkMode ? 'border-slate-800' : 'border-slate-200/80'
              }`}
            >
              {pendingUploads.map((item) => (
                <div
                  key={item.tempId}
                  className={`relative flex items-center gap-2.5 p-2 pr-7 rounded-xl border max-w-[230px] ${
                    item.status === 'error'
                      ? darkMode
                        ? 'bg-rose-950/40 border-rose-800 text-rose-200'
                        : 'bg-rose-50 border-rose-200 text-rose-800'
                      : darkMode
                      ? 'bg-slate-900 border-slate-700 text-slate-200'
                      : 'bg-white border-slate-200 text-slate-800'
                  }`}
                >
                  {item.isImage && item.previewDataUrl ? (
                    <img
                      src={item.previewDataUrl}
                      alt={item.fileName}
                      className="w-9 h-9 rounded-lg object-cover shrink-0 border border-slate-200/60"
                    />
                  ) : ['csv', 'xls', 'xlsx'].includes(item.fileExt.toLowerCase()) ? (
                    <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                      <FileSpreadsheet className="w-4.5 h-4.5" />
                    </div>
                  ) : (
                    <div className="w-9 h-9 rounded-lg bg-blue-50 text-[#0B1528] flex items-center justify-center shrink-0">
                      <FileText className="w-4.5 h-4.5" />
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-medium truncate" title={item.fileName}>
                      {item.fileName}
                    </div>
                    <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                      <span className="uppercase">{item.fileExt}</span>
                      <span>·</span>
                      <span>{formatFileSize(item.fileSize)}</span>
                      {item.status === 'ready' && (
                        <CheckCircle2 className="w-3 h-3 text-emerald-500 shrink-0" />
                      )}
                    </div>
                    {item.status === 'uploading' && (
                      <div className="mt-1 w-full h-1 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                        <div
                          className="h-full bg-[#0B1528] dark:bg-sky-400 transition-all duration-200"
                          style={{ width: `${Math.max(15, item.progress)}%` }}
                        />
                      </div>
                    )}
                    {item.status === 'error' && item.error && (
                      <div className="text-[10px] text-rose-500 truncate mt-0.5" title={item.error}>
                        {item.error}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onRemovePendingUpload(item.tempId)}
                    className={`absolute top-1.5 right-1.5 p-0.5 rounded-md cursor-pointer ${
                      darkMode
                        ? 'text-slate-400 hover:text-white hover:bg-slate-800'
                        : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
                    }`}
                    title="Remove attachment"
                    aria-label={`Remove ${item.fileName}`}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Auto-expanding Textarea */}
          <div className="px-3.5 pt-2.5 pb-1">
            <textarea
              ref={textareaRef}
              rows={1}
              dir={selectedLangObj.isRTL ? 'rtl' : 'auto'}
              value={value}
              onChange={(e) => onChange(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={disabled}
              placeholder="Ask anything about your contracts..."
              aria-label="Ask anything about your contracts"
              className={`w-full text-[14.5px] leading-relaxed bg-transparent resize-none focus:outline-none max-h-[180px] ${
                darkMode
                  ? 'text-slate-100 placeholder:text-slate-500'
                  : 'text-[#0B1528] placeholder:text-slate-400'
              }`}
            />
          </div>

          {/* Bottom Controls Row: Attach, Image, Mic, Language Selector, Send / Stop */}
          <div className="px-2.5 pb-2.5 pt-1 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1 flex-wrap">
              {/* Attach Document / File */}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={disabled || isStreaming}
                className={`p-2 rounded-xl transition-colors cursor-pointer disabled:opacity-40 ${
                  darkMode
                    ? 'text-slate-400 hover:text-white hover:bg-slate-800'
                    : 'text-slate-500 hover:text-[#0B1528] hover:bg-slate-200/70'
                }`}
                title="Attach files (PDF, DOC, DOCX, TXT, CSV, XLS, XLSX)"
                aria-label="Attach files"
              >
                <Paperclip className="w-4 h-4" />
              </button>

              {/* Upload Image */}
              <button
                type="button"
                onClick={() => imageInputRef.current?.click()}
                disabled={disabled || isStreaming}
                className={`p-2 rounded-xl transition-colors cursor-pointer disabled:opacity-40 ${
                  darkMode
                    ? 'text-slate-400 hover:text-white hover:bg-slate-800'
                    : 'text-slate-500 hover:text-[#0B1528] hover:bg-slate-200/70'
                }`}
                title="Upload contract images (JPG, JPEG, PNG)"
                aria-label="Upload image"
              >
                <ImageIcon className="w-4 h-4" />
              </button>

              {/* Voice Input Microphone */}
              <button
                type="button"
                onClick={handleToggleVoice}
                disabled={disabled || isStreaming || isTranscribing}
                className={`p-2 rounded-xl transition-colors cursor-pointer disabled:opacity-40 ${
                  isRecording
                    ? 'bg-rose-600 text-white hover:bg-rose-700'
                    : darkMode
                    ? 'text-slate-400 hover:text-white hover:bg-slate-800'
                    : 'text-slate-500 hover:text-[#0B1528] hover:bg-slate-200/70'
                }`}
                title={isRecording ? 'Stop voice input' : 'Speak using microphone'}
                aria-label={isRecording ? 'Stop recording' : 'Start voice input'}
              >
                {isTranscribing ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : isRecording ? (
                  <Square className="w-3.5 h-3.5 fill-current" />
                ) : (
                  <Mic className="w-4 h-4" />
                )}
              </button>

              {/* Language Selector */}
              <div
                className={`ml-1 inline-flex items-center gap-1.5 px-2 py-1 rounded-xl border text-xs ${
                  darkMode
                    ? 'bg-slate-900 border-slate-700 text-slate-300'
                    : 'bg-white border-slate-200 text-slate-700'
                }`}
              >
                <Globe className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <select
                  value={language}
                  onChange={(e) => onLanguageChange(e.target.value)}
                  aria-label="Select response language"
                  className={`bg-transparent text-xs font-medium focus:outline-none cursor-pointer pr-1 ${
                    darkMode ? 'text-slate-200' : 'text-slate-700'
                  }`}
                >
                  {ASK_AI_LANGUAGES.map((lang) => (
                    <option
                      key={lang.id}
                      value={lang.id}
                      className={darkMode ? 'bg-slate-900 text-slate-100' : 'bg-white text-slate-900'}
                    >
                      {lang.id === 'Auto'
                        ? 'Auto-Detect Language'
                        : `${lang.label} (${lang.nativeLabel})`}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Send or Stop Generating Button */}
            {isStreaming ? (
              <button
                type="button"
                onClick={onStopGenerating}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#0B1528] hover:bg-[#162642] text-white text-xs font-semibold transition-colors cursor-pointer"
                title="Stop generating response"
                aria-label="Stop generating response"
              >
                <Square className="w-3 h-3 fill-current" />
                <span>Stop</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onSend}
                disabled={!canSend}
                className={`p-2 rounded-xl transition-colors cursor-pointer disabled:cursor-not-allowed ${
                  canSend
                    ? 'bg-[#0B1528] hover:bg-[#162642] text-white shadow-2xs'
                    : darkMode
                    ? 'bg-slate-800 text-slate-600'
                    : 'bg-slate-200 text-slate-400'
                }`}
                title="Send message (Enter)"
                aria-label="Send message"
              >
                <ArrowUp className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Quiet Footer Hint */}
        <div
          className={`flex items-center justify-between px-1 text-[11px] ${
            darkMode ? 'text-slate-500' : 'text-slate-400'
          }`}
        >
          <span>
            Supports PDF, Word, Excel, CSV, TXT &amp; images · Consult a qualified legal professional for legal decisions
          </span>
          <span className="hidden sm:inline">Enter to send · Shift+Enter for new line</span>
        </div>
      </div>
    </div>
  );
};
