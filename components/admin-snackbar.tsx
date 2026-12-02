'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import './admin-snackbar.css';

type Kind = 'success' | 'error' | 'info';
type Notify = (kind: Kind, message: string) => void;
type Snack = { id: number; kind: Kind; message: string };
const SnackbarContext = createContext<Notify>(() => {});
export function useAdminSnackbar() { return useContext(SnackbarContext); }

// Retain existing inline feedback, but also announce every non-empty result.
// Never report success when clearing a message or while a request is pending.
export function useAdminFeedback(kind: Kind) {
  const [value, setValue] = useState('');
  const notify = useAdminSnackbar();
  const update = useCallback((message: string) => {
    setValue(message);
    if (message.trim()) notify(kind, message);
  }, [kind, notify]);
  return [value, update] as const;
}

const headings: Record<Kind, string> = { success: 'Thành công', error: 'Có lỗi xảy ra', info: 'Thông báo' };
export function AdminSnackbarProvider({ children }: { children: ReactNode }) {
  const [queue, setQueue] = useState<Snack[]>([]);
  const [paused, setPaused] = useState(false);
  const sequence = useRef(0);
  const notify = useCallback<Notify>((kind, message) => {
    const clean = message.trim();
    if (!clean) return;
    const item = { id: ++sequence.current, kind, message: clean };
    setQueue(old => {
      // Repeated failures from concurrent requests need only one announcement.
      if (kind === 'error' && old.some(x => x.kind === kind && x.message === clean)) return old;
      const pending = kind === 'info' ? old : old.filter(x => x.kind !== 'info');
      return pending.length >= 4 ? [pending[0], ...pending.slice(-2), item] : [...pending, item];
    });
  }, []);
  const active = queue[0];
  useEffect(() => { setPaused(false); }, [active?.id]);
  const dismiss = useCallback((id: number) => { setPaused(false); setQueue(old => old.filter(x => x.id !== id)); }, []);
  useEffect(() => {
    if (!active || paused) return;
    const timeout = window.setTimeout(() => dismiss(active.id), active.kind === 'error' ? 8500 : 4200);
    return () => window.clearTimeout(timeout);
  }, [active, paused, dismiss]);
  return <SnackbarContext.Provider value={notify}>
    {children}
    {active && typeof document !== 'undefined' && createPortal(
      <div className="fp-admin-snackbar-region">
        <div className="fp-admin-snackbar" data-kind={active.kind} key={active.id}
          onPointerEnter={e => { if (e.pointerType === 'mouse') setPaused(true); }}
          onPointerLeave={() => setPaused(false)}
          onFocusCapture={() => setPaused(true)}
          onBlurCapture={e => { if (!e.currentTarget.contains(e.relatedTarget)) setPaused(false); }}>
          <span className="fp-admin-snackbar-symbol" aria-hidden="true">{active.kind === 'success' ? '✓' : active.kind === 'error' ? '!' : 'i'}</span>
          <div className="fp-admin-snackbar-copy" role={active.kind === 'error' ? 'alert' : 'status'} aria-atomic="true">
            <strong>{headings[active.kind]}</strong><span>{active.message}</span>
          </div>
          <button className="fp-admin-snackbar-close" type="button" aria-label="Đóng thông báo" onClick={() => dismiss(active.id)}>×</button>
        </div>
      </div>, document.body)}
  </SnackbarContext.Provider>;
}
