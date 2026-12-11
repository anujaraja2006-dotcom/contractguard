import React, { useState, useMemo } from 'react';
import {
  Plus,
  Search,
  MessageSquare,
  Pencil,
  Trash2,
  Check,
  X,
  PanelLeftClose,
  Sun,
  Moon,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react';
import { AskAiConversation } from './types';

interface ChatSidebarProps {
  conversations: AskAiConversation[];
  activeConversationId: string | null;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSelectConversation: (id: string) => void;
  onNewChat: () => void;
  onRenameConversation: (id: string, newTitle: string) => Promise<void>;
  onDeleteConversation: (id: string) => Promise<void>;
  onClearAllHistory: () => Promise<void>;
  isOpen: boolean;
  onCloseMobile: () => void;
  onCollapseDesktop: () => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  isLoadingList?: boolean;
}

interface DateGroup {
  label: string;
  items: AskAiConversation[];
}

function groupConversationsByDate(conversations: AskAiConversation[]): DateGroup[] {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const msDay = 1000 * 60 * 60 * 24;

  const today: AskAiConversation[] = [];
  const yesterday: AskAiConversation[] = [];
  const prev7Days: AskAiConversation[] = [];
  const prev30Days: AskAiConversation[] = [];
  const older: AskAiConversation[] = [];

  for (const conv of conversations) {
    const t = new Date(conv.updatedAt || conv.createdAt).getTime();
    if (Number.isNaN(t)) {
      older.push(conv);
      continue;
    }
    const diffDays = Math.floor((startOfToday - t) / msDay);
    if (t >= startOfToday) {
      today.push(conv);
    } else if (diffDays < 1) {
      yesterday.push(conv);
    } else if (diffDays < 7) {
      prev7Days.push(conv);
    } else if (diffDays < 30) {
      prev30Days.push(conv);
    } else {
      older.push(conv);
    }
  }

  const groups: DateGroup[] = [];
  if (today.length) groups.push({ label: 'Today', items: today });
  if (yesterday.length) groups.push({ label: 'Yesterday', items: yesterday });
  if (prev7Days.length) groups.push({ label: 'Previous 7 Days', items: prev7Days });
  if (prev30Days.length) groups.push({ label: 'Previous 30 Days', items: prev30Days });
  if (older.length) groups.push({ label: 'Older', items: older });
  return groups;
}

export const ChatSidebar: React.FC<ChatSidebarProps> = ({
  conversations,
  activeConversationId,
  searchQuery,
  onSearchChange,
  onSelectConversation,
  onNewChat,
  onRenameConversation,
  onDeleteConversation,
  onClearAllHistory,
  isOpen,
  onCloseMobile,
  onCollapseDesktop,
  darkMode,
  onToggleDarkMode,
  isLoadingList = false,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [isClearing, setIsClearing] = useState(false);

  const grouped = useMemo(
    () => groupConversationsByDate(conversations),
    [conversations]
  );

  const startEditing = (conv: AskAiConversation, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(conv.id);
    setEditValue(conv.title);
  };

  const commitRename = async (id: string) => {
    const trimmed = editValue.trim();
    setEditingId(null);
    if (trimmed) {
      await onRenameConversation(id, trimmed);
    }
  };

  const handleConfirmClearAll = async () => {
    setIsClearing(true);
    try {
      await onClearAllHistory();
      setConfirmClearAll(false);
    } finally {
      setIsClearing(false);
    }
  };

  const sidebarContent = (
    <aside
      aria-label="Chat history sidebar"
      className={`h-full flex flex-col w-72 shrink-0 border-r select-none transition-colors ${
        darkMode
          ? 'bg-[#0D1321] border-slate-800 text-slate-200'
          : 'bg-[#F7F8FA] border-slate-200 text-slate-800'
      }`}
    >
      {/* Top Header & New Chat */}
      <div className="p-3.5 space-y-3 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-[#0B1528] text-white flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4 text-[#E8836B]" />
            </div>
            <span
              className={`font-semibold text-sm tracking-tight truncate ${
                darkMode ? 'text-white' : 'text-[#0B1528]'
              }`}
            >
              Contract Guard AI
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              onCollapseDesktop();
              onCloseMobile();
            }}
            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
              darkMode
                ? 'text-slate-400 hover:text-white hover:bg-slate-800'
                : 'text-slate-500 hover:text-[#0B1528] hover:bg-slate-200/70'
            }`}
            title="Collapse sidebar"
            aria-label="Collapse sidebar"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
        </div>

        {/* New Chat CTA */}
        <button
          type="button"
          onClick={() => {
            onNewChat();
            onCloseMobile();
          }}
          className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#0B1528] hover:bg-[#162642] text-white text-sm font-medium transition-colors cursor-pointer shadow-2xs"
        >
          <Plus className="w-4 h-4" />
          <span>New Chat</span>
        </button>

        {/* Search Conversations */}
        <div className="relative">
          <Search
            className={`w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 ${
              darkMode ? 'text-slate-500' : 'text-slate-400'
            }`}
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search conversations..."
            aria-label="Search conversations"
            className={`w-full pl-8.5 pr-7 py-2 text-xs rounded-xl border focus:outline-none focus:ring-2 transition-colors ${
              darkMode
                ? 'bg-slate-900 border-slate-800 text-slate-100 placeholder:text-slate-500 focus:ring-sky-500/30 focus:border-slate-700'
                : 'bg-white border-slate-200 text-slate-800 placeholder:text-slate-400 focus:ring-[#0B1528]/15 focus:border-slate-300'
            }`}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              aria-label="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Grouped Conversation List */}
      <div className="flex-1 overflow-y-auto px-2.5 pb-3 space-y-4">
        {isLoadingList ? (
          <div className="px-3 py-6 space-y-2.5">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className={`h-9 rounded-lg animate-pulse ${
                  darkMode ? 'bg-slate-800/70' : 'bg-slate-200/70'
                }`}
              />
            ))}
          </div>
        ) : grouped.length === 0 ? (
          <div className="px-3 py-10 text-center">
            <MessageSquare
              className={`w-6 h-6 mx-auto mb-2 ${
                darkMode ? 'text-slate-600' : 'text-slate-300'
              }`}
            />
            <p className={`text-xs font-medium ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
              {searchQuery ? 'No matching conversations' : 'No saved conversations yet'}
            </p>
            <p className={`text-[11px] mt-1 ${darkMode ? 'text-slate-500' : 'text-slate-400'}`}>
              {searchQuery
                ? 'Try a different keyword.'
                : 'Start a new chat to ask about contracts.'}
            </p>
          </div>
        ) : (
          grouped.map((group) => (
            <div key={group.label}>
              <div
                className={`px-2.5 pb-1.5 text-[11px] font-semibold tracking-wide ${
                  darkMode ? 'text-slate-500' : 'text-slate-500'
                }`}
              >
                {group.label}
              </div>
              <div className="space-y-0.5">
                {group.items.map((conv) => {
                  const isActive = conv.id === activeConversationId;
                  const isEditing = editingId === conv.id;

                  return (
                    <div
                      key={conv.id}
                      onClick={() => {
                        if (!isEditing) {
                          onSelectConversation(conv.id);
                          onCloseMobile();
                        }
                      }}
                      className={`group flex items-center justify-between gap-1.5 px-2.5 py-2 rounded-xl text-[13px] transition-colors cursor-pointer ${
                        isActive
                          ? darkMode
                            ? 'bg-[#17233B] text-white font-medium'
                            : 'bg-white text-[#0B1528] font-medium shadow-2xs border border-slate-200/90'
                          : darkMode
                          ? 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                          : 'text-slate-700 hover:bg-slate-200/60 hover:text-[#0B1528]'
                      }`}
                    >
                      {isEditing ? (
                        <div
                          className="flex items-center gap-1 flex-1 min-w-0"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <input
                            type="text"
                            autoFocus
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') commitRename(conv.id);
                              if (e.key === 'Escape') setEditingId(null);
                            }}
                            className={`flex-1 min-w-0 px-2 py-1 text-xs rounded-lg border focus:outline-none ${
                              darkMode
                                ? 'bg-slate-900 border-slate-600 text-white'
                                : 'bg-white border-slate-300 text-slate-900'
                            }`}
                          />
                          <button
                            type="button"
                            onClick={() => commitRename(conv.id)}
                            className="p-1 text-emerald-600 hover:text-emerald-500 cursor-pointer"
                            title="Save title"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                            title="Cancel"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <>
                          <div className="flex items-center gap-2 min-w-0 flex-1">
                            <MessageSquare
                              className={`w-3.5 h-3.5 shrink-0 ${
                                isActive
                                  ? darkMode
                                    ? 'text-sky-400'
                                    : 'text-[#0B1528]'
                                  : darkMode
                                  ? 'text-slate-500'
                                  : 'text-slate-400'
                              }`}
                            />
                            <span className="truncate">{conv.title}</span>
                          </div>

                          <div
                            className={`flex items-center gap-0.5 shrink-0 ${
                              isActive
                                ? 'opacity-100'
                                : 'opacity-0 group-hover:opacity-100 focus-within:opacity-100'
                            } transition-opacity`}
                          >
                            <button
                              type="button"
                              onClick={(e) => startEditing(conv, e)}
                              className={`p-1 rounded-md transition-colors cursor-pointer ${
                                darkMode
                                  ? 'text-slate-400 hover:text-white hover:bg-slate-700'
                                  : 'text-slate-400 hover:text-[#0B1528] hover:bg-slate-200/80'
                              }`}
                              title="Rename conversation"
                              aria-label={`Rename ${conv.title}`}
                            >
                              <Pencil className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onDeleteConversation(conv.id);
                              }}
                              className={`p-1 rounded-md transition-colors cursor-pointer ${
                                darkMode
                                  ? 'text-slate-400 hover:text-rose-400 hover:bg-slate-700'
                                  : 'text-slate-400 hover:text-rose-600 hover:bg-rose-50'
                              }`}
                              title="Delete conversation"
                              aria-label={`Delete ${conv.title}`}
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Bottom Controls: Theme Toggle & Clear All History */}
      <div
        className={`p-3 border-t space-y-1.5 shrink-0 ${
          darkMode ? 'border-slate-800' : 'border-slate-200'
        }`}
      >
        <button
          type="button"
          onClick={onToggleDarkMode}
          className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
            darkMode
              ? 'text-slate-300 hover:bg-slate-800 hover:text-white'
              : 'text-slate-700 hover:bg-slate-200/70 hover:text-[#0B1528]'
          }`}
        >
          <span className="flex items-center gap-2">
            {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            <span>{darkMode ? 'Light Mode' : 'Dark Mode'}</span>
          </span>
        </button>

        {conversations.length > 0 && (
          <button
            type="button"
            onClick={() => setConfirmClearAll(true)}
            className={`w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
              darkMode
                ? 'text-rose-400 hover:bg-rose-950/40'
                : 'text-rose-600 hover:bg-rose-50'
            }`}
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear All History</span>
          </button>
        )}
      </div>

      {/* Confirmation Dialog for Clear All History */}
      {confirmClearAll && (
        <div
          className="fixed inset-0 z-[70] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setConfirmClearAll(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-sm rounded-2xl border p-5 shadow-2xl space-y-4 ${
              darkMode
                ? 'bg-[#111827] border-slate-700 text-slate-100'
                : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-semibold text-sm">Clear all chat history?</h3>
                <p
                  className={`text-xs mt-1 leading-relaxed ${
                    darkMode ? 'text-slate-400' : 'text-slate-600'
                  }`}
                >
                  This permanently deletes all {conversations.length} saved conversations and
                  uploaded chat attachments from your account. This cannot be undone.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={isClearing}
                onClick={() => setConfirmClearAll(false)}
                className={`px-3.5 py-2 rounded-xl text-xs font-medium border cursor-pointer ${
                  darkMode
                    ? 'border-slate-700 text-slate-300 hover:bg-slate-800'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isClearing}
                onClick={handleConfirmClearAll}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer disabled:opacity-50"
              >
                {isClearing ? 'Clearing...' : 'Delete All'}
              </button>
            </div>
          </div>
        </div>
      )}
    </aside>
  );

  return (
    <>
      {/* Desktop collapsible sidebar */}
      <div className={`hidden lg:block h-full ${isOpen ? 'w-72' : 'w-0 overflow-hidden'} transition-all duration-200`}>
        {isOpen && sidebarContent}
      </div>

      {/* Mobile / Tablet overlay drawer */}
      {isOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 flex bg-black/45 backdrop-blur-xs"
          onClick={onCloseMobile}
        >
          <div className="h-full" onClick={(e) => e.stopPropagation()}>
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
};
