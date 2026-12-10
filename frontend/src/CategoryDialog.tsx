import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';

export function CategoryDialog({ title, pending, closing, onCancel, children, drawer = false }: {
  title: string;
  pending: boolean;
  closing: boolean;
  onCancel: () => void;
  children: ReactNode;
  drawer?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  return <dialog ref={dialog} className={`category-dialog category-modal${drawer ? ' category-drawer' : ''}`}
    aria-labelledby="category-dialog-title"
    data-closing={closing} onCancel={(event) => { event.preventDefault(); if (!pending && !closing) onCancel(); }}>
    <h2 id="category-dialog-title">{title}</h2>
    <div inert={closing}>{children}</div>
  </dialog>;
}
