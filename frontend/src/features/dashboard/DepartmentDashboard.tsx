/** Vue d'un responsable : tout y est borné, côté serveur, à ses départements. */
import { Link } from "react-router-dom";

import type { KpiCardData } from "@/api/types";
import { Page, PageHeader } from "@/app/Layout";
import { IconPlus } from "@/components/Icons";
import { EmptyState, ErrorState, Figure, Loading, Meter, Section, Status } from "@/components/ui";
import { useAuth } from "@/features/auth/auth";
import { formatDate, formatEuro, formatNumber, formatPercent, severityLabel } from "@/lib/format";
import { PhaseStrip } from "./PhaseStrip";
import { useDepartmentDashboard } from "./queries";

const display = (kpi: KpiCardData) =>
  kpi.unit === "EUR" ? formatEuro(kpi.value) : kpi.unit === "%" ? formatPercent(kpi.value) : formatNumber(kpi.value);

export default function DepartmentDashboard() {
  const { can, user } = useAuth();
  const { data, isLoading, error } = useDepartmentDashboard();
  const names = data?.scope.is_organization_wide
    ? user?.organization.name
    : data?.scope.department_names.join(", ") || "Aucun département rattaché";

  return (
    <>
      <PageHeader
        title="Tableau de bord"
        subtitle={names}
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
            <dl className="summary">
              {data.kpis.map((kpi) => (
                <Figure
                  key={kpi.key}
                  label={kpi.label}
                  value={display(kpi)}
                  note={kpi.key === "opportunities" ? undefined : kpi.hint}
                  alert={kpi.tone === "negative" && kpi.value > 0}
                />
              ))}
            </dl>

            <Section
              title="Opportunités les mieux classées"
              action={can("opportunity.read") && <Link to="/opportunites">Toutes les opportunités</Link>}
            >
              {data.opportunities.length === 0 ? (
                <EmptyState label="Aucune opportunité pour l'instant. Déposez la première pour lancer son instruction." />
              ) : (
                <ul className="records">
                  {data.opportunities.map((row) => (
                    <li key={row.id}>
                      <Link className="record" to={`/fiches/${row.id}`}>
                        <span className="record-main">
                          <strong>{row.title}</strong>
                          <span>
                            {row.ai_type_label ?? "Non qualifié"}, {row.phase_label.toLowerCase()}
                          </span>
                        </span>
                        <span className="record-status">
                          <Status code={row.status} />
                        </span>
                        <span className="ranking-score" title="Score de priorité sur 100">
                          {Math.round(row.priority_score)}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Section>

            <div className="split split-even">
              <Section title="Projets" action={can("project.read") && <Link to="/projets">Tous les projets</Link>}>
                {data.projects.length === 0 ? (
                  <EmptyState label="Aucun projet. Un projet s'ouvre quand le comité approuve une fiche." />
                ) : (
                  <ul className="records">
                    {data.projects.map((project) => (
                      <li key={project.id}>
                        <Link className="record" to={`/projets/${project.id}`}>
                          <span className="record-main">
                            <strong>{project.name}</strong>
                            <span>
                              {project.phase_label}
                              {project.next_gate_date && `, gate le ${formatDate(project.next_gate_date)}`}
                            </span>
                          </span>
                          <span className="record-progress">
                            {formatPercent(project.progress)}
                            <Meter ratio={project.progress / 100} />
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </Section>

              <Section title="Risques les plus élevés" note="Probabilité × impact, sur 25">
                {data.risks.length === 0 ? (
                  <EmptyState label="Aucun risque déclaré." />
                ) : (
                  <ul className="records">
                    {data.risks.map((risk) => (
                      <li key={risk.id} className="record">
                        <span className="record-main">
                          <strong>{risk.title}</strong>
                          <span className="capitalize">{risk.category ?? "Sans catégorie"}</span>
                        </span>
                        <span className={risk.score >= 16 ? "alert-text" : undefined}>
                          {severityLabel(risk.severity)} ({risk.score})
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </Section>
            </div>

            <Section title="Avancement des dossiers">
              <PhaseStrip phases={data.phases} />
            </Section>

            {data.kpi_progress.length > 0 && (
              <Section title="Indicateurs métier" note="Part du chemin parcouru entre le départ et la cible">
                <ul className="records">
                  {data.kpi_progress.map((kpi) => (
                    <li key={kpi.id} className="record">
                      <span className="record-main">
                        <strong>{kpi.name}</strong>
                      </span>
                      <span className="record-progress">
                        {formatPercent(kpi.progress_percent ?? 0)}
                        <Meter ratio={(kpi.progress_percent ?? 0) / 100} />
                      </span>
                    </li>
                  ))}
                </ul>
              </Section>
            )}
          </>
        )}
      </Page>
    </>
  );
}
