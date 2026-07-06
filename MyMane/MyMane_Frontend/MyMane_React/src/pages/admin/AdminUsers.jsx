import React, { useEffect, useMemo, useState } from "react";
import "../../styles/AdminUsers.css";
import ManeLoader from "../../Modal/ManeLoader";
import ExportMenu from "../../components/admin/ExportMenu";
import { downloadCSV, downloadPDF } from "../../utils/exportUtils";

const API_BASE = "/api";

const fetchJson = async (url, options = {}) => {
  const res = await fetch(url, { credentials: "include", ...options });
  if (!res.ok) throw new Error("Request failed");
  if (res.status === 204) return null;
  return res.json();
};

const AdminUsers = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const data = await fetchJson(`${API_BASE}/admin/users`);
      setUsers(data);
    } catch (err) {
      console.error("Failed to load users", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const activateUser = async (id) => {
    await fetchJson(`${API_BASE}/admin/users/${id}/activate`, { method: "PUT" });
    loadUsers();
  };

  const deactivateUser = async (id) => {
    await fetchJson(`${API_BASE}/admin/users/${id}/deactivate`, { method: "PUT" });
    loadUsers();
  };

  const changeRole = async (id, role) => {
    await fetchJson(`${API_BASE}/admin/users/${id}/role`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(role)
    });
    loadUsers();
  };

  const exportColumns = useMemo(
    () => [
      { header: "#", accessor: (_, index) => index + 1 },
      { header: "ID", accessor: (u) => u.id },
      { header: "Full Name", accessor: (u) => u.fullName },
      { header: "Phone", accessor: (u) => u.phone },
      { header: "Role", accessor: (u) => u.role },
      { header: "Status", accessor: (u) => u.status },
      { header: "Verified", accessor: (u) => (u.isVerified ? "Yes" : "No") },
      {
        header: "Registered",
        accessor: (u) =>
          u.createdAt ? new Date(u.createdAt).toLocaleDateString() : ""
      }
    ],
    []
  );

  const handleExport = (type) => {
    const rows = users;
    const common = {
      columns: exportColumns,
      rows,
      filename: "admin_users"
    };
    if (type === "csv") downloadCSV(common);
    if (type === "pdf") {
      downloadPDF({ ...common, title: "Admin Users" });
    }
  };

  if (loading) {
    return <div className="section-content"><ManeLoader /></div>;
  }

  return (
    <div
      className="section-content admin-users"
      style={{ display: "flex", flexDirection: "column", height: "100%" }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between"
        }}
      >
        <h2>User Management</h2>
        <ExportMenu
          onExportCSV={() => handleExport("csv")}
          onExportPDF={() => handleExport("pdf")}
          disabled={users.length === 0}
        />
      </div>

      <div className="table-container">
        <table className="admin-table">
          <thead>
            <tr>
              <th>#</th>
              <th>ID</th>
              <th>Full Name</th>
              <th>Phone</th>
              <th>Role</th>
              <th>Status</th>
              <th>Verified</th>
              <th>Registered</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {users.length === 0 ? (
              <tr>
                <td colSpan="9" className="empty-cell">
                  No users found
                </td>
              </tr>
            ) : (
              users.map((u, i) => (
                <tr key={u.id}>
                  <td>{i + 1}</td>
                  <td>{u.id}</td>
                  <td>{u.fullName}</td>
                  <td>{u.phone}</td>

                  <td>
                    <select
                      value={u.role}
                      onChange={(e) => changeRole(u.id, e.target.value)}
                      className="role-select"
                    >
                      <option value="owner">Owner</option>
                      <option value="user">User</option>
                      <option value="admin">Admin</option>
                    </select>
                  </td>

                  <td>
                    <span className={`status ${u.status.toLowerCase()}`}>
                      {u.status}
                    </span>
                  </td>

                  <td>
                    <span className={`verified ${u.isVerified ? 'yes' : 'no'}`}>
                      {u.isVerified ? '✓ Yes' : '✗ No'}
                    </span>
                  </td>

                  <td>
                    {new Date(u.createdAt).toLocaleDateString()}
                  </td>

                  <td>
                    {u.status === "Active" ? (
                      <button
                        className="btn danger"
                        onClick={() => deactivateUser(u.id)}
                      >
                        Deactivate
                      </button>
                    ) : (
                      <button
                        className="btn success"
                        onClick={() => activateUser(u.id)}
                      >
                        Activate
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AdminUsers;
