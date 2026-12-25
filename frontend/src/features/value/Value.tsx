/** Valeur du portefeuille : ce qu'il coûte, ce qu'il rapporte, ce qui est déjà mesuré. */
import type { ValueDashboard } from "@/api/types";
import { Page, PageHeader } from "@/app/Layout";
import { DataTable } from "@/components/DataTable";
import type { Column } from "@/components/DataTable";
import { KpiList } from "@/components/KpiList";
import { BarRow, EmptyState, ErrorState, Figure, Loading, Section } from "@/components/ui";
import { formatDecimal, formatEuro, formatPercent, plural } from "@/lib/format";
import { useValueDashboard } from "./queries";

type Row = ValueDashboard["roi_ranking"][number];

const COLUMNS: Column<Row>[] = [
  { key: "projet", label: "Projet", sort: (row) => row.title,
    render: (row) => (
      <>
        <strong>{row.title}</strong>
        <span>{row.department_name ?? "Sans département"}</span>
      </>
    ) },
  { key: "cout", label: "Coût sur 3 ans", numeric: true, first: "desc", sort: (row) => row.tco_eur,
    render: (row) => formatEuro(row.tco_eur) },
  { key: "gains", label: "Gains annuels", numeric: true, first: "desc", sort: (row) => row.annual_benefit_eur,
    render: (row) => formatEuro(row.annual_benefit_eur) },
  { key: "recuperation", label: "Récupéré en", numeric: true, sort: (row) => row.payback_months,
    render: (row) => (row.payback_months ? `${formatDecimal(row.payback_months)} mois` : "Non atteint") },
  { key: "roi", label: "ROI", numeric: true, first: "desc", sort: (row) => row.roi_percent,
    render: (row) => (
      <strong className={row.roi_percent < 0 ? "alert-text" : undefined}>{formatPercent(row.roi_percent)}</strong>
    ) },
];

export default function Value() {
  const { data, isLoading, error } = useValueDashboard();
  const largest = Math.max(...(data?.by_department.map((row) => row.annual_benefit_eur) ?? []), 0);
  const { portfolio } = data ?? {};

  return (
    <>
      <PageHeader
        title="Valeur et ROI"
        subtitle={portfolio && `${plural(portfolio.projects, "projet chiffré", "projets chiffrés")}, sur 3 ans`}
      />
      <Page>
        {isLoading && <Loading />}
        {error && <ErrorState error={error} />}
        {data && portfolio && (
          <>
            <dl className="summary summary-lead">
              <Figure
                label="Gains annuels attendus"
                value={formatEuro(portfolio.annual_benefit_eur)}
                note={`${formatEuro(portfolio.cumulated_benefit_eur)} cumulés sur 3 ans`}
              />
              <Figure label="Coût total sur 3 ans" value={formatEuro(portfolio.tco_eur)} />
              <Figure
                label="Retour sur investissement"
                value={formatPercent(portfolio.roi_percent)}
                note={`${formatEuro(portfolio.net_value_eur)} de valeur nette`}
              />
              <Figure
                label="Investissement récupéré en"
                value={
                  portfolio.average_payback_months
                    ? `${formatDecimal(portfolio.average_payback_months)} mois`
                    : "Non atteint"
                }
                note={portfolio.average_payback_months ? "en moyenne" : undefined}
              />
            </dl>

            <div className="split split-even">
              <Section title="Gains annuels par département">
                {data.by_department.length === 0 ? (
                  <EmptyState label="Aucun gain chiffré." />
                ) : (
                  <div className="bars">
                    {data.by_department.map((row) => (
                      <BarRow
                        key={row.department}
                        label={row.department}
                        value={row.annual_benefit_eur}
                        max={largest}
                        display={formatEuro(row.annual_benefit_eur)}
                      />
                    ))}
                  </div>
                )}
              </Section>
              <Section title="Indicateurs mesurés" note="Part du chemin entre le départ et la cible">
                <KpiList kpis={data.kpis} />
              </Section>
            </div>

            <Section title="Projet par projet">
              <DataTable
                label="Coût, gains et retour de chaque projet"
                columns={COLUMNS}
                rows={data.roi_ranking}
                defaultSort="roi"
                href={(row) => `/fiches/${row.id}`}
                empty="Aucun projet chiffré pour l'instant."
              />
            </Section>
          </>
        )}
      </Page>
    </>
  );
}
