/**
 * Boîte de dialogue modale.
 *
 * L'élément `dialog` natif garde le focus à l'intérieur, ferme avec Échap et rend le
 * focus au bouton d'origine : rien de cela n'est à réécrire.
 */
import { useId, useLayoutEffect, useRef } from "react";
import type { ReactNode } from "react";

import { IconClose } from "./Icons";

export function Dialog({
  title,
  onClose,
  children,
  footer,
  placement = "center",
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  placement?: "center" | "right" | "left";
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      className={`dialog dialog-${placement}`}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onMouseDown={(event) => {
        if (event.target === ref.current) onClose();
      }}
    >
      <div className="dialog-panel">
        <header className="dialog-head">
          <h2 id={titleId}>{title}</h2>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Fermer">
            <IconClose />
          </button>
        </header>
        <div className="dialog-body">{children}</div>
        {footer && <footer className="dialog-foot">{footer}</footer>}
      </div>
    </dialog>
  );
}
