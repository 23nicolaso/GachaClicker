import { useEffect, useRef, type ReactNode } from 'react';
import { CloseIcon } from './icons';

export function Dialog({ title, className = '', onClose, children }: { title: string; className?: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    if (!dialog.open) dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={className}
      aria-label={title}
      onCancel={e => { e.preventDefault(); onClose(); }}
      onClick={e => e.target === ref.current && onClose()}
    >
      <div className="dialog-body">
        <header>
          <h2>{title}</h2>
          <button type="button" className="quiet square" onClick={onClose} aria-label="Close"><CloseIcon /></button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
