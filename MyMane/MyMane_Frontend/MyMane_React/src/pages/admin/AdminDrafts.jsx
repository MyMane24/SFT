import { useEffect, useMemo, useState } from "react";
import ManeLoader from "../../Modal/ManeLoader";
import DraftViewModal from "../admin/DraftViewModal";
import ExportMenu from "../../components/admin/ExportMenu";
import "../../styles/AdminDrafts.css";
import { downloadCSV, downloadPDF } from "../../utils/exportUtils";

const API_BASE = "/api";

const getOwnerId = (draft, fallbackOwnerId = null) => {
    if (!draft) return fallbackOwnerId ?? null;
    return (
        draft.OwnerId ??
        draft.ownerId ??
        draft.Owner_Id ??
        draft.owner_Id ??
        fallbackOwnerId ??
        null
    );
};

const getOwnerName = (ownerData, ownerIdValue) => {
    if (!ownerData) return ownerIdValue ? `User ${ownerIdValue}` : "Unknown";
    const first =
        ownerData.firstname ??
        ownerData.firstName ??
        ownerData.FirstName ??
        "";
    const last =
        ownerData.lastname ??
        ownerData.lastName ??
        ownerData.LastName ??
        "";
    const name = `${first} ${last}`.trim();
    return name || (ownerIdValue ? `User ${ownerIdValue}` : "Unknown");
};

const enrichDraftOwners = async (list, fallbackOwnerId = null) => {
    const cache = new Map();
    const normalized = list.map((d) => ({
        ...d,
        OwnerId: getOwnerId(d, fallbackOwnerId),
    }));

    return Promise.all(
        normalized.map(async (d) => {
            const id = d.OwnerId;
            if (!id) return d;
            if (cache.has(id)) {
                const cached = await cache.get(id);
                return cached ? { ...d, ownerData: cached } : d;
            }
            const ownerPromise = fetch(`${API_BASE}/Users/${id}`)
                .then((res) => (res.ok ? res.json() : null))
                .catch(() => null);
            cache.set(id, ownerPromise);
            const ownerData = await ownerPromise;
            return ownerData ? { ...d, ownerData } : d;
        })
    );
};

export default function AdminDrafts() {
    const [drafts, setDrafts] = useState([]);
    const [searchTerm, setSearchTerm] = useState("");
    const [filterDate, setFilterDate] = useState("");
    const [stepFilter, setStepFilter] = useState("");
    const [loading, setLoading] = useState(true);
    const [selectedDraft, setSelectedDraft] = useState(null);
    const deleteDraft = async (id) => {
        if (!window.confirm("Delete this draft permanently?")) return;

        await fetch(`${API_BASE}/drafts/${id}`, { method: "DELETE" });
        fetchAllDrafts();
    };

    const viewDraft = async (id) => {
        const res = await fetch(`${API_BASE}/drafts/${id}`);
        const data = await res.json();
        const meta = drafts.find((d) => d.id === id) || {};
        setSelectedDraft({
            ...meta,
            ...data,
            ownerData: meta.ownerData,
            updatedAt: meta.updatedAt ?? data.updatedAt,
            currentStep: data.currentStep ?? meta.currentStep,
            ownerId: data.ownerId ?? meta.OwnerId ?? meta.ownerId ?? meta.owner_Id,
            propertyType: data.propertyTypeName ?? meta.propertyType,
            listingType: data.listingTypeName ?? meta.listingType,
        });
    };

    useEffect(() => {
        fetchAllDrafts();
    }, []);

    const fetchAllDrafts = async () => {
        setLoading(true);
        try {
            const res = await fetch(`${API_BASE}/drafts`);
            const data = await res.json();
            const enriched = await enrichDraftOwners(data);
            setDrafts(enriched);
        } catch (err) {
            console.error("Failed to load drafts", err);
        } finally {
            setLoading(false);
        }
    };
    const stepOptions = ["1", "2", "3", "4", "5"];

    const filteredDrafts = drafts.filter((d) => {
        const term = searchTerm.trim().toLowerCase();
        const ownerIdValue = getOwnerId(d);
        const ownerName = getOwnerName(d.ownerData, ownerIdValue);
        const propertyText = d.propertyType || d.propertyTypeName || "";
        const listingText = d.listingType || d.listingTypeName || "";
        const matchesSearch =
            term === "" ||
            String(ownerIdValue || "").toLowerCase().includes(term) ||
            ownerName.toLowerCase().includes(term) ||
            String(propertyText).toLowerCase().includes(term) ||
            String(listingText).toLowerCase().includes(term);

        let matchesDate = true;
        if (filterDate && d.updatedAt) {
            const draftDate = new Date(d.updatedAt).toISOString().split("T")[0];
            matchesDate = draftDate === filterDate;
        } else if (filterDate && !d.updatedAt) {
            matchesDate = false;
        }

        const stepText = String(d.currentStep ?? "").toLowerCase();
        const normalizedStep = stepText.replace("step", "").trim();
        const matchesStep =
            stepFilter === "" ||
            String(d.currentStep) === stepFilter ||
            normalizedStep === stepFilter;

        return matchesSearch && matchesDate && matchesStep;
    });

    const exportColumns = useMemo(
        () => [
            { header: "#", accessor: (_, index) => index + 1 },
            { header: "Draft ID", accessor: (d) => d.id },
            { header: "Owner ID", accessor: (d) => getOwnerId(d) ?? "" },
            { header: "Owner Name", accessor: (d) => getOwnerName(d.ownerData, getOwnerId(d)) },
            { header: "Property", accessor: (d) => d.propertyType || d.propertyTypeName || "" },
            { header: "Listing", accessor: (d) => d.listingType || d.listingTypeName || "" },
            {
                header: "Current Step",
                accessor: (d) => {
                    const stepValue = String(d.currentStep || "");
                    return stepValue.toLowerCase().includes("step") ? stepValue : `Step ${stepValue}`;
                }
            },
            {
                header: "Last Updated",
                accessor: (d) => (d.updatedAt ? new Date(d.updatedAt).toLocaleDateString() : "")
            }
        ],
        []
    );

    const handleExport = (type) => {
        const rows = filteredDrafts;
        const common = {
            columns: exportColumns,
            rows,
            filename: "admin_drafts"
        };
        if (type === "csv") downloadCSV(common);
        if (type === "pdf") {
            downloadPDF({ ...common, title: "Admin Drafts" });
        }
    };

    if (loading) {
        return (
            <div
                className="section-content admin-drafts"
                style={{ display: "flex", flexDirection: "column", height: "100%" }}
            >
                <ManeLoader />
            </div>
        );
    }



    return (
        <div
            className="section-content admin-drafts"
            style={{ display: "flex", flexDirection: "column", height: "100%" }}
        >
            {selectedDraft && (
                <DraftViewModal
                    draft={selectedDraft}
                    onClose={() => setSelectedDraft(null)}
                />
            )}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <h2>Property Drafts</h2>
                <ExportMenu
                    onExportCSV={() => handleExport("csv")}
                    onExportPDF={() => handleExport("pdf")}
                    disabled={filteredDrafts.length === 0}
                />
            </div>

            {/* Filters */}
            <div className="draft-filters">
                <input
                    type="text"
                    placeholder="Search owner, property, listing..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
                <input
                    type="date"
                    value={filterDate}
                    onChange={(e) => setFilterDate(e.target.value)}
                />
                <select
                    value={stepFilter}
                    onChange={(e) => setStepFilter(e.target.value)}
                >
                    <option value="">All Steps</option>
                    {stepOptions.map((step) => {
                        const stepLabel = String(step);
                        const displayLabel =
                            stepLabel.toLowerCase().includes("step")
                                ? stepLabel
                                : `Step ${stepLabel}`;
                        return (
                            <option key={stepLabel} value={stepLabel}>
                                {displayLabel}
                            </option>
                        );
                    })}
                </select>
                {(searchTerm || filterDate || stepFilter) && (
                    <button
                        className="clear"
                        onClick={() => {
                            setSearchTerm("");
                            setFilterDate("");
                            setStepFilter("");
                        }}
                    >
                        Clear
                    </button>
                )}
            </div>

            {/* Mobile Cards */}
            <div className="draft-cards">
                {loading && (
                    <div className="loading">
                        Loading drafts...
                    </div>
                )}

                {!loading && filteredDrafts.length === 0 && (
                    <div className="empty">
                        No drafts found
                    </div>
                )}

                {!loading &&
                    filteredDrafts.map((d, i) => (
                        <div className="draft-card" key={d.id}>
                            <div className="draft-card-head">
                                <div className="draft-card-title">
                                    Draft #{d.id}
                                </div>
                                <span className="step-badge">
                                    {String(d.currentStep || "").toLowerCase().includes("step")
                                        ? d.currentStep
                                        : `Step ${d.currentStep}`}
                                </span>
                            </div>

                            <div className="draft-card-meta">
                                <span className="capitalize">{d.propertyType}</span>
                                <span className="muted">•</span>
                                <span className="capitalize">{d.listingType}</span>
                            </div>

                            <div className="draft-card-row">
                                <span className="muted">Updated</span>
                                <span>{new Date(d.updatedAt).toLocaleDateString()}</span>
                            </div>

                            <div className="actions">
                                <button className="view" onClick={() => viewDraft(d.id)}>
                                    View
                                </button>
                                <button
                                    className="delete"
                                    onClick={() => deleteDraft(d.id)}
                                >
                                    Delete
                                </button>
                            </div>
                        </div>
                    ))}
            </div>

            {/* Table (Desktop) */}
            <div className="draft-table-wrapper">
                <table className="draft-table">
                    <thead>
                        <tr>
                            <th>#</th>
                            <th>Draft ID</th>
                            <th>Owner</th>
                            <th>Property</th>
                            <th>Listing</th>
                            <th>Current Step</th>
                            <th>Last Updated</th>
                            <th>Actions</th>
                        </tr>
                    </thead>

                    <tbody>
                        {loading && (
                            <tr>
                                <td colSpan="8" className="loading">
                                    Loading drafts...
                                </td>
                            </tr>
                        )}

                        {!loading && filteredDrafts.length === 0 && (
                            <tr>
                                <td colSpan="8" className="empty">
                                    No drafts found
                                </td>
                            </tr>
                        )}

                        {!loading &&
                            filteredDrafts.map((d, i) => {
                                const ownerIdValue = getOwnerId(d);
                                const ownerName = getOwnerName(d.ownerData, ownerIdValue);
                                return (
                                    <tr key={d.id}>
                                        <td>{i + 1}</td>
                                        <td>{d.id}</td>
                                        <td>
                                            <span className="draft-owner-id">
                                                ID: {ownerIdValue ?? "N/A"}
                                            </span>
                                            <span className="draft-owner-name">
                                                {ownerName}
                                            </span>
                                        </td>
                                        <td className="capitalize">{d.propertyType}</td>
                                        <td className="capitalize">{d.listingType}</td>
                                    <td>
                                        <span className="step-badge">
                                            {String(d.currentStep || "").toLowerCase().includes("step")
                                                ? d.currentStep
                                                : `Step ${d.currentStep}`}
                                        </span>
                                    </td>
                                        <td>
                                            {new Date(d.updatedAt).toLocaleDateString()}
                                        </td>
                                        <td className="actions">
                                            <button className="view" onClick={() => viewDraft(d.id)}>
                                                View
                                            </button>
                                            <button
                                                className="delete"
                                                onClick={() => deleteDraft(d.id)}
                                            >
                                                Delete
                                            </button>

                                        </td>
                                    </tr>
                                );
                            })}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
