/** M1 - Administration : organisation, utilisateurs et rôles. */
import { useState } from "react";
import { IconBuilding, IconKey, IconUsers } from "@/components/Icons";
import { Page, PageHeader } from "@/app/Layout";
import { useAuth } from "@/features/auth/auth";
import { OrganisationTab } from "./OrganisationTab";
import { RolesTab } from "./RolesTab";
import { UsersTab } from "./UsersTab";

type Tab = "organisation" | "utilisateurs" | "roles";


export default function Administration() {
  const { can, user } = useAuth();
  const [tab, setTab] = useState<Tab>("organisation");

  const tabs: { key: Tab; label: string; icon: typeof IconBuilding; visible: boolean }[] = [
    { key: "organisation", label: "Organisation", icon: IconBuilding, visible: can("organization.read") },
    { key: "utilisateurs", label: "Utilisateurs", icon: IconUsers, visible: can("user.read") },
    { key: "roles", label: "Rôles & permissions", icon: IconKey, visible: can("role.read") },
  ];
  const visibleTabs = tabs.filter((t) => t.visible);
  const active = visibleTabs.some((t) => t.key === tab) ? tab : visibleTabs[0]?.key;

  return (
    <>
      <PageHeader
        title="Administration"
        subtitle={`${user?.organization.name ?? ""} · sites, départements, utilisateurs et droits`}
      />
      <Page>
        <div className="tabs">
          {visibleTabs.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              className={active === key ? "tab active" : "tab"}
              onClick={() => setTab(key)}
            >
              <Icon size={16} />
              {label}
            </button>
          ))}
        </div>

        {active === "organisation" && <OrganisationTab />}
        {active === "utilisateurs" && <UsersTab />}
        {active === "roles" && <RolesTab />}
      </Page>
    </>
  );
}
