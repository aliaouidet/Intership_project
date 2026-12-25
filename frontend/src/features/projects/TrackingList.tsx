/** Liste de suivi d'un projet : lecture pour tous, ajout et statut pour qui le pilote. */
import { useState } from "react";
import type { FormEvent, ReactNode } from "react";

import { Dialog } from "@/components/Dialog";
import { EmptyState, ErrorState, Section } from "@/components/ui";
import { useAuth } from "@/features/auth/auth";
import { useSaveItem } from "./queries";
import type { Collection } from "./queries";

export interface Field {
  name: string;
  label: string;
  type?: "text" | "date" | "number";
  options?: { value: string | number; label: string }[];
  required?: boolean;
}

export function TrackingList<T extends { id: number; status: string }>({
  projectId,
  collection,
  title,
  addLabel,
  empty,
  items,
  fields,
  statuses,
  render,
}: {
  projectId: number;
  collection: Collection;
  title: string;
  addLabel: string;
  empty: string;
  items: T[] | undefined;
  fields: Field[];
  statuses: Record<string, string>;
  render: (item: T) => { name: string; details: ReactNode };
}) {
  const { can } = useAuth();
  const [adding, setAdding] = useState(false);
  const save = useSaveItem(projectId, collection);
  const update = useSaveItem(projectId, collection);
  const editable = can("project.manage");

  function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values: Record<string, unknown> = {};
    new FormData(event.currentTarget).forEach((value, name) => {
      if (value === "") return;
      const numeric = fields.find((field) => field.name === name)?.type === "number";
      values[name] = numeric ? Number(value) : value;
    });
    save.mutate(values, { onSuccess: () => setAdding(false) });
  }

  return (
    <Section
      title={title}
      action={
        editable && (
          <button
            type="button"
            className="btn"
            onClick={() => {
              save.reset();
              setAdding(true);
            }}
          >
            {addLabel}
          </button>
        )
      }
    >
      {update.error && <ErrorState error={update.error} />}
      {items?.length === 0 && <EmptyState label={empty} />}
      <ul className="records">
        {items?.map((item) => {
          const { name, details } = render(item);
          return (
            <li key={item.id} className="record">
              <span className="record-main">
                <strong>{name}</strong>
                <span>{details}</span>
              </span>
              {editable ? (
                <select
                  className="select select-inline"
                  aria-label={`Statut de « ${name} »`}
                  value={item.status}
                  disabled={update.isPending}
                  onChange={(event) => update.mutate({ id: item.id, status: event.target.value })}
                >
                  {Object.entries(statuses).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              ) : (
                <span>{statuses[item.status] ?? item.status}</span>
              )}
            </li>
          );
        })}
      </ul>

      {adding && (
        <Dialog
          title={addLabel}
          onClose={() => setAdding(false)}
          footer={
            <>
              <button type="button" className="btn" onClick={() => setAdding(false)}>
                Annuler
              </button>
              <button type="submit" form={`add-${collection}`} className="btn btn-primary" disabled={save.isPending}>
                {save.isPending ? "Enregistrement" : "Ajouter"}
              </button>
            </>
          }
        >
          <form id={`add-${collection}`} onSubmit={add}>
            {fields.map((field, index) => (
              <div className="field" key={field.name}>
                <label htmlFor={`${collection}-${field.name}`}>{field.label}</label>
                {field.options ? (
                  <select id={`${collection}-${field.name}`} name={field.name} className="select">
                    {field.options.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    id={`${collection}-${field.name}`}
                    name={field.name}
                    className="input"
                    type={field.type ?? "text"}
                    required={field.required}
                    autoFocus={index === 0}
                  />
                )}
              </div>
            ))}
            {save.error && <ErrorState error={save.error} />}
          </form>
        </Dialog>
      )}
    </Section>
  );
}
