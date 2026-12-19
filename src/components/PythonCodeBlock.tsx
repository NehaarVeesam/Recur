import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { CodeIcon, CopyIcon, Maximize2Icon, Wand2Icon } from 'lucide-react';
import Editor from '@monaco-editor/react';
import toast from 'react-hot-toast';
import { useIsMobile } from '../hooks/useIsMobile';
import { cn } from '../utils/cn';
import { CODE_LANGUAGE, PYTHON_EDITOR_OPTIONS } from '../utils/codeEditor';

interface PythonCodeBlockProps {
  label: string;
  value: string;
  onChange?: (value: string) => void;
  onFormat: () => void;
  formatting: boolean;
  formatDisabled: boolean;
  compact?: boolean;
}

export const PythonCodeBlock: React.FC<PythonCodeBlockProps> = ({
  label, value, onChange, onFormat, formatting, formatDisabled, compact,
}) => {
  const isMobile = useIsMobile();
  const [fullscreen, setFullscreen] = useState(false);
  const [copied, setCopied] = useState(false);
  const editing = Boolean(onChange);
  const editorLabel = 'Python code: ' + label;

  useEffect(() => {
    if (!copied) return;
    const timeout = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timeout);
  }, [copied]);

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
    } catch {
      toast.error('Could not copy code');
    }
  };

  const block = (
    <div className={cn(
      'bg-[#010101] border border-white/5 rounded-xl overflow-hidden flex flex-col',
      fullscreen
        ? 'fixed z-50 shadow-2xl inset-2 sm:inset-4 safe-area-x safe-area-top safe-area-bottom'
        : compact ? 'h-72' : 'h-[min(60dvh,600px)] min-h-[280px]'
    )}>
      <div className="flex items-center justify-between gap-2 px-3 sm:px-4 py-3 border-b border-white/5 bg-white/5">
        <div className="flex items-center gap-2 text-slate-400 min-w-0">
          <CodeIcon className="w-4 h-4 shrink-0" />
          <span className="text-xs sm:text-sm font-mono truncate">Python · {label}{editing ? ' (editing)' : ''}</span>
        </div>
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={onFormat}
            disabled={formatDisabled || !value.trim()}
            className="flex items-center gap-1.5 px-3 py-2 sm:px-2 sm:py-1.5 min-h-11 sm:min-h-0 text-xs text-slate-400 hover:text-white bg-white/5 hover:bg-white/10 rounded disabled:opacity-40 disabled:cursor-not-allowed"
            title="Format with Black"
          >
            <Wand2Icon className="w-3.5 h-3.5" />
            {formatting ? 'Formatting…' : 'Format'}
          </button>
          {!editing && (
            <>
              <button type="button" onClick={copyCode} className="p-1.5 text-slate-500 hover:text-white bg-white/5 hover:bg-white/10 rounded" title="Copy Code" aria-label="Copy code">
                {copied ? <span className="text-xs text-indigo-400 px-1">Copied!</span> : <CopyIcon className="w-4 h-4" />}
              </button>
              <button type="button" onClick={() => setFullscreen(!fullscreen)} className="p-1.5 text-slate-500 hover:text-white bg-white/5 hover:bg-white/10 rounded" title="Toggle Fullscreen" aria-label={fullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}>
                <Maximize2Icon className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      </div>
      <div className="flex-1 relative min-h-0">
        {isMobile && onChange ? (
          <textarea
            aria-label={editorLabel}
            className="w-full h-full bg-[#010101] text-slate-300 font-mono text-base leading-relaxed p-4 focus:outline-none resize-none [tab-size:4]"
            value={value}
            onChange={event => onChange(event.target.value)}
            placeholder={'def solve():\n    pass'}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
          />
        ) : (
          <Editor
            height="100%"
            language={CODE_LANGUAGE}
            theme="vs-dark"
            value={value}
            onChange={onChange ? nextValue => onChange(nextValue ?? '') : undefined}
            options={{ ...PYTHON_EDITOR_OPTIONS, ariaLabel: editorLabel, readOnly: !editing }}
          />
        )}
      </div>
    </div>
  );

  return fullscreen ? createPortal(
    <>
      <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-40" onClick={() => setFullscreen(false)} />
      {block}
    </>,
    document.body
  ) : block;
};
