import { useEffect, useState, useCallback, useRef } from "react";
import { useAuth } from "../hooks/useAuth";
import { apiService } from "../services/api";
import { Alert } from "../components/ui/Alert";
import { Button } from "../components/ui/Button";
import { RoleLabels } from "../types";
import {
  Search, ChevronLeft, ChevronRight,
  MoreHorizontal, ToggleRight, ToggleLeft, X, UserPlus, Trash2,
} from "lucide-react";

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

const AVAILABLE_ROLES = ["Founder", "CRS", "Field Executive"];

function StatusBadge({ isActive, isRegistered }: { isActive: boolean; isRegistered: boolean }) {
  if (!isActive) return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-red-50 text-red-700 ring-1 ring-red-600/20">Inactive</span>;
  if (!isRegistered) return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-700 ring-1 ring-amber-600/20">Provisioned</span>;
  return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20">Active</span>;
}

export default function UsersPage() {
  const { token } = useAuth();
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);
  const [roles, setRoles] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [openDropdownId, setOpenDropdownId] = useState<number | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [sortValue, setSortValue] = useState("newest");

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [formRole, setFormRole] = useState("CRS");
  const [createLoading, setCreateLoading] = useState(false);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) setOpenDropdownId(null);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const loadData = useCallback(async (signal?: AbortSignal) => {
    if (!token) return;
    setLoading(true);
    try {
      const [sortBy, sortDir] = sortValue === "newest" ? ["createdAt", "desc"] as const
        : sortValue === "oldest" ? ["createdAt", "asc"] as const
        : sortValue === "name-asc" ? ["fullName", "asc"] as const
        : ["fullName", "desc"] as const;

      const [userResponse, roleResponse] = await Promise.all([
        apiService.getUsersPaginated(token, page, pageSize, search, roleFilter, statusFilter, sortBy, sortDir, { signal }),
        apiService.getRoles(token, { signal })
      ]);
      if (signal?.aborted) return;
      setUsers(userResponse.users);
      setTotalCount(userResponse.totalCount);
      setRoles(roleResponse as string[]);
    } catch (err: any) {
      if (err?.name === "AbortError") return;
      setError(err?.message || "Failed to load users");
    } finally {
      setLoading(false);
    }
  }, [token, page, pageSize, search, roleFilter, statusFilter, sortValue]);

  useEffect(() => {
    const controller = new AbortController();
    loadData(controller.signal);
    return () => controller.abort();
  }, [loadData]);

  const handleCreate = async () => {
    if (!token || !fullName.trim() || !email.trim() || !formRole) return;
    setError(""); setSuccess(""); setCreateLoading(true);
    try {
      await apiService.createUser(token, { fullName: fullName.trim(), email: email.trim(), roleName: formRole });
      setSuccess(`User ${fullName.trim()} created`);
      setShowCreate(false);
      setFullName(""); setEmail(""); setFormRole("CRS");
      loadData();
    } catch (err: any) {
      setError(err?.message || "Failed to create user");
    } finally {
      setCreateLoading(false);
    }
  };

  const handleToggleStatus = async (id: number, name: string) => {
    if (!token) return;
    try {
      await apiService.toggleUserStatus(token, id);
      setSuccess(`User ${name} status toggled`);
      setOpenDropdownId(null);
      loadData();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleDelete = async (id: number, name: string) => {
    if (!token) return;
    if (!window.confirm(`Delete user "${name}"? This action cannot be undone.`)) return;
    try {
      await apiService.deleteUser(token, id);
      setSuccess(`User ${name} deleted`);
      setOpenDropdownId(null);
      loadData();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const totalPages = Math.ceil(totalCount / pageSize);
  const pages: number[] = [];
  for (let i = Math.max(1, page - 2); i <= Math.min(totalPages, page + 2); i++) pages.push(i);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-gray-900">Users</h1>
        <Button variant="primary" onClick={() => setShowCreate(true)} size="sm">
          <UserPlus size={15} /> Add Employee
        </Button>
      </div>

      {(error || success) && (
        <Alert type={error ? "error" : "success"} message={error || success} onClose={() => { setError(""); setSuccess(""); }} />
      )}

      {/* Toolbar: search, filters, sort */}
      <div className="flex flex-wrap items-center gap-3 bg-white rounded-lg border border-gray-200 px-4 py-3 shadow-sm">
        <div className="relative flex-1 min-w-[180px] max-w-xs">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input placeholder="Search name or email..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }}
            className="w-full border border-gray-300 rounded-lg pl-9 pr-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" />
        </div>
        <select value={roleFilter} onChange={e => { setRoleFilter(e.target.value); setPage(1); }}
          className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400">
          <option value="">All Roles</option>
          {roles.map(r => <option key={r} value={r}>{RoleLabels[r as keyof typeof RoleLabels] || r}</option>)}
        </select>
        <select value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(1); }}
          className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400">
          <option value="">All Statuses</option>
          <option value="Active">Active</option>
          <option value="Provisioned">Provisioned</option>
          <option value="Inactive">Inactive</option>
        </select>
        <select value={sortValue} onChange={e => { setSortValue(e.target.value); setPage(1); }}
          className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400">
          <option value="newest">Newest</option>
          <option value="oldest">Oldest</option>
          <option value="name-asc">Name A–Z</option>
          <option value="name-desc">Name Z–A</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-4 space-y-3">
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-gray-200 animate-pulse shrink-0" />
                <div className="flex-1 space-y-1.5">
                  <div className="h-3.5 bg-gray-200 rounded animate-pulse w-1/3" />
                  <div className="h-3 bg-gray-100 rounded animate-pulse w-1/4" />
                </div>
                <div className="h-3 bg-gray-200 rounded animate-pulse w-16" />
                <div className="h-3 bg-gray-200 rounded animate-pulse w-14" />
                <div className="h-3 bg-gray-100 rounded animate-pulse w-20" />
                <div className="h-3 bg-gray-200 rounded animate-pulse w-6" />
              </div>
            ))}
          </div>
        ) : users.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 px-4">
            <div className="w-14 h-14 rounded-full bg-gray-100 flex items-center justify-center mb-4">
              <UserPlus size={24} className="text-gray-400" />
            </div>
            <p className="text-gray-900 font-medium text-sm">No users found</p>
            <p className="text-gray-500 text-xs mt-1">Try adjusting your search or filters</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="sticky top-0 z-10">
                  <tr className="border-b border-gray-200 bg-gray-50">
                    <th className="text-left px-4 py-2.5 font-semibold text-gray-700 text-xs uppercase tracking-wider">Name</th>
                    <th className="text-left px-4 py-2.5 font-semibold text-gray-700 text-xs uppercase tracking-wider">Email</th>
                    <th className="text-left px-4 py-2.5 font-semibold text-gray-700 text-xs uppercase tracking-wider">Phone</th>
                    <th className="text-left px-4 py-2.5 font-semibold text-gray-700 text-xs uppercase tracking-wider">Role</th>
                    <th className="text-left px-4 py-2.5 font-semibold text-gray-700 text-xs uppercase tracking-wider">Status</th>
                    <th className="text-left px-4 py-2.5 font-semibold text-gray-700 text-xs uppercase tracking-wider">Created</th>
                    <th className="w-10 px-4 py-2.5" />
                  </tr>
                </thead>
                <tbody>
                  {users.map(u => (
                    <tr key={u.id} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-full bg-orange-100 flex items-center justify-center text-orange-700 font-semibold text-xs shrink-0">
                            {u.fullName.charAt(0).toUpperCase()}
                          </div>
                          <span className="font-medium text-gray-900 text-sm">{u.fullName}</span>
                        </div>
                      </td>
                      <td className="px-4 py-2.5 text-gray-600 text-xs">{u.email || "—"}</td>
                      <td className="px-4 py-2.5 text-gray-500 text-xs">{u.mobileNumber || "—"}</td>
                      <td className="px-4 py-2.5">
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-50 text-blue-700 ring-1 ring-blue-600/20">
                          {RoleLabels[u.roleName as keyof typeof RoleLabels] || u.roleName}
                        </span>
                      </td>
                      <td className="px-4 py-2.5"><StatusBadge isActive={u.isActive} isRegistered={u.isRegistered} /></td>
                      <td className="px-4 py-2.5 text-gray-400 text-xs whitespace-nowrap">
                        {u.createdAt ? new Date(u.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "—"}
                      </td>
                      <td className="px-4 py-2.5 text-right relative">
                        <div ref={openDropdownId === u.id ? dropdownRef : undefined}>
                          <button onClick={() => setOpenDropdownId(openDropdownId === u.id ? null : u.id)}
                            className="p-1 rounded hover:bg-gray-100 text-gray-400 hover:text-gray-700 transition-colors">
                            <MoreHorizontal size={15} />
                          </button>
                          {openDropdownId === u.id && (
                            <div className="absolute right-0 top-full mt-1 z-20 w-40 bg-white border border-gray-200 rounded-lg shadow-lg py-1">
                              <button onClick={() => handleToggleStatus(u.id, u.fullName)}
                                className="w-full text-left px-3 py-2 text-xs text-gray-700 hover:bg-gray-50 flex items-center gap-2">
                                {u.isActive ? <ToggleRight size={13} className="text-orange-500" /> : <ToggleLeft size={13} className="text-gray-400" />}
                                {u.isActive ? "Deactivate" : "Activate"}
                              </button>
                              <button onClick={() => handleDelete(u.id, u.fullName)}
                                className="w-full text-left px-3 py-2 text-xs text-red-600 hover:bg-red-50 flex items-center gap-2">
                                <Trash2 size={13} />
                                Delete User
                              </button>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex items-center justify-between px-4 py-2.5 border-t border-gray-200 bg-gray-50/50">
              <div className="text-xs text-gray-500">
                Showing <span className="font-medium text-gray-700">{Math.min((page - 1) * pageSize + 1, totalCount)}</span>
                {"–"}
                <span className="font-medium text-gray-700">{Math.min(page * pageSize, totalCount)}</span>
                {" of "}
                <span className="font-medium text-gray-700">{totalCount}</span>
                {" users"}
              </div>
              <div className="flex items-center gap-0.5">
                <button disabled={page === 1} onClick={() => setPage(page - 1)}
                  className="p-1 rounded hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed">
                  <ChevronLeft size={14} className="text-gray-600" />
                </button>
                {pages.map(p => (
                  <button key={p} onClick={() => setPage(p)}
                    className={`min-w-[28px] h-7 rounded text-xs font-medium transition-colors ${p === page ? "bg-orange-500 text-white" : "text-gray-600 hover:bg-gray-100"}`}>
                    {p}
                  </button>
                ))}
                <button disabled={page >= totalPages} onClick={() => setPage(page + 1)}
                  className="p-1 rounded hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed">
                  <ChevronRight size={14} className="text-gray-600" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Create Employee Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={() => setShowCreate(false)}>
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md mx-4 p-5" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-gray-900">Create Employee</h2>
              <button onClick={() => setShowCreate(false)} className="p-1 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-700">
                <X size={18} />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Full Name *</label>
                <input value={fullName} onChange={e => setFullName(e.target.value)} placeholder="John Doe"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Company Email *</label>
                <input value={email} onChange={e => setEmail(e.target.value)} placeholder="employee@mymane.com"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Role *</label>
                <select value={formRole} onChange={e => setFormRole(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400">
                  {AVAILABLE_ROLES.map(r => <option key={r} value={r}>{RoleLabels[r as keyof typeof RoleLabels] || r}</option>)}
                </select>
              </div>
            </div>
            <div className="mt-5 flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setShowCreate(false)} size="sm">Cancel</Button>
              <Button onClick={handleCreate} isLoading={createLoading} size="sm">Create Employee</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
