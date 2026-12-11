import React, { useState } from 'react';
import { Copy, Check, ExternalLink } from 'lucide-react';
import { Contract } from '../../types';

interface MarkdownRendererProps {
  text: string;
  contracts: Contract[];
  darkMode: boolean;
  onSelectContract?: (contract: Contract) => void;
}

function renderInlineNodes(
  text: string,
  contracts: Contract[],
  darkMode: boolean,
  onSelectContract?: (contract: Contract) => void
): React.ReactNode[] {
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
        <strong
          key={`b-${keyIdx++}`}
          className={darkMode ? 'font-semibold text-white' : 'font-semibold text-[#0B1528]'}
        >
          {renderInlineNodes(inner, contracts, darkMode, onSelectContract)}
        </strong>
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(
        <code
          key={`c-${keyIdx++}`}
          className={`px-1.5 py-0.5 rounded font-mono text-[12px] ${
            darkMode
              ? 'bg-slate-800 text-sky-300 border border-slate-700'
              : 'bg-slate-100 text-[#0B1528] border border-slate-200'
          }`}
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
            className={`inline-flex items-center gap-1 mx-0.5 px-1.5 py-0.5 rounded text-[11.5px] font-mono font-semibold transition-colors cursor-pointer align-baseline border ${
              darkMode
                ? 'bg-[#162C54] hover:bg-[#1E3A6E] text-sky-200 border-sky-700/60'
                : 'bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#0B1528] border-blue-200'
            }`}
            title={`Open ${matchedContract.name}`}
          >
            <span>{matchedContract.contractNumber}</span>
            <ExternalLink className="w-2.5 h-2.5" />
          </button>
        );
      } else {
        parts.push(
          <span
            key={`ref-${keyIdx++}`}
            className={`font-mono text-[12px] font-medium ${
              darkMode ? 'text-sky-300' : 'text-[#1E3A8A]'
            }`}
          >
            [{inner}]
          </span>
        );
      }
    } else if (token.startsWith('*') && token.endsWith('*')) {
      parts.push(
        <em key={`i-${keyIdx++}`} className={darkMode ? 'italic text-slate-300' : 'italic text-slate-700'}>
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

const CodeBlockView: React.FC<{ code: string; lang: string; darkMode: boolean }> = ({
  code,
  lang,
  darkMode,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      className={`my-3 rounded-xl overflow-hidden border ${
        darkMode ? 'border-slate-700 bg-[#0A0F1D]' : 'border-slate-200 bg-[#0B1528]'
      }`}
    >
      <div className="flex items-center justify-between px-3.5 py-2 border-b border-slate-800 text-[11px] text-slate-400">
        <span className="font-mono lowercase">{lang || 'text'}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 text-slate-300 hover:text-white transition-colors cursor-pointer"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copied ? 'Copied' : 'Copy code'}</span>
        </button>
      </div>
      <pre className="p-3.5 overflow-x-auto text-xs leading-relaxed font-mono text-slate-100">
        <code>{code}</code>
      </pre>
    </div>
  );
};

export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({
  text,
  contracts,
  darkMode,
  onSelectContract,
}) => {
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
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    // Fenced code block
    if (trimmed.startsWith('```')) {
      const lang = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      let j = i + 1;
      while (j < lines.length && !lines[j].trim().startsWith('```')) {
        codeLines.push(lines[j]);
        j++;
      }
      elements.push(
        <CodeBlockView
          key={`code-${i}`}
          code={codeLines.join('\n')}
          lang={lang}
          darkMode={darkMode}
        />
      );
      i = j;
      continue;
    }

    if (!trimmed) {
      elements.push(<div key={`sp-${i}`} className="h-1.5" />);
      continue;
    }

    // Markdown table
    if (trimmed.includes('|') && i + 1 < lines.length && isSeparatorRow(lines[i + 1])) {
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
          className={`my-3 overflow-x-auto rounded-xl border ${
            darkMode ? 'border-slate-700 bg-slate-900/70' : 'border-slate-200 bg-white'
          }`}
        >
          <table className="w-full text-left border-collapse text-xs tabular-nums">
            <thead>
              <tr
                className={
                  darkMode
                    ? 'bg-slate-800/90 border-b border-slate-700'
                    : 'bg-slate-50 border-b border-slate-200'
                }
              >
                {headers.map((header, hIdx) => (
                  <th
                    key={hIdx}
                    className={`px-3 py-2 font-semibold whitespace-nowrap ${
                      darkMode ? 'text-slate-100' : 'text-[#0B1528]'
                    }`}
                  >
                    {renderInlineNodes(header, contracts, darkMode, onSelectContract)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {bodyRows.map((row, rIdx) => (
                <tr
                  key={rIdx}
                  className={
                    darkMode
                      ? 'border-b border-slate-800 last:border-b-0 odd:bg-slate-900/40 even:bg-slate-900/80'
                      : 'border-b border-slate-100 last:border-b-0 odd:bg-white even:bg-slate-50/50'
                  }
                >
                  {headers.map((_, cIdx) => (
                    <td
                      key={cIdx}
                      className={`px-3 py-2 align-top ${
                        darkMode ? 'text-slate-300' : 'text-slate-700'
                      }`}
                    >
                      {renderInlineNodes(row[cIdx] || '', contracts, darkMode, onSelectContract)}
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
          className={`font-semibold text-[15px] pt-2.5 pb-0.5 tracking-tight ${
            darkMode ? 'text-white' : 'text-[#0B1528]'
          }`}
        >
          {renderInlineNodes(trimmed.replace(/^###\s+/, ''), contracts, darkMode, onSelectContract)}
        </h4>
      );
      continue;
    }

    if (trimmed.startsWith('## ') || trimmed.startsWith('# ')) {
      elements.push(
        <h3
          key={i}
          className={`font-bold text-base pt-3 pb-1 border-b ${
            darkMode
              ? 'text-white border-slate-800'
              : 'text-[#0B1528] border-slate-200'
          }`}
        >
          {renderInlineNodes(trimmed.replace(/^#+\s+/, ''), contracts, darkMode, onSelectContract)}
        </h3>
      );
      continue;
    }

    if (trimmed.startsWith('> ')) {
      elements.push(
        <div
          key={i}
          className={`my-2 px-3.5 py-2.5 rounded-xl border text-[13.5px] ${
            darkMode
              ? 'bg-slate-800/70 border-slate-700 text-slate-200'
              : 'bg-slate-50 border-slate-200 text-slate-700'
          }`}
        >
          {renderInlineNodes(trimmed.replace(/^>\s+/, ''), contracts, darkMode, onSelectContract)}
        </div>
      );
      continue;
    }

    const numberedMatch = /^(\d+)\.\s+(.*)$/.exec(trimmed);
    if (numberedMatch) {
      elements.push(
        <div key={i} className="flex items-start gap-2.5 pl-0.5">
          <span
            className={`font-semibold text-xs mt-1 shrink-0 min-w-[18px] tabular-nums ${
              darkMode ? 'text-sky-400' : 'text-[#0B1528]'
            }`}
          >
            {numberedMatch[1]}.
          </span>
          <span className="flex-1">
            {renderInlineNodes(numberedMatch[2], contracts, darkMode, onSelectContract)}
          </span>
        </div>
      );
      continue;
    }

    if (trimmed.startsWith('- ') || trimmed.startsWith('* ') || trimmed.startsWith('• ')) {
      const content = trimmed.replace(/^([\-*•])\s+/, '');
      elements.push(
        <div key={i} className="flex items-start gap-2.5 pl-1">
          <span
            className={`w-1.5 h-1.5 rounded-full shrink-0 mt-2.5 ${
              darkMode ? 'bg-sky-400' : 'bg-[#0B1528]'
            }`}
          />
          <span className="flex-1">
            {renderInlineNodes(content, contracts, darkMode, onSelectContract)}
          </span>
        </div>
      );
      continue;
    }

    if (/^[-*_]{3,}$/.test(trimmed)) {
      elements.push(
        <hr
          key={i}
          className={darkMode ? 'border-slate-800 my-3' : 'border-slate-200 my-3'}
        />
      );
      continue;
    }

    elements.push(
      <p key={i} className={darkMode ? 'text-slate-200' : 'text-slate-800'}>
        {renderInlineNodes(trimmed, contracts, darkMode, onSelectContract)}
      </p>
    );
  }

  return (
    <div className="space-y-1.5 text-[14.5px] leading-[1.65] break-words">
      {elements}
    </div>
  );
};
