import { useEffect, useId, useRef } from "react";

export default function ModalFrame({ label, onClose, busy = false, width = "max-w-lg", placement = "center", children }) {
  const ref = useRef(null);
  const id = useId();
  useEffect(() => {
    const dialog = ref.current;
    const previous = document.activeElement;
    const overflow = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      dialog.close();
      document.body.style.overflow = overflow;
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus();
    };
  }, []);
  return (
    <dialog ref={ref} aria-labelledby={id}
      onCancel={(event) => { event.preventDefault(); if (!busy) onClose(); }}
      onClick={(event) => { if (!busy && event.target === event.currentTarget) onClose(); }}
      className={`${placement === "assistant" ? "m-auto sm:inset-auto sm:bottom-6 sm:right-6 sm:m-0" : "m-auto"} w-[calc(100%-2rem)] overflow-visible border-0 bg-transparent p-0 text-ink backdrop:bg-black/60 dark:text-slate-100 ${width}`}>
      <span id={id} className="sr-only">{label}</span>
      <div className="max-h-[calc(100dvh-2rem)] overflow-auto overscroll-contain rounded-3xl border border-outline bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900">
        {children}
      </div>
    </dialog>
  );
}
