import { useEffect, useState } from "react";
import { useAuth } from "../hooks/useAuth";
import { apiService } from "../services/api";
import { Card } from "../components/ui/Card";
import { Alert } from "../components/ui/Alert";
import { Button } from "../components/ui/Button";
import { RoleLabels } from "../types";

interface UserRecord {
  id: number;
  fullName: string;
  mobileNumber: string;
  email: string | null;
  roleName: string;
  isActive: boolean;
  createdAt: string;
}

export default function UsersPage() {
  const { token } = useAuth();
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [roles, setRoles] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showCreate, setShowCreate] = useState(false);

  const [roleFilter, setRoleFilter] = useState("");

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [roleName, setRoleName] = useState("SalesAssociate");

  const filteredUsers = roleFilter
    ? users.filter((u) => u.roleName === roleFilter)
    : users;

  useEffect(() => {
    if (!token) return;
    Promise.all([apiService.getUsers(token), apiService.getRoles(token)])
      .then(([u, r]) => {
        setUsers(u as UserRecord[]);
        setRoles(r as string[]);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [token]);

  const handleCreate = async () => {
    if (!token || !fullName || !email || !roleName) return;
    setError("");
    setSuccess("");
    try {
      await apiService.createUser(token, {
        fullName,
        email,
        roleName,
      });
      setSuccess(`User ${fullName} created`);
      setShowCreate(false);
      setFullName("");
      setEmail("");
      setRoleName("SalesAssociate");
      const u = await apiService.getUsers(token);
      setUsers(u as UserRecord[]);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const [editingRole, setEditingRole] = useState<number | null>(null);
  const [newRole, setNewRole] = useState("");

  const handleToggleStatus = async (id: number, name: string) => {
    if (!token) return;
    try {
      await apiService.toggleUserStatus(token, id);
      setSuccess(`User ${name} status toggled`);
      const u = await apiService.getUsers(token);
      setUsers(u as UserRecord[]);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleRoleChange = async (id: number, name: string) => {
    if (!token || !newRole) return;
    try {
      await apiService.assignUserRole(token, id, newRole);
      setSuccess(
        `Role changed to ${RoleLabels[newRole as keyof typeof RoleLabels] || newRole} for ${name}`,
      );
      setEditingRole(null);
      setNewRole("");
      const u = await apiService.getUsers(token);
      setUsers(u as UserRecord[]);
    } catch (err: any) {
      setError(err.message);
    }
  };

  if (loading) return <div className="p-6 text-gray-500">Loading...</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Team Management</h1>
          <p className="text-gray-600 mt-1">Manage users, roles, and access</p>
        </div>
        <Button
          variant="primary"
          size="lg"
          onClick={() => setShowCreate(!showCreate)}
        >
          + Add Employee
        </Button>
      </div>

      {error && (
        <Alert type="error" message={error} onClose={() => setError("")} />
      )}
      {success && (
        <Alert
          type="success"
          message={success}
          onClose={() => setSuccess("")}
        />
      )}

      {showCreate && (
        <Card title="Create Employee">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Full Name *
              </label>
              <input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="border border-gray-300 rounded px-3 py-2 w-full"
                placeholder="John Doe"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Company Email *
              </label>
              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="border border-gray-300 rounded px-3 py-2 w-full"
                placeholder="employee@mymane.com"
              />
            </div>
            {/* <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Password *
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="border border-gray-300 rounded px-3 py-2 w-full"
                placeholder="••••••••"
              />
            </div> */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Role *
              </label>
              <select
                value={roleName}
                onChange={(e) => setRoleName(e.target.value)}
                className="border border-gray-300 rounded px-3 py-2 w-full"
              >
                {roles.map((r) => (
                  <option key={r} value={r}>
                    {RoleLabels[r as keyof typeof RoleLabels] || r}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="mt-4">
            <Button onClick={handleCreate} isLoading={loading}>
              Create Employee
            </Button>
          </div>
        </Card>
      )}

      <div className="overflow-x-auto">
        <div className="mb-4 flex gap-2 items-center">
          <label className="text-sm font-medium text-gray-700">
            Filter by role:
          </label>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="border border-gray-300 rounded px-3 py-1.5 text-sm"
          >
            <option value="">All Roles</option>
            {roles.map((r) => (
              <option key={r} value={r}>
                {RoleLabels[r as keyof typeof RoleLabels] || r}
              </option>
            ))}
          </select>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left border-b">
              <th className="pb-3 pr-4 font-semibold text-gray-900">Name</th>
              <th className="pb-3 pr-4 font-semibold text-gray-900">Mobile</th>
              <th className="pb-3 pr-4 font-semibold text-gray-900">Role</th>
              <th className="pb-3 pr-4 font-semibold text-gray-900">Status</th>
              <th className="pb-3 pr-4 font-semibold text-gray-900">Created</th>
              <th className="pb-3 font-semibold text-gray-900">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredUsers.length === 0 && (
              <tr>
                <td colSpan={6} className="py-4 text-gray-500">
                  No users found.
                </td>
              </tr>
            )}
            {filteredUsers.map((u) => (
              <tr key={u.id} className="border-b hover:bg-gray-50">
                <td className="py-3 pr-4 font-medium text-gray-900">
                  {u.fullName}
                </td>
                <td className="py-3 pr-4 text-gray-600">{u.mobileNumber}</td>
                <td className="py-3 pr-4">
                  <span className="px-2 py-1 text-xs font-medium rounded bg-blue-100 text-blue-700">
                    {RoleLabels[u.roleName as keyof typeof RoleLabels] ||
                      u.roleName}
                  </span>
                </td>
                <td className="py-3 pr-4">
                  <span
                    className={`px-2 py-1 text-xs font-medium rounded ${u.isActive ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}
                  >
                    {u.isActive ? "Active" : "Inactive"}
                  </span>
                </td>
                <td className="py-3 pr-4 text-gray-500">
                  {new Date(u.createdAt).toLocaleDateString()}
                </td>
                <td className="py-3 flex gap-2 items-center">
                  {editingRole === u.id ? (
                    <div className="flex gap-1 items-center">
                      <select
                        value={newRole}
                        onChange={(e) => setNewRole(e.target.value)}
                        className="border border-gray-300 rounded px-2 py-1 text-xs"
                      >
                        {roles.map((r) => (
                          <option key={r} value={r}>
                            {RoleLabels[r as keyof typeof RoleLabels] || r}
                          </option>
                        ))}
                      </select>
                      <button
                        onClick={() => handleRoleChange(u.id, u.fullName)}
                        className="text-xs text-green-600 hover:text-green-800 font-medium"
                      >
                        Save
                      </button>
                      <button
                        onClick={() => {
                          setEditingRole(null);
                          setNewRole("");
                        }}
                        className="text-xs text-gray-500 hover:text-gray-700"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <span
                      className="text-xs text-blue-600 hover:text-blue-800 cursor-pointer font-medium"
                      onClick={() => {
                        setEditingRole(u.id);
                        setNewRole(u.roleName);
                      }}
                    >
                      Change Role
                    </span>
                  )}
                  <Button
                    onClick={() => handleToggleStatus(u.id, u.fullName)}
                    variant="outline"
                    size="sm"
                  >
                    {u.isActive ? "Deactivate" : "Activate"}
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
