/** Portefeuille classé : ce qu'on lance, dans quel ordre, et pourquoi. */
import { useState } from "react";

import type { PortfolioRow } from "@/api/types";
import { Page, PageHeader } from "@/app/Layout";
import { DataTable } from "@/components/DataTable";
import type { Column } from "@/components/DataTable";
import { Filters, distinct, matches } from "@/components/Filters";
import { ErrorState, Loading, Status } from "@/components/ui";
import { useAuth } from "@/features/auth/auth";
import { useReference } from "@/features/opportunities/queries";
import { formatEuro, plural } from "@/lib/format";
import { useUrlState } from "@/lib/useUrlState";
import PrioritizeDrawer from "./PrioritizeDrawer";
import { usePortfolio } from "./queries";

const COLUMNS: Column<PortfolioRow>[] = [
  { key: "titre", label: "Opportunité", sort: (row) => row.title,
    render: (row) => (
      <>
        <strong>{row.title}</strong>
        <span>{row.department_name ?? "Sans département"}</span>
      </>
    ) },
  { key: "rang", label: "Rang", numeric: true, sort: (row) => row.priority_rank,
    render: (row) => row.priority_rank ?? "Non classé" },
  { key: "score", label: "Score", numeric: true, first: "desc", sort: (row) => row.priority_score,
    render: (row) => <strong>{Math.round(row.priority_score)}</strong> },
  { key: "vague", label: "Vague", numeric: true, wide: true, sort: (row) => row.wave,
    render: (row) => row.wave },
  { key: "benefice", label: "Bénéfice annuel", numeric: true, first: "desc",
    sort: (row) => row.expected_benefit_eur, render: (row) => formatEuro(row.expected_benefit_eur) },
  { key: "risque", label: "Risque sur 25", numeric: true, first: "desc", sort: (row) => row.risk_score,
    render: (row) => <span className={row.risk_score >= 16 ? "alert-text" : undefined}>{row.risk_score}</span> },
  { key: "type", label: "Solution", wide: true, sort: (row) => row.ai_type_label,
    render: (row) => row.ai_type_label ?? "Non qualifiée" },
  { key: "phase", label: "Phase", wide: true, render: (row) => row.phase_label },
  { key: "statut", label: "Statut", sort: (row) => row.status, render: (row) => <Status code={row.status} /> },
];

export default function Portfolio() {
  const { can } = useAuth();
  const { read } = useUrlState();
  const { data, isLoading, error } = usePortfolio();
  const { data: reference } = useReference();
  const [prioritizing, setPrioritizing] = useState(false);

  const rows = (data ?? []).filter(
    (row) =>
      matches(read("q"), row.title, row.code) &&
      (!read("departement") || row.department_name === read("departement")) &&
      (!read("type") || row.ai_type === read("type")) &&
      (!read("phase") || row.phase === read("phase")) &&
      (!read("statut") || row.status === read("statut")) &&
      row.priority_score >= Number(read("score")),
  );
  const benefit = rows.reduce((sum, row) => sum + row.expected_benefit_eur, 0);
  const choices = (items?: { code: string; label: string }[]) =>
    (items ?? []).map((item) => ({ value: item.code, label: item.label }));

  return (
    <>
      <PageHeader
        title="Portefeuille"
        subtitle={data && `${plural(rows.length, "opportunité")}, ${formatEuro(benefit)} de bénéfice annuel attendu`}
        actions={
          can("portfolio.prioritize") && (
            <button type="button" className="btn" onClick={() => setPrioritizing(true)} disabled={!data}>
              Régler les critères
            </button>
          )
        }
      />
      <Page>
        <Filters
          search="Titre ou code"
          selects={[
            { key: "departement", label: "Département", all: "Tous",
              choices: distinct((data ?? []).map((row) => row.department_name)) },
            { key: "type", label: "Solution", all: "Toutes", choices: choices(reference?.ai_types) },
            { key: "phase", label: "Phase", all: "Toutes", choices: choices(reference?.phases) },
            { key: "statut", label: "Statut", all: "Tous", choices: choices(reference?.statuses) },
            { key: "score", label: "Score", all: "Tous",
              choices: [80, 70, 60, 50].map((value) => ({ value: String(value), label: `${value} et plus` })) },
          ]}
        />
        {isLoading && <Loading />}
        {error && <ErrorState error={error} />}
        {data && (
          <DataTable
            label="Opportunités du portefeuille"
            columns={COLUMNS}
            rows={rows}
            defaultSort="rang"
            href={(row) => `/fiches/${row.id}`}
            empty={
              data.length
                ? "Aucune opportunité ne correspond à ces filtres."
                : "Le portefeuille est vide. Il se remplit avec les opportunités déposées par les départements."
            }
          />
        )}
      </Page>
      {prioritizing && <PrioritizeDrawer rows={data ?? []} onClose={() => setPrioritizing(false)} />}
    </>
  );
}
