/** Vue Direction : où en est l'engagement, ce qui attend une décision, quoi lancer ensuite. */
import { useState } from "react";
import { Link } from "react-router-dom";

import type { DirectionDashboard as Data } from "@/api/types";
import { Page, PageHeader } from "@/app/Layout";
import { IconPlus } from "@/components/Icons";
import { EmptyState, ErrorState, Figure, Loading, Meter, Section, Status } from "@/components/ui";
import { useAuth } from "@/features/auth/auth";
import { useSheets } from "@/features/sheets/queries";
import { currentQuarter, formatDate, formatEuro, formatPercent, plural } from "@/lib/format";
import { ImpactMatrix } from "./ImpactMatrix";
import { PhaseStrip } from "./PhaseStrip";
import { useDashboard } from "./queries";

function Summary({ data }: { data: Data }) {
  const kpi = Object.fromEntries(data.kpis.map((item) => [item.key, item]));
  const engaged = kpi.investment.value;
  const share = data.budget_eur > 0 ? engaged / data.budget_eur : 0;
  return (
    <dl className="summary">
      <Figure
        label={kpi.investment.label}
        value={formatEuro(engaged)}
        note={`${formatPercent(share * 100)} des ${formatEuro(data.budget_eur)} budgétés`}
      >
        <Meter ratio={share} />
      </Figure>
      <Figure label={kpi.roi.label} value={formatPercent(kpi.roi.value)} note={kpi.roi.hint} />
      <Figure
        label={kpi.active_projects.label}
        value={String(kpi.active_projects.value)}
        note={kpi.active_projects.hint}
      />
      <Figure
        label={kpi.critical_risks.label}
        value={String(kpi.critical_risks.value)}
        note={kpi.critical_risks.hint}
        alert={kpi.critical_risks.value > 0}
      />
      {data.readiness_global != null && (
        <Figure
          label="Maturité IA"
          value={`${Math.round(data.readiness_global)}/100`}
          note={<Link to="/diagnostic">Voir le diagnostic</Link>}
        />
      )}
    </dl>
  );
}

/** Fiches soumises : la première chose qu'un membre du comité vient chercher. */
function PendingDecisions() {
  const { can } = useAuth();
  const { data } = useSheets();
  const pending = data?.filter((sheet) => sheet.status === "soumis") ?? [];
  if (!data || (pending.length === 0 && !can("sheet.approve"))) return null;

  return (
    <Section title={can("sheet.approve") ? "En attente de votre décision" : "En attente du comité"}>
      {pending.length === 0 ? (
        <EmptyState label="Aucune fiche soumise. Le comité est à jour." />
      ) : (
        <ul className="records">
          {pending.map((sheet) => (
            <li key={sheet.id}>
              <Link className="record" to={`/fiches/${sheet.opportunity_id}`}>
                <span className="record-main">
                  <strong>{sheet.title.replace(/^Fiche projet - /, "")}</strong>
                  <span>
                    {[
                      sheet.author && `Préparée par ${sheet.author}`,
                      sheet.submitted_at && `soumise le ${formatDate(sheet.submitted_at)}`,
                      `version ${sheet.current_version}`,
                    ]
                      .filter(Boolean)
                      .join(", ")}
                  </span>
                </span>
                <span className="record-action">{can("sheet.approve") ? "Examiner" : "Ouvrir"}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}

function Priorities({ data }: { data: Data }) {
  const { can } = useAuth();
  const [active, setActive] = useState<number | null>(null);
  return (
    <Section
      title="Que lancer ensuite"
      note="Le numéro est le rang de priorité, dans la matrice comme dans la liste."
      action={can("portfolio.read") && <Link to="/portefeuille">Tout le portefeuille</Link>}
    >
      <div className="split">
        <ImpactMatrix points={data.matrix} active={active} onActive={setActive} />
        <ol className="ranking">
          {data.top_priorities.map((row) => (
            <li key={row.id}>
              <Link
                to={`/fiches/${row.id}`}
                className={row.id === active ? "active" : undefined}
                onMouseEnter={() => setActive(row.id)}
                onMouseLeave={() => setActive(null)}
                onFocus={() => setActive(row.id)}
                onBlur={() => setActive(null)}
              >
                <span className="ranking-rank">{row.priority_rank ?? ""}</span>
                <span className="record-main">
                  <strong>{row.title}</strong>
                  <span>
                    {row.department_name ?? "Sans département"}, <Status code={row.status} />
                  </span>
                </span>
                <span className="ranking-score" title="Score de priorité sur 100">
                  {Math.round(row.priority_score)}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </Section>
  );
}

export default function DirectionDashboard() {
  const { can, user } = useAuth();
  const { data, isLoading, error } = useDashboard();

  return (
    <>
      <PageHeader
        title="Tableau de bord"
        subtitle={`${user?.organization.name}, ${currentQuarter()}`}
        actions={
          can("opportunity.create") && (
            <Link className="btn btn-primary" to="/opportunites/nouvelle">
              <IconPlus size={17} />
              Nouvelle opportunité
            </Link>
          )
        }
      />
      <Page>
        {isLoading && <Loading />}
        {error && <ErrorState error={error} />}
        {data && (
          <>
            <Summary data={data} />
            <PendingDecisions />
            <Priorities data={data} />
            <Section
              title="Avancement du portefeuille"
              note={`${plural(data.total_opportunities, "dossier")}, de l'idée à la production`}
            >
              <PhaseStrip phases={data.phases} />
            </Section>
          </>
        )}
      </Page>
    </>
  );
}
