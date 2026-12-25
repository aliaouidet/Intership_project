/** Maturité IA : où en est l'organisation, et ce qui bloque un passage en production. */
import { useState } from "react";

import type { DimensionScore, Readiness } from "@/api/types";
import { Page, PageHeader } from "@/app/Layout";
import { ErrorState, Figure, Loading, Meter, Section } from "@/components/ui";
import { useSites } from "@/features/admin/queries";
import { useAuth } from "@/features/auth/auth";
import { formatDecimal, formatPercent, plural } from "@/lib/format";
import DiagnosticDrawer from "./DiagnosticDrawer";
import { exportCsv } from "./exportCsv";
import { useAssessments, useReadiness } from "./queries";

function Scale({ data }: { data: Readiness }) {
  return (
    <>
      <ol className="scale">
        {data.maturity_scale.map((level) => (
          <li
            key={level.level}
            className={level.level <= data.level ? "reached" : undefined}
            aria-current={level.level === data.level ? "true" : undefined}
          >
            <span>{level.level}</span> {level.label}
          </li>
        ))}
      </ol>
      <p className="prose">{data.level_description}</p>
    </>
  );
}

function Dimensions({ items }: { items: DimensionScore[] }) {
  return (
    <ul className="records">
      {items.map((item) => (
        <li key={item.dimension_code} className="record dimension">
          <span className="record-main">
            <strong>{item.dimension_label}</strong>
            <span>{item.evidence || (item.is_answered ? "Aucune preuve jointe" : "Pas encore évaluée")}</span>
          </span>
          <span className="record-progress">
            {item.is_answered ? (
              <>
                <span className={item.is_blocking ? "alert-text" : undefined}>
                  {formatDecimal(item.score)} sur 5{item.is_blocking && ", bloquant"}
                  {item.is_watch && ", à surveiller"}
                </span>
                <Meter ratio={item.score / 5} />
                <span className="muted">Confiance {formatPercent(item.confidence * 100)}</span>
              </>
            ) : (
              <span className="badge badge-amber">À instruire</span>
            )}
          </span>
        </li>
      ))}
    </ul>
  );
}

export default function Diagnostic() {
  const { can } = useAuth();
  const { data, isLoading, error } = useReadiness();
  const { data: assessments } = useAssessments(can("diagnostic.read"));
  const { data: sites } = useSites(can("site.read"));
  const [editing, setEditing] = useState(false);

  const campaign = assessments?.[0];
  const site = sites?.find((item) => item.id === campaign?.site_id)?.name ?? "Tous les sites";
  const axis = (code: string) => data?.dimensions.filter((item) => item.axis === code) ?? [];

  return (
    <>
      <PageHeader
        title="Diagnostic de maturité"
        subtitle={campaign ? [site, campaign.campaign].filter(Boolean).join(", ") : "Aucune campagne ouverte"}
        actions={
          data && (
            <>
              <button type="button" className="btn" onClick={() => exportCsv(data, campaign?.campaign ?? "campagne")}>
                Exporter en CSV
              </button>
              {campaign && (
                <button type="button" className="btn btn-primary" onClick={() => setEditing(true)}>
                  {can("diagnostic.answer") ? "Compléter le diagnostic" : "Voir le questionnaire"}
                </button>
              )}
            </>
          )
        }
      />
      <Page>
        {isLoading && <Loading />}
        {error && <ErrorState error={error} />}
        {data && (
          <>
            <dl className="summary">
              <Figure
                label="Maturité globale"
                value={`${Math.round(data.global_score)}/100`}
                note={`Niveau ${data.level}, ${data.level_label.toLowerCase()}`}
              >
                <Meter ratio={data.global_score / 100} />
              </Figure>
              <Figure label="Volet technique" value={`${formatDecimal(data.technical_average)} sur 5`} />
              <Figure label="Volet métier" value={`${formatDecimal(data.business_average)} sur 5`} />
              <Figure
                label="Dimensions évaluées"
                value={`${data.answered_count} sur ${data.total_count}`}
                note={formatPercent(data.completion_rate)}
              />
            </dl>

            {data.blocking_dimensions.length > 0 && (
              <Section
                title="À corriger avant toute mise en production"
                note={`${plural(data.blocking_dimensions.length, "dimension")} sous le seuil de ${formatDecimal(data.blocking_threshold)}`}
              >
                <Dimensions items={data.blocking_dimensions} />
              </Section>
            )}

            <Section title="Position sur l'échelle de maturité">
              <Scale data={data} />
            </Section>

            <div className="split split-even">
              <Section title="Volet technique">
                <Dimensions items={axis("technique")} />
              </Section>
              <Section title="Volet métier et organisation">
                <Dimensions items={axis("metier")} />
              </Section>
            </div>
          </>
        )}
      </Page>
      {editing && campaign && <DiagnosticDrawer assessmentId={campaign.id} onClose={() => setEditing(false)} />}
    </>
  );
}
