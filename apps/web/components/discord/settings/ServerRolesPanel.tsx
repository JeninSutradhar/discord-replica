"use client";

import { useEffect, useState } from "react";
import { Permission } from "@/lib/permissions/bits";

type Role = {
  id: string;
  name: string;
  permissions: string;
  is_everyone: boolean;
  color: number;
  position: number;
};

const EDITABLE_BITS: { bit: number; label: string }[] = [
  { bit: Permission.VIEW_CHANNEL, label: "View Channel" },
  { bit: Permission.SEND_MESSAGES, label: "Send Messages" },
  { bit: Permission.ADD_REACTIONS, label: "Add Reactions" },
  { bit: Permission.MANAGE_MESSAGES, label: "Manage Messages" },
  { bit: Permission.KICK_MEMBERS, label: "Kick Members" },
  { bit: Permission.BAN_MEMBERS, label: "Ban Members" },
  { bit: Permission.MANAGE_ROLES, label: "Manage Roles" },
  { bit: Permission.MANAGE_SERVER, label: "Manage Server" },
  { bit: Permission.VIEW_AUDIT_LOG, label: "View Audit Log" },
  { bit: Permission.CREATE_INSTANT_INVITE, label: "Create Invite" },
];

function hasBit(perms: number, bit: number) {
  if (perms === -1) return true;
  return (perms & (1 << bit)) !== 0;
}

function toggleBit(perms: number, bit: number, on: boolean) {
  if (on) return perms | (1 << bit);
  return perms & ~(1 << bit);
}

export function ServerRolesPanel({ serverId }: { serverId: string }) {
  const [roles, setRoles] = useState<Role[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [perms, setPerms] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [newName, setNewName] = useState("");

  const load = async () => {
    const res = await fetch(`/api/v1/servers/${serverId}/roles`);
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(json.error?.message ?? "Failed to load roles");
      return;
    }
    setRoles(json.data as Role[]);
  };

  useEffect(() => {
    void load();
  }, [serverId]);

  useEffect(() => {
    const role = roles.find((r) => r.id === selected);
    if (!role) return;
    setName(role.name);
    setPerms(Number(role.permissions) || 0);
  }, [selected, roles]);

  const createRole = async () => {
    setError(null);
    const res = await fetch(`/api/v1/servers/${serverId}/roles`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newName.trim() || "new role", permissions: "0" }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(json.error?.message ?? "Create failed");
      return;
    }
    setNewName("");
    setMessage("Role created");
    await load();
    setSelected(json.data.id);
  };

  const saveRole = async () => {
    if (!selected) return;
    setError(null);
    setMessage(null);
    const res = await fetch(`/api/v1/servers/${serverId}/roles/${selected}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, permissions: String(perms) }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(json.error?.message ?? "Save failed");
      return;
    }
    setMessage("Role saved");
    await load();
  };

  const deleteRole = async () => {
    if (!selected) return;
    const res = await fetch(`/api/v1/servers/${serverId}/roles/${selected}`, { method: "DELETE" });
    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      setError(json.error?.message ?? "Delete failed");
      return;
    }
    setSelected(null);
    setMessage("Role deleted");
    await load();
  };

  return (
    <div className="space-y-4">
      <h2 className="text-[20px] font-bold text-dc-header">Roles</h2>
      {error ? <p className="text-[14px] text-dc-red">{error}</p> : null}
      {message ? <p className="text-[14px] text-dc-green">{message}</p> : null}
      <div className="flex gap-6">
        <div className="w-56 shrink-0 space-y-1">
          {roles.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setSelected(r.id)}
              className={`block w-full rounded-[4px] px-2 py-1.5 text-left text-[14px] ${
                selected === r.id ? "bg-dc-modifier-selected text-dc-header" : "hover:bg-dc-modifier-hover"
              }`}
            >
              {r.is_everyone ? "@everyone" : r.name}
            </button>
          ))}
          <div className="flex gap-1 pt-2">
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="New role"
              className="h-8 flex-1 rounded bg-dc-input px-2 text-[13px] outline-none"
            />
            <button
              type="button"
              onClick={() => void createRole()}
              className="h-8 rounded bg-dc-blurple px-2 text-[12px] text-white"
            >
              Add
            </button>
          </div>
        </div>
        {selected ? (
          <div className="min-w-0 flex-1 space-y-3">
            <label className="block text-[12px] font-bold text-dc-muted uppercase">
              Name
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={roles.find((r) => r.id === selected)?.is_everyone}
                className="mt-1 h-9 w-full rounded bg-dc-input px-3 outline-none"
              />
            </label>
            <p className="text-[12px] font-bold text-dc-muted uppercase">Permissions</p>
            <div className="space-y-1">
              {EDITABLE_BITS.map(({ bit, label }) => (
                <label key={bit} className="flex items-center gap-2 text-[14px]">
                  <input
                    type="checkbox"
                    checked={hasBit(perms, bit)}
                    onChange={(e) => setPerms(toggleBit(perms, bit, e.target.checked))}
                  />
                  {label}
                </label>
              ))}
            </div>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => void saveRole()}
                className="h-9 rounded bg-dc-blurple px-4 text-[14px] text-white"
              >
                Save Changes
              </button>
              {!roles.find((r) => r.id === selected)?.is_everyone ? (
                <button
                  type="button"
                  onClick={() => void deleteRole()}
                  className="h-9 rounded px-4 text-[14px] text-dc-red hover:bg-dc-modifier-hover"
                >
                  Delete
                </button>
              ) : null}
            </div>
          </div>
        ) : (
          <p className="text-dc-muted">Select a role to edit permissions.</p>
        )}
      </div>
      <RoleAssignSection serverId={serverId} roles={roles.filter((r) => !r.is_everyone)} />
    </div>
  );
}

function RoleAssignSection({
  serverId,
  roles,
}: {
  serverId: string;
  roles: Role[];
}) {
  const [members, setMembers] = useState<
    { user: { id: string; username: string; display_name: string }; roles: string[] }[]
  >([]);
  const [memberId, setMemberId] = useState("");
  const [selectedRoles, setSelectedRoles] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      const res = await fetch(`/api/v1/servers/${serverId}/members`);
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        const list = (json.data ?? []) as typeof members;
        setMembers(list);
        if (list[0]) {
          setMemberId(list[0].user.id);
          setSelectedRoles(list[0].roles ?? []);
        }
      }
    })();
  }, [serverId]);

  useEffect(() => {
    const m = members.find((x) => x.user.id === memberId);
    setSelectedRoles(m?.roles ?? []);
  }, [memberId, members]);

  const save = async () => {
    if (!memberId) return;
    setError(null);
    setOk(null);
    const res = await fetch(`/api/v1/servers/${serverId}/members/${memberId}/roles`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role_ids: selectedRoles }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(json.error?.message ?? "Assign failed");
      return;
    }
    setOk("Roles updated");
    setMembers((prev) =>
      prev.map((m) => (m.user.id === memberId ? { ...m, roles: selectedRoles } : m)),
    );
  };

  if (!roles.length) return null;

  return (
    <div className="border-t border-dc-divider pt-4">
      <h3 className="mb-2 text-[12px] font-bold text-dc-muted uppercase">Assign Roles</h3>
      {error ? <p className="mb-2 text-[13px] text-dc-red">{error}</p> : null}
      {ok ? <p className="mb-2 text-[13px] text-dc-green">{ok}</p> : null}
      <select
        value={memberId}
        onChange={(e) => setMemberId(e.target.value)}
        className="mb-2 h-9 w-full max-w-sm rounded bg-dc-input px-2 text-[14px]"
      >
        {members.map((m) => (
          <option key={m.user.id} value={m.user.id}>
            {m.user.display_name} (@{m.user.username})
          </option>
        ))}
      </select>
      <div className="mb-2 space-y-1">
        {roles.map((r) => (
          <label key={r.id} className="flex items-center gap-2 text-[14px]">
            <input
              type="checkbox"
              checked={selectedRoles.includes(r.id)}
              onChange={(e) => {
                setSelectedRoles((prev) =>
                  e.target.checked ? [...prev, r.id] : prev.filter((id) => id !== r.id),
                );
              }}
            />
            {r.name}
          </label>
        ))}
      </div>
      <button
        type="button"
        onClick={() => void save()}
        className="h-8 rounded bg-dc-blurple px-3 text-[13px] text-white"
      >
        Update Member Roles
      </button>
    </div>
  );
}
