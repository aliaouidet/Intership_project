import { useMemo, useState } from "react";
import { errorMessage } from "@/api/client";
import { useCreateRole, usePermissionCatalog, useRoleTemplates, useRoles } from "@/features/admin/queries";
import { IconCheck, IconLock, IconPlus } from "@/components/Icons";
import { Badge, Card, ErrorState, Loading } from "@/components/ui";
import { useAuth } from "@/features/auth/auth";
import { SCOPE_LABELS } from "./scope";

function RoleDrawer({ onClose }: { onClose: () => void }) {
  const { can } = useAuth();
  const { data: catalog } = usePermissionCatalog(can("role.read"));
  const createRole = useCreateRole();
  const [form, setForm] = useState({
    code: "",
    label: "",
    description: "",
    scope_level: "organization",
    permission_codes: [] as string[],
  });
  const [error, setError] = useState<string | null>(null);

  const groups = useMemo(() => {
    const out = new Map<string, { code: string; label: string }[]>();
    (catalog ?? []).forEach((permission) => {
      const group = permission.group ?? "Autres";
      if (!out.has(group)) out.set(group, []);
      out.get(group)!.push({ code: permission.code, label: permission.label });
    });
    return [...out.entries()];
  }, [catalog]);

  return (
    <>
      <div className="drawer-backdrop" onClick={onClose} />
      <form
        className="drawer"
        onSubmit={async (event) => {
          event.preventDefault();
          setError(null);
          try {
            await createRole.mutateAsync(form);
            onClose();
          } catch (e) {
            setError(errorMessage(e));
          }
        }}
      >
        <div className="drawer-head">
          <div>
            <div className="card-title">Nouveau rôle</div>
            <div className="card-sub">
              Composé à partir des permissions ouvertes à votre organisation.
            </div>
          </div>
        </div>

        <div className="drawer-body">
          {error && <ErrorState error={new Error(error)} />}

          <div className="form-grid">
            <div className="cell field">
              <label htmlFor="r-code">Code technique</label>
              <input
                id="r-code"
                className="input"
                required
                pattern="[a-z0-9_]+"
                placeholder="referent_qualite"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value.toLowerCase() })}
              />
              <span className="help">Minuscules, chiffres et tirets bas uniquement.</span>
            </div>
            <div className="cell field">
              <label htmlFor="r-label">Libellé</label>
              <input
                id="r-label"
                className="input"
                required
                value={form.label}
                onChange={(e) => setForm({ ...form, label: e.target.value })}
              />
            </div>
            <div className="cell field">
              <label htmlFor="r-scope">Périmètre</label>
              <select
                id="r-scope"
                className="select"
                value={form.scope_level}
                onChange={(e) => setForm({ ...form, scope_level: e.target.value })}
              >
                <option value="organization">Organisation</option>
                <option value="site">Site</option>
                <option value="department">Département</option>
                <option value="own">Contributions personnelles</option>
              </select>
            </div>
            <div className="cell wide field">
              <label htmlFor="r-desc">Description</label>
              <textarea
                id="r-desc"
                className="textarea"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>
          </div>

          <h3 className="section-title">
            Permissions ({form.permission_codes.length} sélectionnées)
          </h3>
          <div className="perm-groups">
            {groups.map(([group, permissions]) => (
              <div key={group}>
                <div className="perm-group-title">{group}</div>
                {permissions.map((permission) => {
                  const locked = permission.code === "platform.admin";
                  return (
                    <label
                      key={permission.code}
                      className={locked ? "perm-check locked" : "perm-check"}
                      title={locked ? "Permission réservée à la plateforme Medicacom" : permission.label}
                    >
                      <input
                        type="checkbox"
                        disabled={locked}
                        checked={form.permission_codes.includes(permission.code)}
                        onChange={() =>
                          setForm((prev) => ({
                            ...prev,
                            permission_codes: prev.permission_codes.includes(permission.code)
                              ? prev.permission_codes.filter((c) => c !== permission.code)
                              : [...prev.permission_codes, permission.code],
                          }))
                        }
                      />
                      <span>
                        <code style={{ fontSize: 11.5 }}>{permission.code}</code>
                        {locked && <IconLock size={12} style={{ marginLeft: 6, verticalAlign: -1 }} />}
                      </span>
                    </label>
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        <div className="drawer-foot">
          <button type="button" className="btn" onClick={onClose}>
            Annuler
          </button>
          <button type="submit" className="btn btn-primary" disabled={createRole.isPending}>
            <IconCheck size={16} />
            {createRole.isPending ? "Création..." : "Créer le rôle"}
          </button>
        </div>
      </form>
    </>
  );
}

export function RolesTab() {
  const { can } = useAuth();
  const { data: roles, isLoading, error } = useRoles(can("role.read"));
  const { data: templates } = useRoleTemplates(can("role.read"));
  const [drawer, setDrawer] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);

  if (isLoading) return <Loading />;
  if (error) return <ErrorState error={error} />;

  const describe = (code: string) => templates?.find((t) => t.code === code)?.description;

  return (
    <>
      <Card
        title="Rôles et permissions"
        subtitle="Les rôles fournis par la plateforme ne sont pas modifiables ; créez un rôle personnalisé pour ajuster les droits."
        action={
          can("role.manage") ? (
            <button type="button" className="btn btn-primary" onClick={() => setDrawer(true)}>
              <IconPlus size={16} />
              Créer un rôle
            </button>
          ) : undefined
        }
      >
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>Rôle</th>
                <th>Périmètre</th>
                <th>Permissions</th>
                <th>Utilisateurs</th>
                <th>Nature</th>
              </tr>
            </thead>
            <tbody>
              {roles?.map((role) => (
                <>
                  <tr
                    key={role.code}
                    className="clickable"
                    onClick={() => setExpanded(expanded === role.code ? null : role.code)}
                  >
                    <td style={{ fontWeight: 500 }}>
                      {role.label}
                      <div className="muted" style={{ fontSize: 12.5 }}>
                        {describe(role.code) ?? role.description ?? role.code}
                      </div>
                    </td>
                    <td className="muted">{SCOPE_LABELS[role.scope_level] ?? role.scope_level}</td>
                    <td className="num">{role.permission_codes.length}</td>
                    <td className="muted">{role.user_count}</td>
                    <td>
                      {role.is_platform ? (
                        <Badge tone="badge-amber">Plateforme</Badge>
                      ) : role.is_system ? (
                        <Badge tone="badge-grey">Système</Badge>
                      ) : (
                        <Badge tone="badge-teal">Personnalisé</Badge>
                      )}
                    </td>
                  </tr>
                  {expanded === role.code && (
                    <tr key={`${role.code}-detail`}>
                      <td colSpan={5} style={{ background: "#fbfdfc" }}>
                        <div className="chips">
                          {role.permission_codes.map((code) => (
                            <span className="chip-sm" key={code}>
                              {code}
                            </span>
                          ))}
                        </div>
                      </td>
                    </tr>
                  )}
                </>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {drawer && <RoleDrawer onClose={() => setDrawer(false)} />}
    </>
  );
}
