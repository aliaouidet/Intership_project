import { useState } from "react";
import { errorMessage } from "@/api/client";
import { useCreateDepartment, useCreateSite, useDepartments, useOrganization, useSites } from "@/features/admin/queries";
import { IconPlus } from "@/components/Icons";
import { Card, ErrorState, Loading } from "@/components/ui";
import { useAuth } from "@/features/auth/auth";

export function OrganisationTab() {
  const { can } = useAuth();
  const { data: organization, isLoading } = useOrganization(can("organization.read"));
  const { data: sites } = useSites(can("site.read"));
  const { data: departments } = useDepartments(can("department.read"));

  const createSite = useCreateSite();
  const createDepartment = useCreateDepartment();
  const [siteForm, setSiteForm] = useState({ name: "", code: "", city: "", site_type: "" });
  const [deptForm, setDeptForm] = useState({ name: "", code: "", family: "", site_id: "" });
  const [error, setError] = useState<string | null>(null);

  if (isLoading) return <Loading />;

  return (
    <div className="stack">
      <Card title="Informations de l'entreprise">
        <div className="meta-strip">
          <div className="meta-item">
            <div className="meta-label">Raison sociale</div>
            <div className="meta-value">{organization?.name ?? "—"}</div>
          </div>
          <div className="meta-item">
            <div className="meta-label">Code</div>
            <div className="meta-value">{organization?.code ?? "—"}</div>
          </div>
          <div className="meta-item">
            <div className="meta-label">Secteur</div>
            <div className="meta-value">{organization?.industry ?? "—"}</div>
          </div>
          <div className="meta-item">
            <div className="meta-label">Pays</div>
            <div className="meta-value">{organization?.country ?? "—"}</div>
          </div>
        </div>
        {organization?.description && (
          <p className="muted" style={{ marginBottom: 0, lineHeight: 1.7 }}>
            {organization.description}
          </p>
        )}
      </Card>

      {error && <ErrorState error={new Error(error)} />}

      <div className="grid grid-2-even">
        <Card title="Sites" subtitle={`${sites?.length ?? 0} implantations`}>
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>Site</th>
                  <th>Code</th>
                  <th>Ville</th>
                  <th>Type</th>
                </tr>
              </thead>
              <tbody>
                {sites?.map((site) => (
                  <tr key={site.id}>
                    <td style={{ fontWeight: 500 }}>{site.name}</td>
                    <td className="muted">{site.code}</td>
                    <td className="muted">{site.city ?? "—"}</td>
                    <td className="muted">{site.site_type ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {can("site.manage") && (
            <form
              style={{ marginTop: 18, borderTop: "1px solid var(--border)", paddingTop: 16 }}
              onSubmit={async (event) => {
                event.preventDefault();
                setError(null);
                try {
                  await createSite.mutateAsync(siteForm);
                  setSiteForm({ name: "", code: "", city: "", site_type: "" });
                } catch (e) {
                  setError(errorMessage(e));
                }
              }}
            >
              <div className="form-grid">
                <div className="cell field">
                  <label htmlFor="site-name">Nom du site</label>
                  <input
                    id="site-name"
                    className="input"
                    required
                    value={siteForm.name}
                    onChange={(e) => setSiteForm({ ...siteForm, name: e.target.value })}
                  />
                </div>
                <div className="cell field">
                  <label htmlFor="site-code">Code</label>
                  <input
                    id="site-code"
                    className="input"
                    required
                    value={siteForm.code}
                    onChange={(e) => setSiteForm({ ...siteForm, code: e.target.value.toUpperCase() })}
                  />
                </div>
                <div className="cell field">
                  <label htmlFor="site-city">Ville</label>
                  <input
                    id="site-city"
                    className="input"
                    value={siteForm.city}
                    onChange={(e) => setSiteForm({ ...siteForm, city: e.target.value })}
                  />
                </div>
                <div className="cell field">
                  <label htmlFor="site-type">Type</label>
                  <input
                    id="site-type"
                    className="input"
                    placeholder="Production, R&D, Siège..."
                    value={siteForm.site_type}
                    onChange={(e) => setSiteForm({ ...siteForm, site_type: e.target.value })}
                  />
                </div>
              </div>
              <button type="submit" className="btn btn-primary" disabled={createSite.isPending}>
                <IconPlus size={16} />
                Ajouter le site
              </button>
            </form>
          )}
        </Card>

        <Card title="Départements" subtitle={`${departments?.length ?? 0} départements`}>
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>Département</th>
                  <th>Code</th>
                  <th>Famille</th>
                  <th>Responsable</th>
                </tr>
              </thead>
              <tbody>
                {departments?.map((dept) => (
                  <tr key={dept.id}>
                    <td style={{ fontWeight: 500 }}>{dept.name}</td>
                    <td className="muted">{dept.code}</td>
                    <td className="muted">{dept.family ?? "—"}</td>
                    <td className="muted">{dept.head_name ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {can("department.manage") && (
            <form
              style={{ marginTop: 18, borderTop: "1px solid var(--border)", paddingTop: 16 }}
              onSubmit={async (event) => {
                event.preventDefault();
                setError(null);
                try {
                  await createDepartment.mutateAsync({
                    ...deptForm,
                    site_id: deptForm.site_id ? Number(deptForm.site_id) : null,
                  });
                  setDeptForm({ name: "", code: "", family: "", site_id: "" });
                } catch (e) {
                  setError(errorMessage(e));
                }
              }}
            >
              <div className="form-grid">
                <div className="cell field">
                  <label htmlFor="dept-name">Nom du département</label>
                  <input
                    id="dept-name"
                    className="input"
                    required
                    value={deptForm.name}
                    onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })}
                  />
                </div>
                <div className="cell field">
                  <label htmlFor="dept-code">Code</label>
                  <input
                    id="dept-code"
                    className="input"
                    required
                    value={deptForm.code}
                    onChange={(e) => setDeptForm({ ...deptForm, code: e.target.value.toUpperCase() })}
                  />
                </div>
                <div className="cell field">
                  <label htmlFor="dept-family">Famille métier</label>
                  <input
                    id="dept-family"
                    className="input"
                    placeholder="production, qualite, commercial..."
                    value={deptForm.family}
                    onChange={(e) => setDeptForm({ ...deptForm, family: e.target.value })}
                  />
                </div>
                <div className="cell field">
                  <label htmlFor="dept-site">Site de rattachement</label>
                  <select
                    id="dept-site"
                    className="select"
                    value={deptForm.site_id}
                    onChange={(e) => setDeptForm({ ...deptForm, site_id: e.target.value })}
                  >
                    <option value="">Aucun</option>
                    {sites?.map((site) => (
                      <option key={site.id} value={site.id}>
                        {site.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <button type="submit" className="btn btn-primary" disabled={createDepartment.isPending}>
                <IconPlus size={16} />
                Ajouter le département
              </button>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}
