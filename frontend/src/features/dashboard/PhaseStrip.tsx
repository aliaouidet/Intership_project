/** Répartition des dossiers sur les cinq phases, de l'idée à la production. */
import type { PhaseBucket } from "@/api/types";
import { Meter } from "@/components/ui";

export function PhaseStrip({ phases }: { phases: PhaseBucket[] }) {
  const max = Math.max(...phases.map((phase) => phase.count), 1);
  return (
    <ol className="phases">
      {phases.map((phase) => (
        <li key={phase.code}>
          <span className="phase-count">{phase.count}</span>
          <span className="phase-name">{phase.label}</span>
          <Meter ratio={phase.count / max} />
        </li>
      ))}
    </ol>
  );
}
