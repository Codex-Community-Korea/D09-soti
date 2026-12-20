import { createContext, useContext, useEffect, useId, useRef } from 'react';

export const GameNotice = createContext('');

export default function GameDialog({ title, onClose, children, className = '', onKeyDownCapture }) {
  const ref = useRef(null);
  const id = useId();
  const notice = useContext(GameNotice);
  useEffect(() => {
    const dialog = ref.current;
    const previousFocus = document.activeElement;
    dialog.showModal();
    return () => {
      dialog.close();
      if (document.activeElement === document.body && previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus({ preventScroll: true });
      }
    };
  }, []);
  return (
    <dialog ref={ref} onKeyDownCapture={onKeyDownCapture} className={`track-dialog ${className}`} aria-labelledby={id} onCancel={event => {
      event.preventDefault();
      onClose();
    }}>
      <div className="dialog-heading">
        <h2 id={id}>{title}</h2>
        <button type="button" className="icon-button" aria-label="닫기" onClick={onClose}>×</button>
      </div>
      {notice && <p className="dialog-notice" role="status">{notice}</p>}
      {children}
    </dialog>
  );
}
