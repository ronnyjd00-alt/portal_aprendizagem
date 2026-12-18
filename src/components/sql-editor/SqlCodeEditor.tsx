import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { ContentLang } from '../../content/sql/w1/i18n';
import { getSchemaColumns } from '../../engine/sql';
import {
  applyAutoClose,
  applyEnterIndent,
  applySuggestion,
  applyTabIndent,
  findMatchingParen,
  getSuggestions,
  resolveTabAction,
  tokenizeSql,
  type SqlSuggestion,
} from './tokenizer';
import './sql-editor.css';

export interface SqlCodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  onRun: () => void;
  onVerify?: () => void;
}

function renderHighlighted(value: string, schema: Record<string, string[]>, matchPair: [number, number] | null): ReactNode[] {
  const tokens = tokenizeSql(value, schema);
  const nodes: ReactNode[] = [];
  const pairSet = matchPair ? new Set(matchPair) : null;

  tokens.forEach((tok, idx) => {
    if (pairSet && tok.value.length > 0 && tok.end - tok.start === 1 && pairSet.has(tok.start)) {
      nodes.push(
        <span key={idx} className={`tok-${tok.type} tok-paren-match`}>
          {tok.value}
        </span>,
      );
      return;
    }
    if (pairSet && (pairSet.has(tok.start) || pairSet.has(tok.end - 1)) && tok.value.length > 1) {
      const chars = Array.from(tok.value).map((ch, off) =>
        pairSet.has(tok.start + off) ? (
          <span key={off} className="tok-paren-match">
            {ch}
          </span>
        ) : (
          ch
        ),
      );
      nodes.push(
        <span key={idx} className={`tok-${tok.type}`}>
          {chars}
        </span>,
      );
      return;
    }
    if (tok.type === 'whitespace') {
      nodes.push(tok.value);
    } else {
      nodes.push(
        <span key={idx} className={`tok-${tok.type}`}>
          {tok.value}
        </span>,
      );
    }
  });

  if (value.endsWith('\n') || value.length === 0) {
    nodes.push('\u200b');
  }
  return nodes;
}

/** Editor de SQL com realce de sintaxe, autocompletar por contexto, Tab acessível e atalhos. */
export function SqlCodeEditor({ value, onChange, onRun, onVerify }: SqlCodeEditorProps) {
  const { t, i18n } = useTranslation('editor');
  const lang = ((i18n.language?.slice(0, 2) ?? 'pt') === 'en'
    ? 'en'
    : (i18n.language?.slice(0, 2) ?? 'pt') === 'es'
      ? 'es'
      : 'pt') as ContentLang;

  const schema = useMemo(() => getSchemaColumns(lang), [lang]);
  const taRef = useRef<HTMLTextAreaElement>(null);
  const preRef = useRef<HTMLPreElement>(null);
  const srId = useId();
  const listId = useId();

  const [cursor, setCursor] = useState(value.length);
  const [focused, setFocused] = useState(false);
  const [dismissedAt, setDismissedAt] = useState<number | null>(null);
  const [escArmed, setEscArmed] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);

  const suggestions = useMemo(() => getSuggestions(value, cursor, schema), [value, cursor, schema]);
  const showPopup = focused && suggestions.items.length > 0 && dismissedAt !== cursor;
  const matchPair = useMemo(() => (focused ? findMatchingParen(value, cursor) : null), [value, cursor, focused]);

  useEffect(() => {
    setActiveIdx(0);
  }, [suggestions.prefix, suggestions.items.length]);

  const setCaret = (pos: number, selEnd = pos) => {
    requestAnimationFrame(() => {
      const ta = taRef.current;
      if (!ta) return;
      ta.focus();
      ta.setSelectionRange(pos, selEnd);
      setCursor(pos);
    });
  };

  const acceptSuggestion = (item: SqlSuggestion) => {
    const res = applySuggestion(value, suggestions.replaceStart, cursor, item.label);
    onChange(res.value);
    setDismissedAt(res.cursor);
    setEscArmed(false);
    setCaret(res.cursor);
  };

  const syncScroll = () => {
    if (taRef.current && preRef.current) {
      preRef.current.scrollTop = taRef.current.scrollTop;
      preRef.current.scrollLeft = taRef.current.scrollLeft;
    }
  };

  return (
    <div className="sql-ed-wrap">
      <p id={srId} className="sr-only">
        {t('srInstructions')}
      </p>

      <div className="sql-ed-stage">
        <div className={`sql-ed-surface ${escArmed ? 'escaped' : ''}`}>
        <pre ref={preRef} className="sql-ed-highlight" aria-hidden="true">
          {renderHighlighted(value, schema, matchPair)}
        </pre>

        <textarea
          ref={taRef}
          className="sql-ed-textarea"
          value={value}
          rows={4}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          autoComplete="off"
          aria-label={t('ariaLabel')}
          aria-describedby={srId}
          aria-autocomplete="list"
          aria-controls={showPopup ? listId : undefined}
          placeholder={t('placeholder')}
          onFocus={() => {
            setFocused(true);
            setEscArmed(false);
            setCursor(taRef.current?.selectionStart ?? value.length);
          }}
          onBlur={() => {
            window.setTimeout(() => {
              setFocused(false);
              setEscArmed(false);
            }, 120);
          }}
          onScroll={syncScroll}
          onClick={() => setCursor(taRef.current?.selectionStart ?? 0)}
          onKeyUp={() => setCursor(taRef.current?.selectionStart ?? 0)}
          onChange={(e) => {
            const nextVal = e.target.value;
            const nextPos = e.target.selectionStart ?? nextVal.length;
            setDismissedAt(null);
            setEscArmed(false);
            setCursor(nextPos);
            onChange(nextVal);
          }}
          onKeyDown={(e) => {
            const el = e.currentTarget;
            const start = el.selectionStart ?? 0;
            const end = el.selectionEnd ?? start;

            if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && e.shiftKey) {
              e.preventDefault();
              (onVerify ?? onRun)();
              return;
            }
            if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
              e.preventDefault();
              onRun();
              return;
            }

            if (e.key === 'Escape') {
              e.preventDefault();
              setDismissedAt(cursor);
              setEscArmed(true);
              return;
            }

            if (e.key === 'Tab') {
              const action = resolveTabAction({ showPopup, escArmed });
              if (action === 'release-focus') {
                setEscArmed(false);
                return; // Deixa o foco do teclado sair naturalmente do editor
              }
              if (action === 'accept-suggestion') {
                e.preventDefault();
                acceptSuggestion(suggestions.items[activeIdx] ?? suggestions.items[0]);
                return;
              }
              e.preventDefault();
              const res = applyTabIndent(value, start, end, e.shiftKey);
              onChange(res.value);
              setCaret(res.start, res.end);
              return;
            }

            if (showPopup) {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActiveIdx((i) => (i + 1) % suggestions.items.length);
                return;
              }
              if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveIdx((i) => (i - 1 + suggestions.items.length) % suggestions.items.length);
                return;
              }
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                acceptSuggestion(suggestions.items[activeIdx] ?? suggestions.items[0]);
                return;
              }
            }

            setEscArmed(false);

            if ((e.key === '(' || e.key === "'") && !e.ctrlKey && !e.metaKey && !e.altKey) {
              e.preventDefault();
              const res = applyAutoClose(value, start, end, e.key);
              onChange(res.value);
              setCaret(res.cursor, res.selectionEnd ?? res.cursor);
              return;
            }

            if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey) {
              e.preventDefault();
              const res = applyEnterIndent(value, start, end);
              onChange(res.value);
              setCaret(res.cursor);
            }
          }}
        />
        </div>

        {showPopup && (
          <ul id={listId} className="sql-ed-popup" role="listbox" aria-label={t('suggestionsLabel')}>
            {suggestions.items.map((item, idx) => (
              <li key={`${item.kind}-${item.label}`} role="option" aria-selected={idx === activeIdx}>
                <button
                  type="button"
                  className={`sql-ed-option ${idx === activeIdx ? 'active' : ''}`}
                  onMouseDown={(ev) => {
                    ev.preventDefault();
                    acceptSuggestion(item);
                  }}
                >
                  <span className={`tok-${item.kind}`}>{item.label}</span>
                  <span className="sql-ed-kind">
                    {t(`kind.${item.kind}`)}
                    {item.detail ? ` · ${item.detail}` : ''}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {showPopup && (
        <div className="sql-ed-mobile-bar" role="region" aria-label={t('suggestionsLabel')}>
          {suggestions.items.map((item) => (
            <button
              key={`mob-${item.kind}-${item.label}`}
              type="button"
              className="sql-ed-mobile-chip"
              onMouseDown={(ev) => {
                ev.preventDefault();
                acceptSuggestion(item);
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}

      <div className="sql-ed-hints">
        <span>{t('hintTab')}</span>
        <span>·</span>
        <span>{t('hintRun')}</span>
        {onVerify && (
          <>
            <span>·</span>
            <span>{t('hintVerify')}</span>
          </>
        )}
        <span>·</span>
        <span>{t('hintEscape')}</span>
      </div>
    </div>
  );
}
