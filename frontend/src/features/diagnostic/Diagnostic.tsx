/** Maturité IA : où en est l'organisation, et ce qui bloque un passage en production. */
import { useState } from "react";

import type { DimensionScore, Readiness } from "@/api/types";
import { Page, PageHeader } from "@/app/Layout";
import { ChartPanel } from "@/components/charts/ChartPanel";
import { DotProfile } from "@/components/charts/DotProfile";
import { Gauge } from "@/components/charts/Gauge";
import { ErrorState, KeyValue, Loading, Section } from "@/components/ui";
import { useSites } from "@/features/admin/queries";
import { useAuth } from "@/features/auth/auth";
import { formatDecimal, formatPercent, plural } from "@/lib/format";
import DiagnosticDrawer from "./DiagnosticDrawer";
import { exportCsv } from "./exportCsv";
import { useAssessments, useReadiness } from "./queries";

/** Chaque niveau de maturité couvre vingt points du score global. */
const LEVEL_SPAN = 20;

function Position({ data }: { data: Readiness }) {
  return (
    <Section title="Niveau atteint">
      <Gauge value={data.global_score} segments={100 / LEVEL_SPAN} label={`Niveau ${data.level}, ${data.level_label.toLowerCase()}`} />
      <p className="muted gauge-note">{data.level_description}</p>
      <KeyValue label="Volet technique" value={`${formatDecimal(data.technical_average)} sur 5`} />
      <KeyValue label="Volet métier" value={`${formatDecimal(data.business_average)} sur 5`} />
      <KeyValue label="Dimensions évaluées" value={`${data.answered_count} sur ${data.total_count}`} />
      <details className="disclosure">
        <summary>Les niveaux de maturité</summary>
        <ol className="scale">
          {data.maturity_scale.map((level) => (
            <li key={level.level} aria-current={level.level === data.level ? "true" : undefined}>
              {level.level}. {level.label}
            </li>
          ))}
        </ol>
      </details>
    </Section>
  );
}

function Profile({ data }: { data: Readiness }) {
  const groups = [
    { code: "technique", title: "Volet technique" },
    { code: "metier", title: "Volet métier et organisation" },
  ];
  return (
    <ChartPanel
      title="Profil par dimension"
      note="Notes sur 5"
      legend={[
        { label: "Au-dessus du seuil", color: "var(--series-1)" },
        { label: "Sous le seuil", color: "var(--red)" },
        { label: `Seuil de mise en production : ${formatDecimal(data.blocking_threshold)}`, color: "var(--muted)", dashed: true },
      ]}
      table={{
        columns: ["Dimension", "Note sur 5", "Confiance"],
        rows: data.dimensions.map((item) => [
          item.dimension_label,
          item.is_answered ? formatDecimal(item.score) : "À évaluer",
          item.is_answered ? formatPercent(item.confidence * 100) : "",
        ]),
      }}
    >
      <div className="chart-pair">
        {groups.map((group) => (
          <div key={group.code}>
            <h3>{group.title}</h3>
            <DotProfile
              max={5}
              threshold={data.blocking_threshold}
              items={data.dimensions
                .filter((item) => item.axis === group.code)
                .map((item) => ({
                  key: item.dimension_code,
                  label: item.dimension_label,
                  value: item.is_answered ? item.score : null,
                }))}
            />
          </div>
        ))}
      </div>
    </ChartPanel>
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
            <div className="split">
              <Profile data={data} />
              <Position data={data} />
            </div>

            {data.blocking_dimensions.length > 0 && (
              <Section
                title="À corriger avant toute mise en production"
                note={`${plural(data.blocking_dimensions.length, "dimension")} sous le seuil de ${formatDecimal(data.blocking_threshold)}`}
              >
                <Dimensions items={data.blocking_dimensions} />
              </Section>
            )}

            <div className="split split-even">
              <Section title="Preuves du volet technique">
                <Dimensions items={axis("technique")} />
              </Section>
              <Section title="Preuves du volet métier">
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
