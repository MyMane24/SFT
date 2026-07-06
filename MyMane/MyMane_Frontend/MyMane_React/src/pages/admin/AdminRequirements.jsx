import React, { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import { getAllRequirements, deleteRequirement, toggleRequirementStatus } from "../../services/RequirementService";
import ManeLoader from "../../Modal/ManeLoader";
import ExportMenu from "../../components/admin/ExportMenu";
import "../../styles/AdminRequirements.css";
import { downloadCSV, downloadPDF } from "../../utils/exportUtils";

const AdminRequirements = () => {
  const [requirements, setRequirements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedReq, setSelectedReq] = useState(null);

  const [searchTerm, setSearchTerm] = useState("");
  const [filterDate, setFilterDate] = useState("");
  const [sortOrder, setSortOrder] = useState("newest");

  useEffect(() => {
    fetchRequirements();
  }, []);

  const fetchRequirements = async () => {
    setLoading(true);
    try {
      const data = await getAllRequirements();
      setRequirements(data);
    } catch (error) {
      console.error("Failed to load requirements");
    } finally {
      setLoading(false);
    }
  };

  const handleToggleStatus = async (id) => {
    try {
      setRequirements(prev => prev.map(req =>
        req.id === id ? { ...req, is_Fulfilled: !req.is_Fulfilled } : req
      ));
      await toggleRequirementStatus(id);
    } catch (error) {
      toast.error("Failed to update status");
      fetchRequirements();
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this requirement?")) return;
    try {
      await deleteRequirement(id);
      setRequirements(prev => prev.filter(r => r.id !== id));
    } catch (error) {
      toast.error("Failed to delete");
    }
  };

  const formatArea = (r) => {
    if (r.property_Type === "plot") {
      if (r.plotSize === "other") return `${r.plotLength || "?"} × ${r.plotWidth || "?"}`;
      if (r.plotSize) return r.plotSize;
    }
    if (r.property_Type === "agricultural" && r.agriValue) {
      return `${r.agriValue} ${r.agriUnit || "acres"}`;
    }
    if (r.property_Type === "land") {
      if (r.industrialUse) {
        if (r.landSize && r.landSize !== "other") return r.landSize;
        if (r.landValue) return `${r.landValue} ${r.landUnit || "acres"}`;
      }
      if (r.landValue) return `${r.landValue} ${r.landUnit || "acres"}`;
    }
    if (r.min_Area) return r.min_Area === r.max_Area ? `${r.min_Area} sqft` : `${r.min_Area} - ${r.max_Area} sqft`;
    return "";
  };

  const formatCurrency = (val) => {
    const num = Number(val);
    if (!Number.isFinite(num)) return "₹0";
    return `₹${num.toLocaleString("en-IN")}`;
  };

  const processedData = requirements
    .filter(req => {
      const term = searchTerm.toLowerCase();
      const matchesSearch =
        (req.location?.toLowerCase() || "").includes(term) ||
        (req.contactName?.toLowerCase() || "").includes(term) ||
        (req.property_Type?.toLowerCase() || "").includes(term) ||
        (req.listing_Type?.toLowerCase() || "").includes(term) ||
        (req.bhk?.toLowerCase() || "").includes(term);

      let matchesDate = true;
      if (filterDate) {
        const reqDate = new Date(req.created_At).toISOString().split('T')[0];
        matchesDate = reqDate === filterDate;
      }

      return matchesSearch && matchesDate;
    })
    .sort((a, b) => {
      const dateA = new Date(a.created_At);
      const dateB = new Date(b.created_At);
      return sortOrder === "newest" ? dateB - dateA : dateA - dateB;
    });

  const exportColumns = useMemo(
    () => [
      { header: "ID", accessor: (r) => r.id },
      { header: "Contact Name", accessor: (r) => r.contactName || "Guest" },
      { header: "Contact Phone", accessor: (r) => r.contactPhone || "" },
      { header: "Listing Type", accessor: (r) => r.listing_Type || "" },
      { header: "Property Type", accessor: (r) => r.property_Type || "" },
      { header: "BHK", accessor: (r) => r.bhk || "" },
      { header: "Food", accessor: (r) => r.food_Preference || "" },
      { header: "Floor", accessor: (r) => r.floor_Preference || "" },
      { header: "Loan", accessor: (r) => r.loan_Required || "" },
      { header: "Area", accessor: (r) => formatArea(r) },
      { header: "Location", accessor: (r) => r.location || "" },
      { header: "Min Budget", accessor: (r) => formatCurrency(r.min_Budget) },
      { header: "Max Budget", accessor: (r) => formatCurrency(r.max_Budget) },
      { header: "Description", accessor: (r) => r.description || "No description" },
      {
        header: "Date",
        accessor: (r) =>
          r.created_At ? new Date(r.created_At).toLocaleDateString() : ""
      },
      { header: "Fulfilled", accessor: (r) => (r.is_Fulfilled ? "Yes" : "No") }
    ],
    []
  );

  const handleExport = (type) => {
    const rows = processedData;
    const common = {
      columns: exportColumns,
      rows,
      filename: "admin_requirements"
    };
    if (type === "csv") downloadCSV(common);
    if (type === "pdf") {
      downloadPDF({ ...common, title: "Admin Requirements" });
    }
  };

  if (loading) {
    return (
      <div
        className="section-content admin-requirements"
        style={{ display: "flex", flexDirection: "column", height: "100%" }}
      >
        <ManeLoader />
      </div>
    );
  }

  return (
    <div
      className="section-content admin-requirements"
      style={{ display: "flex", flexDirection: "column", height: "100%" }}
    >
      <div className="req-header">
        <h2>Posted Requirements</h2>

        <div className="req-filters">
          <div className="filter-item">
            <input
              type="text"
              placeholder="Search requirements..."
              className="req-search-input"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="filter-item">
            <input
              type="date"
              className="req-date-input"
              value={filterDate}
              onChange={(e) => setFilterDate(e.target.value)}
              title="Filter by Date"
            />
          </div>

          <div className="filter-item">
            <select
              className="req-sort-select"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
            </select>
          </div>

          <button className="refresh-btn" onClick={fetchRequirements} title="Refresh Data">
            <i className="fa fa-sync-alt"></i> Refresh
          </button>

          <ExportMenu
            onExportCSV={() => handleExport("csv")}
            onExportPDF={() => handleExport("pdf")}
            disabled={processedData.length === 0}
          />
        </div>
      </div>

      <div className="req-table-wrapper">
        <table className="req-table">
          <thead>
            <tr>
              <th width="4%">ID</th>
              <th width="16%">Contact</th>
              <th width="10%">Type</th>
              <th width="13%">Location</th>
              <th width="13%">Budget</th>
              <th width="20%">Description</th>
              <th width="8%">Date</th>
              <th width="16%" className="text-center">Actions</th>
            </tr>
          </thead>
          <tbody>
            {processedData.length === 0 ? (
              <tr><td colSpan="8" className="text-center">No requirements found.</td></tr>
            ) : (
              processedData.map((req) => (
                <tr
                  key={req.id}
                  className={req.is_Fulfilled ? "row-completed" : "row-highlight"}
                >
                  <td>#{req.id}</td>

                  <td>
                    <div className="user-info">
                      <div className="name-row">
                        <span className="user-name">{req.contactName || "Guest"}</span>
                        {req.user_Id ? <span className="user-badge">Reg</span> : <span className="user-badge guest">Guest</span>}
                      </div>
                      <span className="user-phone">{req.contactPhone}</span>
                    </div>
                  </td>

                  <td>
                    <div className="tags-col">
                      <span className="req-tag listing">{req.listing_Type}</span>
                      <span className="req-tag type">{req.property_Type}</span>
                    </div>
                  </td>

                  <td>{req.location}</td>
                  <td>{formatCurrency(req.min_Budget)} - {formatCurrency(req.max_Budget)}</td>

                  <td className="desc-cell" title={req.description}>
                    {req.description || "No description"}
                  </td>

                  <td>{new Date(req.created_At).toLocaleDateString()}</td>

                  <td className="action-cell">
                    <div className="action-buttons-group">
                      <button
                        className="action-icon-btn btn-view"
                        onClick={() => setSelectedReq(req)}
                        title="View Details"
                      >
                        <i className="fa fa-eye"></i>
                      </button>
                      <button
                        className={`action-icon-btn ${req.is_Fulfilled ? 'btn-undo' : 'btn-complete'}`}
                        onClick={() => handleToggleStatus(req.id)}
                        title={req.is_Fulfilled ? "Mark as Open" : "Mark as Complete"}
                      >
                        {req.is_Fulfilled ? <i className="fa fa-undo"></i> : <i className="fa fa-check"></i>}
                      </button>
                      <button
                        className="action-icon-btn btn-delete"
                        onClick={() => handleDelete(req.id)}
                        title="Delete Requirement"
                      >
                        <i className="fa fa-trash"></i>
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {selectedReq && (
        <div className="rm-overlay" onClick={() => setSelectedReq(null)}>
          <div className="rm-content view-modal" onClick={(e) => e.stopPropagation()}>
            <div className="rm-header">
              <h3 className="rm-title">Requirement #{selectedReq.id}</h3>
              <button className="rm-close-btn" onClick={() => setSelectedReq(null)}>&times;</button>
            </div>
            <div className="rm-body">
              <div className="view-grid">
                <div className="view-section">
                  <h4>Contact</h4>
                  <p><strong>Name:</strong> {selectedReq.contactName || "Guest"}</p>
                  <p><strong>Phone:</strong> {selectedReq.contactPhone || "-"}</p>
                  <p><strong>Account:</strong> {selectedReq.user_Id ? "Registered" : "Guest"}</p>
                </div>
                <div className="view-section">
                  <h4>Property</h4>
                  <p><strong>Type:</strong> {selectedReq.property_Type}</p>
                  <p><strong>Listing:</strong> {selectedReq.listing_Type}</p>
                  {selectedReq.bhk && <p><strong>BHK:</strong> {selectedReq.bhk}</p>}
                  {selectedReq.food_Preference && <p><strong>Food:</strong> {selectedReq.food_Preference}</p>}
                  {selectedReq.floor_Preference && <p><strong>Floor:</strong> {selectedReq.floor_Preference}</p>}
                </div>
                <div className="view-section">
                  <h4>Location & Budget</h4>
                  <p><strong>Location:</strong> {selectedReq.location}</p>
                  <p><strong>Budget:</strong> {formatCurrency(selectedReq.min_Budget)} - {formatCurrency(selectedReq.max_Budget)}</p>
                  {selectedReq.loan_Required && <p><strong>Loan:</strong> {selectedReq.loan_Required}</p>}
                  {formatArea(selectedReq) && <p><strong>Area:</strong> {formatArea(selectedReq)}</p>}
                  {selectedReq.industrialUse && <p><strong>Industrial Use:</strong> Yes</p>}
                </div>
                <div className="view-section">
                  <h4>Additional</h4>
                  <p><strong>Status:</strong> {selectedReq.is_Fulfilled ? "Fulfilled" : "Open"}</p>
                  <p><strong>Date:</strong> {new Date(selectedReq.created_At).toLocaleString()}</p>
                  <p><strong>Description:</strong> {selectedReq.description || "No description"}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminRequirements;
