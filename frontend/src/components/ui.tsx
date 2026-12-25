/** Primitives partagées par les écrans. */
import type { ReactNode } from "react";

import { Link, useSearchParams } from "react-router-dom";

import { errorMessage } from "@/api/client";
import { STATUS_LABELS } from "@/lib/format";
import { IconAlert } from "./Icons";

/** Bloc de page : un titre, un filet, aucun cadre. */
export function Section({
  title,
  note,
  action,
  children,
}: {
  title: string;
  note?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="section">
      <header className="section-head">
        <h2>{title}</h2>
        {note && <p>{note}</p>}
        {action && <div className="section-action">{action}</div>}
      </header>
      {children}
    </section>
  );
}

/** Chiffre de la ligne de synthèse. Le premier porte l'information principale. */
export function Figure({
  label,
  value,
  note,
  alert = false,
  children,
}: {
  label: string;
  value: string;
  note?: ReactNode;
  alert?: boolean;
  children?: ReactNode;
}) {
  return (
    <div className="figure">
      <dt>{label}</dt>
      <dd>
        <span className={alert ? "figure-value alert-text" : "figure-value"}>{value}</span>
        {children}
        {note && <span className="figure-note">{note}</span>}
      </dd>
    </div>
  );
}

/** Statut d'un dossier. Seuls une attente ou un refus demandent de la couleur. */
export function Status({ code }: { code: string }) {
  const label = STATUS_LABELS[code] ?? code;
  if (code === "en_attente" || code === "soumis") return <span className="badge badge-amber">{label}</span>;
  if (code === "rejete" || code === "arrete") return <span className="alert-text">{label}</span>;
  return <span>{label}</span>;
}

/** Barre de proportion ; la valeur est toujours écrite à côté. */
export function Meter({ ratio }: { ratio: number }) {
  const width = Math.max(0, Math.min(1, ratio)) * 100;
  return (
    <span className="bar-track" aria-hidden="true">
      <span className="bar-fill" style={{ width: `${width}%` }} />
    </span>
  );
}

export function Loading({ label = "Chargement" }: { label?: string }) {
  return (
    <div className="state" role="status">
      <div className="spinner" />
      {label}
    </div>
  );
}

export function ErrorState({ error }: { error: unknown }) {
  return (
    <div className="alert alert-red" role="alert">
      <IconAlert size={18} />
      <div>{errorMessage(error)}</div>
    </div>
  );
}

export function EmptyState({ label }: { label: string }) {
  return <p className="empty">{label}</p>;
}

/** Barre horizontale libellée, valeur à droite. */
export function BarRow({
  label,
  value,
  max,
  display,
}: {
  label: string;
  value: number;
  max: number;
  display: string;
}) {
  const ratio = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
  return (
    <div className="bar-row">
      <div className="bar-label">{label}</div>
      <div className="bar-track">
        <div className="bar-fill" style={{ width: `${ratio * 100}%` }} />
      </div>
      <div className="bar-value">{display}</div>
    </div>
  );
}

export function KeyValue({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="kv">
      <span>{label}</span>
      <b>{value}</b>
    </div>
  );
}

/** Onglets d'une page ; l'onglet ouvert vit dans l'URL. */
export function Tabs({ tabs }: { tabs: { key: string; label: string; content: ReactNode }[] }) {
  const [params] = useSearchParams();
  const active = tabs.find((tab) => tab.key === params.get("onglet")) ?? tabs[0];
  if (!active) return null;
  return (
    <>
      <nav className="tabs" aria-label="Rubriques">
        {tabs.map((tab) => (
          <Link
            key={tab.key}
            to={{ search: `?onglet=${tab.key}` }}
            replace
            className="tab"
            aria-current={tab === active ? "page" : undefined}
          >
            {tab.label}
          </Link>
        ))}
      </nav>
      {active.content}
    </>
  );
}
