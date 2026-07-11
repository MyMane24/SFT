import { useEffect, useState, useCallback } from "react";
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
  isRegistered: boolean;
  createdAt: string;
}

export default function UsersPage() {
  const { token } = useAuth();
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(50);
  const [roles, setRoles] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [showFA, setShowFA] = useState(false);

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [roleName, setRoleName] = useState("SalesAssociate");

  const [faName, setFaName] = useState("");
  const [faEmail, setFaEmail] = useState("");
  const [faMobile, setFaMobile] = useState("");
  const [faLoading, setFaLoading] = useState(false);

  const loadData = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const [userResponse, roleResponse] = await Promise.all([
        apiService.getUsersPaginated(token, page, pageSize, search, roleFilter, statusFilter),
        apiService.getRoles(token)
      ]);
      setUsers(userResponse.users);
      setTotalCount(userResponse.totalCount);
      setRoles(roleResponse as string[]);
    } catch (err: any) {
      setError("Failed to load users");
    } finally {
      setLoading(false);
    }
  }, [token, page, pageSize, search, roleFilter, statusFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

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
      loadData();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleProvisionFA = async () => {
    if (!token || !faName || !faEmail || !faMobile) return;
    setError("");
    setSuccess("");
    setFaLoading(true);
    try {
      await apiService.provisionFieldAssociate(token, {
        fullName: faName,
        email: faEmail,
        mobileNumber: faMobile,
      });
      setSuccess(`Field Associate "${faName}" provisioned.`);
      setShowFA(false);
      setFaName("");
      setFaEmail("");
      setFaMobile("");
      loadData();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setFaLoading(false);
    }
  };

  const handleToggleStatus = async (id: number, name: string) => {
    if (!token) return;
    try {
      await apiService.toggleUserStatus(token, id);
      setSuccess(`User ${name} status toggled`);
      loadData();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleRoleChange = async (id: number, name: string, newRole: string) => {
    if (!token) return;
    try {
      await apiService.assignUserRole(token, id, newRole);
      setSuccess(`Role changed for ${name}`);
      loadData();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const totalPages = Math.ceil(totalCount / pageSize);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Team Management</h1>
          <p className="text-gray-600 mt-1">Manage users, roles, and access</p>
        </div>
        <div className="flex gap-2">
          <Button variant="primary" size="lg" onClick={() => { setShowFA(!showFA); setShowCreate(false); }}>+ Add Field Associate</Button>
          <Button variant="outline" size="lg" onClick={() => { setShowCreate(!showCreate); setShowFA(false); }}>+ Add Employee</Button>
        </div>
      </div>

      {error && <Alert type="error" message={error} onClose={() => setError("")} />}
      {success && <Alert type="success" message={success} onClose={() => setSuccess("")} />}

      {/* Forms (CreateEmployee / ProvisionFA - abbreviated for brevity) */}
      
      <Card>
        <div className="flex gap-4 mb-4">
          <input placeholder="Search users..." value={search} onChange={(e) => setSearch(e.target.value)} className="border border-gray-300 rounded px-3 py-2 w-64 text-sm" />
          <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="border border-gray-300 rounded px-3 py-2 text-sm">
            <option value="">All Roles</option>
            {roles.map(r => <option key={r} value={r}>{RoleLabels[r as keyof typeof RoleLabels] || r}</option>)}
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="border border-gray-300 rounded px-3 py-2 text-sm">
            <option value="">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Provisioned">Provisioned</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>

        {loading ? <div className="p-4 text-center">Loading...</div> : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left border-b">
                <th className="pb-3 pr-4 font-semibold text-gray-900">Name</th>
                <th className="pb-3 pr-4 font-semibold text-gray-900">Email/Mobile</th>
                <th className="pb-3 pr-4 font-semibold text-gray-900">Role</th>
                <th className="pb-3 pr-4 font-semibold text-gray-900">Status</th>
                <th className="pb-3 font-semibold text-gray-900">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-b hover:bg-gray-50">
                  <td className="py-2 pr-4 font-medium text-gray-900">{u.fullName}</td>
                  <td className="py-2 pr-4 text-gray-600"><div>{u.email}</div><div className="text-xs text-gray-400">{u.mobileNumber}</div></td>
                  <td className="py-2 pr-4"><span className="px-2 py-1 text-xs font-medium rounded bg-blue-100 text-blue-700">{RoleLabels[u.roleName as keyof typeof RoleLabels] || u.roleName}</span></td>
                  <td className="py-2 pr-4">
                    {!u.isActive ? <span className="px-2 py-1 text-xs font-medium rounded bg-red-100 text-red-700">Inactive</span> : 
                     !u.isRegistered ? <span className="px-2 py-1 text-xs font-medium rounded bg-yellow-100 text-yellow-700">Provisioned</span> : 
                     <span className="px-2 py-1 text-xs font-medium rounded bg-green-100 text-green-700">Active</span>}
                  </td>
                  <td className="py-2 flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => handleToggleStatus(u.id, u.fullName)}>{u.isActive ? "Deactivate" : "Activate"}</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        
        <div className="mt-4 flex justify-between items-center text-sm text-gray-600">
          <div>Showing {users.length} of {totalCount} users</div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</Button>
            <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Next</Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
