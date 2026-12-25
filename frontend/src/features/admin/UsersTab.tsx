import { useMemo, useState } from "react";
import { errorMessage } from "@/api/client";
import { useCreateUser, useDepartments, useRoles, useSites, useUpdateUser, useUsers } from "@/features/admin/queries";
import type { RoleSummary, UserSummary } from "@/api/types";
import { IconCheck, IconPlus } from "@/components/Icons";
import { Badge, Card, ErrorState, Loading } from "@/components/ui";
import { useAuth } from "@/features/auth/auth";
import { formatDate } from "@/lib/format";
import { SCOPE_LABELS } from "./scope";

function UserDrawer({
  user,
  roles,
  onClose,
}: {
  user: UserSummary | null;
  roles: RoleSummary[];
  onClose: () => void;
}) {
  const { can, user: me } = useAuth();
  const { data: departments } = useDepartments(can("department.read"));
  const { data: sites } = useSites(can("site.read"));
  const createUser = useCreateUser();
  const updateUser = useUpdateUser();

  const isNew = user === null;
  const [form, setForm] = useState({
    email: user?.email ?? "",
    full_name: user?.full_name ?? "",
    job_title: user?.job_title ?? "",
    password: "",
    is_active: user?.is_active ?? true,
    role_codes: user?.role_codes ?? [],
    department_names: user?.department_names ?? [],
    site_names: user?.site_names ?? [],
  });
  const [error, setError] = useState<string | null>(null);

  const departmentIds = useMemo(
    () => (departments ?? []).filter((d) => form.department_names.includes(d.name)).map((d) => d.id),
    [departments, form.department_names],
  );
  const siteIds = useMemo(
    () => (sites ?? []).filter((s) => form.site_names.includes(s.name)).map((s) => s.id),
    [sites, form.site_names],
  );

  const toggle = (key: "role_codes" | "department_names" | "site_names", value: string) =>
    setForm((prev) => ({
      ...prev,
      [key]: prev[key].includes(value) ? prev[key].filter((v) => v !== value) : [...prev[key], value],
    }));

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    try {
      if (isNew) {
        await createUser.mutateAsync({
          email: form.email,
          full_name: form.full_name,
          job_title: form.job_title || null,
          password: form.password,
          role_codes: form.role_codes,
          department_ids: departmentIds,
          department_id: departmentIds[0] ?? null,
          site_ids: siteIds,
        });
      } else {
        await updateUser.mutateAsync({
          id: user.id,
          full_name: form.full_name,
          job_title: form.job_title || null,
          is_active: form.is_active,
          role_codes: form.role_codes,
          department_ids: departmentIds,
          site_ids: siteIds,
          ...(form.password ? { password: form.password } : {}),
        });
      }
      onClose();
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  const pending = createUser.isPending || updateUser.isPending;
  const isSelf = !isNew && me?.id === user.id;

  return (
    <>
      <div className="drawer-backdrop" onClick={onClose} />
      <form className="drawer" onSubmit={submit}>
        <div className="drawer-head">
          <div>
            <div className="card-title">{isNew ? "Nouvel utilisateur" : form.full_name}</div>
            <div className="card-sub">
              {isNew
                ? "Le compte est créé dans votre organisation, sans accès aux autres."
                : user.email}
            </div>
          </div>
        </div>

        <div className="drawer-body">
          {error && <ErrorState error={new Error(error)} />}

          <h3 className="section-title">Identité</h3>
          <div className="form-grid">
            {isNew && (
              <div className="cell field">
                <label htmlFor="u-email">Adresse e-mail</label>
                <input
                  id="u-email"
                  className="input"
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
            )}
            <div className="cell field">
              <label htmlFor="u-name">Nom complet</label>
              <input
                id="u-name"
                className="input"
                required
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              />
            </div>
            <div className="cell field">
              <label htmlFor="u-job">Fonction</label>
              <input
                id="u-job"
                className="input"
                value={form.job_title}
                onChange={(e) => setForm({ ...form, job_title: e.target.value })}
              />
            </div>
            <div className="cell field">
              <label htmlFor="u-pwd">{isNew ? "Mot de passe" : "Nouveau mot de passe"}</label>
              <input
                id="u-pwd"
                className="input"
                type="password"
                required={isNew}
                minLength={8}
                placeholder={isNew ? "" : "Laisser vide pour ne pas changer"}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
              <span className="help">Huit caractères minimum.</span>
            </div>
          </div>

          {!isNew && can("user.disable") && (
            <label className={form.is_active ? "check on" : "check"} style={{ marginBottom: 18 }}>
              <input
                type="checkbox"
                checked={form.is_active}
                disabled={isSelf}
                onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
              />
              <span>
                Compte actif
                {isSelf && (
                  <span className="muted"> — vous ne pouvez pas désactiver votre propre compte</span>
                )}
              </span>
            </label>
          )}

          <h3 className="section-title">Rôles</h3>
          <div className="form-grid">
            {roles.map((role) => (
              <label
                key={role.code}
                className={
                  form.role_codes.includes(role.code) ? "cell check on" : "cell check"
                }
              >
                <input
                  type="checkbox"
                  checked={form.role_codes.includes(role.code)}
                  onChange={() => toggle("role_codes", role.code)}
                />
                <span>
                  {role.label}
                  <span className="muted" style={{ display: "block", fontSize: 12 }}>
                    Périmètre {SCOPE_LABELS[role.scope_level]?.toLowerCase()} ·{" "}
                    {role.permission_codes.length} permissions
                  </span>
                </span>
              </label>
            ))}
          </div>

          <h3 className="section-title">Départements de rattachement</h3>
          <p className="muted" style={{ marginTop: 0, fontSize: 13 }}>
            Un rôle au périmètre départemental ne peut modifier que ces départements.
          </p>
          <div className="form-grid">
            {departments?.map((dept) => (
              <label
                key={dept.id}
                className={
                  form.department_names.includes(dept.name) ? "cell check on" : "cell check"
                }
              >
                <input
                  type="checkbox"
                  checked={form.department_names.includes(dept.name)}
                  onChange={() => toggle("department_names", dept.name)}
                />
                <span>{dept.name}</span>
              </label>
            ))}
          </div>

          <h3 className="section-title">Sites</h3>
          <div className="form-grid">
            {sites?.map((site) => (
              <label
                key={site.id}
                className={form.site_names.includes(site.name) ? "cell check on" : "cell check"}
              >
                <input
                  type="checkbox"
                  checked={form.site_names.includes(site.name)}
                  onChange={() => toggle("site_names", site.name)}
                />
                <span>{site.name}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="drawer-foot">
          <button type="button" className="btn" onClick={onClose}>
            Annuler
          </button>
          <button type="submit" className="btn btn-primary" disabled={pending}>
            <IconCheck size={16} />
            {pending ? "Enregistrement..." : isNew ? "Créer l'utilisateur" : "Enregistrer"}
          </button>
        </div>
      </form>
    </>
  );
}

export function UsersTab() {
  const { can } = useAuth();
  const { data: users, isLoading, error } = useUsers(can("user.read"));
  const { data: roles } = useRoles(can("role.read"));
  const [drawer, setDrawer] = useState<{ open: boolean; user: UserSummary | null }>({
    open: false,
    user: null,
  });

  if (isLoading) return <Loading />;
  if (error) return <ErrorState error={error} />;

  return (
    <>
      <Card
        title="Utilisateurs"
        subtitle={`${users?.length ?? 0} comptes dans votre organisation`}
        action={
          can("user.create") ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setDrawer({ open: true, user: null })}
            >
              <IconPlus size={16} />
              Inviter un utilisateur
            </button>
          ) : undefined
        }
      >
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>Utilisateur</th>
                <th>Rôle</th>
                <th>Périmètre</th>
                <th>Département</th>
                <th>Site</th>
                <th>Dernière connexion</th>
                <th>Statut</th>
              </tr>
            </thead>
            <tbody>
              {users?.map((user) => (
                <tr
                  key={user.id}
                  className={can("user.update") ? "clickable" : undefined}
                  onClick={can("user.update") ? () => setDrawer({ open: true, user }) : undefined}
                >
                  <td style={{ fontWeight: 500 }}>
                    {user.full_name}
                    <div className="muted" style={{ fontSize: 12.5 }}>
                      {user.email}
                    </div>
                  </td>
                  <td>
                    <div className="chips">
                      {user.role_labels.length ? (
                        user.role_labels.map((label) => (
                          <span className="chip-sm" key={label}>
                            {label}
                          </span>
                        ))
                      ) : (
                        <span className="muted">Aucun rôle</span>
                      )}
                    </div>
                  </td>
                  <td className="muted">{SCOPE_LABELS[user.scope_level] ?? user.scope_level}</td>
                  <td className="muted">{user.department_names.join(", ") || "—"}</td>
                  <td className="muted">{user.site_names.join(", ") || "—"}</td>
                  <td className="muted">{formatDate(user.last_login_at)}</td>
                  <td>
                    <Badge tone={user.is_active ? "badge-green" : "badge-grey"}>
                      {user.is_active ? "Actif" : "Désactivé"}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {drawer.open && (
        <UserDrawer
          user={drawer.user}
          roles={roles ?? []}
          onClose={() => setDrawer({ open: false, user: null })}
        />
      )}
    </>
  );
}
