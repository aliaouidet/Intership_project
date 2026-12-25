/** Projets du périmètre : phase, prochaine gate, avancement. */
import { Link } from "react-router-dom";

import type { Project } from "@/api/types";
import { Page, PageHeader } from "@/app/Layout";
import { EmptyState, ErrorState, Loading, Meter, Section, Status } from "@/components/ui";
import { PHASE_LABELS, formatDate, formatPercent, plural } from "@/lib/format";
import { useProjects } from "./queries";

function ProjectList({ projects }: { projects: Project[] }) {
  return (
    <ul className="records">
      {projects.map((project) => (
        <li key={project.id}>
          <Link className="record" to={`/projets/${project.id}`}>
            <span className="record-main">
              <strong>{project.name}</strong>
              <span>
                {project.code}, {PHASE_LABELS[project.phase]?.toLowerCase()}
                {project.next_gate_date && `, gate le ${formatDate(project.next_gate_date)}`}
              </span>
            </span>
            <span className="record-status">{project.status !== "actif" && <Status code={project.status} />}</span>
            <span className="record-progress">
              {formatPercent(project.progress)}
              <Meter ratio={project.progress / 100} />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function Projects() {
  const { data, isLoading, error } = useProjects();
  const closed = data?.filter((project) => ["termine", "arrete"].includes(project.status)) ?? [];
  const open = data?.filter((project) => !closed.includes(project)) ?? [];

  return (
    <>
      <PageHeader title="Projets" subtitle={data && plural(open.length, "projet en cours", "projets en cours")} />
      <Page>
        {isLoading && <Loading />}
        {error && <ErrorState error={error} />}
        {data?.length === 0 && (
          <EmptyState label="Aucun projet. Un projet s'ouvre quand le comité approuve une fiche." />
        )}
        {open.length > 0 && <ProjectList projects={open} />}
        {closed.length > 0 && (
          <Section title="Clos">
            <ProjectList projects={closed} />
          </Section>
        )}
      </Page>
    </>
  );
}
