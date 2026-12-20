"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Search,
  Plus,
  RefreshCw,
  FileText,
  ChevronLeft,
  ChevronRight,
  X,
  SlidersHorizontal,
} from "lucide-react";

import { getApplications, createApplication } from "../lib/api";
import { useAuth } from "../components/auth-provider";

import type {
  Application,
  ApplicationStatus,
  ApplicationType,
} from "../lib/types";

import Link from "next/link";

const PAGE_SIZE = 8;

const statusLabels: Record<ApplicationStatus, string> = {
  RECEIVED: "Received",
  INITIAL_REVIEW: "Initial Review",
  DOCUMENT_REVIEW: "Document Review",
  FINAL_REVIEW: "Final Review",
  RETURNED: "Returned",
  APPROVED: "Approved",
  REJECTED: "Rejected",
};

const typeLabels: Record<ApplicationType, string> = {
  NEW_RATION_CARD: "New Ration Card",
  NAME_CORRECTION: "Name Correction",
  ADD_MEMBER: "Add Family Member",
  REMOVE_MEMBER: "Remove Family Member",
  ADDRESS_CHANGE: "Address Change",
  DUPLICATE_CARD: "Duplicate Card",
};

function statusClass(status: ApplicationStatus) {
  const classes: Record<ApplicationStatus, string> = {
    RECEIVED: "status-blue",
    INITIAL_REVIEW: "status-blue",
    DOCUMENT_REVIEW: "status-amber",
    FINAL_REVIEW: "status-purple",
    RETURNED: "status-red",
    APPROVED: "status-green",
    REJECTED: "status-red",
  };

  return classes[status];
}

export default function ApplicationsPage() {
  const { user } = useAuth();

  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [page, setPage] = useState(1);
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState("");

  const canCreate =
    user?.roles?.includes("administrator") ||
    user?.roles?.includes("scrutiny_officer");

  const [form, setForm] = useState({
    application_number: "",
    applicant_name: "",
    application_type: "NEW_RATION_CARD" as ApplicationType,
    district: "",
    taluka: "",
    village: "",
  });

  async function loadApplications() {
    setLoading(true);
    setError("");

    try {
      const data = await getApplications();
      setApplications(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load applications.",
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadApplications();
  }, []);

  const filteredApplications = useMemo(() => {
    const query = search.trim().toLowerCase();

    return applications.filter((app) => {
      const matchesSearch =
        !query ||
        app.application_number.toLowerCase().includes(query) ||
        app.applicant_name.toLowerCase().includes(query) ||
        app.district.toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === "ALL" || app.status === statusFilter;

      const matchesType =
        typeFilter === "ALL" || app.application_type === typeFilter;

      return matchesSearch && matchesStatus && matchesType;
    });
  }, [applications, search, statusFilter, typeFilter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredApplications.length / PAGE_SIZE),
  );

  const paginatedApplications = filteredApplications.slice(
    (page - 1) * PAGE_SIZE,
    page * PAGE_SIZE,
  );

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter, typeFilter]);

  async function handleCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCreating(true);
    setCreateError("");

    try {
      const created = await createApplication(form);

      setApplications((current) => [created, ...current]);
      setShowCreate(false);
      setForm({
        application_number: "",
        applicant_name: "",
        application_type: "NEW_RATION_CARD",
        district: "",
        taluka: "",
        village: "",
      });
      setSearch("");
      setStatusFilter("ALL");
      setTypeFilter("ALL");
      setPage(1);
    } catch (err) {
      setCreateError(
        err instanceof Error
          ? err.message
          : "Unable to create application.",
      );
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="applications-page">
      <section className="applications-heading">
        <div>
          <div className="eyebrow">APPLICATION MANAGEMENT</div>
          <h1>Applications</h1>
          <p>
            View, search and manage ration card applications across
            review stages.
          </p>
        </div>

        <div className="application-heading-actions">
          <button
            className="secondary-button"
            onClick={loadApplications}
            disabled={loading}
          >
            <RefreshCw size={15} />
            Refresh
          </button>

          {canCreate && (
            <button
              className="primary-button"
              onClick={() => setShowCreate(true)}
            >
              <Plus size={17} />
              New Application
            </button>
          )}
        </div>
      </section>

      <section className="application-summary">
        <div>
          <span>Total loaded</span>
          <strong>{applications.length}</strong>
        </div>
        <div>
          <span>Under review</span>
          <strong>
            {
              applications.filter((app) =>
                ["INITIAL_REVIEW", "DOCUMENT_REVIEW", "FINAL_REVIEW"].includes(
                  app.status,
                ),
              ).length
            }
          </strong>
        </div>
        <div>
          <span>Returned</span>
          <strong>
            {applications.filter((app) => app.status === "RETURNED").length}
          </strong>
        </div>
        <div>
          <span>Completed</span>
          <strong>
            {
              applications.filter((app) =>
                ["APPROVED", "REJECTED"].includes(app.status),
              ).length
            }
          </strong>
        </div>
      </section>

      <section className="panel application-list-panel">
        <div className="application-toolbar">
          <div className="application-search">
            <Search size={17} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search application number, applicant or district..."
            />
          </div>

          <div className="filter-control">
            <SlidersHorizontal size={16} />
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              aria-label="Filter by status"
            >
              <option value="ALL">All statuses</option>
              {Object.entries(statusLabels).map(([value, label]) => (
                <option value={value} key={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-control">
            <FileText size={16} />
            <select
              value={typeFilter}
              onChange={(event) => setTypeFilter(event.target.value)}
              aria-label="Filter by application type"
            >
              <option value="ALL">All types</option>
              {Object.entries(typeLabels).map(([value, label]) => (
                <option value={value} key={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {error && (
          <div className="application-error">
            <strong>Unable to load applications.</strong>
            <span>{error}</span>
            <button onClick={loadApplications}>Try again</button>
          </div>
        )}

        {loading ? (
          <div className="application-state">
            <div className="loading-spinner" />
            <p>Loading applications...</p>
          </div>
        ) : !error && paginatedApplications.length === 0 ? (
          <div className="application-state">
            <FileText size={30} />
            <strong>No applications found</strong>
            <p>Try changing your search or filters.</p>
          </div>
        ) : !error ? (
          <>
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>APPLICATION</th>
                    <th>APPLICANT</th>
                    <th>APPLICATION TYPE</th>
                    <th>LOCATION</th>
                    <th>SUBMITTED</th>
                    <th>STATUS</th>
                  </tr>
                </thead>

                <tbody>
                  {paginatedApplications.map((app) => (
                    <tr
                      key={app.id}
                      className="clickable-application-row"
                      onClick={() => window.location.assign(`/applications/${app.id}`)}
                    >
                      <td>
                        <strong className="application-id">
                          {app.application_number}
                        </strong>
                        <span className="table-subtitle">
                          ID: {app.id}
                        </span>
                      </td>

                      <td className="applicant-name">
                        {app.applicant_name}
                      </td>

                      <td>{typeLabels[app.application_type]}</td>

                      <td>
                        {app.district}, {app.taluka}
                      </td>

                      <td>
                        {new Date(app.created_at).toLocaleDateString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </td>

                      <td>
                        <span
                          className={`status-badge ${statusClass(app.status)}`}
                        >
                          {statusLabels[app.status]}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="application-pagination">
              <span>
                Showing{" "}
                {filteredApplications.length === 0
                  ? 0
                  : (page - 1) * PAGE_SIZE + 1}
                –{Math.min(page * PAGE_SIZE, filteredApplications.length)} of{" "}
                {filteredApplications.length} applications
              </span>

              <div>
                <button
                  className="pagination-button"
                  onClick={() => setPage((current) => current - 1)}
                  disabled={page === 1}
                  aria-label="Previous page"
                >
                  <ChevronLeft size={17} />
                </button>

                <span className="pagination-current">
                  {page} / {totalPages}
                </span>

                <button
                  className="pagination-button"
                  onClick={() => setPage((current) => current + 1)}
                  disabled={page >= totalPages}
                  aria-label="Next page"
                >
                  <ChevronRight size={17} />
                </button>
              </div>
            </div>
          </>
        ) : null}
      </section>

      {showCreate && (
        <div
          className="modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setShowCreate(false);
              setCreateError("");
            }
          }}
        >
          <div className="create-modal">
            <div className="modal-heading">
              <div>
                <span className="eyebrow">APPLICATION INTAKE</span>
                <h2>Create New Application</h2>
                <p>Enter the applicant's basic details.</p>
              </div>

              <button
                className="modal-close"
                onClick={() => {
                  setShowCreate(false);
                  setCreateError("");
                }}
                aria-label="Close"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={handleCreate}>
              <div className="form-field">
                <label>Application Number</label>
                <input
                  required
                  value={form.application_number}
                  onChange={(event) =>
                    setForm({ ...form, application_number: event.target.value })
                  }
                  placeholder="RM-DEMO-2026-005"
                />
              </div>

              <div className="form-field">
                <label>Applicant Name</label>
                <input
                  required
                  value={form.applicant_name}
                  onChange={(event) =>
                    setForm({ ...form, applicant_name: event.target.value })
                  }
                  placeholder="Enter applicant's full name"
                />
              </div>

              <div className="form-field">
                <label>Application Type</label>
                <select
                  value={form.application_type}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      application_type: event.target.value as ApplicationType,
                    })
                  }
                >
                  {Object.entries(typeLabels).map(([value, label]) => (
                    <option value={value} key={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-grid">
                <div className="form-field">
                  <label>District</label>
                  <input
                    required
                    value={form.district}
                    onChange={(event) =>
                      setForm({ ...form, district: event.target.value })
                    }
                    placeholder="Pune"
                  />
                </div>

                <div className="form-field">
                  <label>Taluka</label>
                  <input
                    required
                    value={form.taluka}
                    onChange={(event) =>
                      setForm({ ...form, taluka: event.target.value })
                    }
                    placeholder="Haveli"
                  />
                </div>
              </div>

              <div className="form-field">
                <label>Village / Locality</label>
                <input
                  required
                  value={form.village}
                  onChange={(event) =>
                    setForm({ ...form, village: event.target.value })
                  }
                  placeholder="Wagholi"
                />
              </div>

              {createError && (
                <div className="login-error">{createError}</div>
              )}

              <div className="modal-actions">
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => setShowCreate(false)}
                  disabled={creating}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="primary-button"
                  disabled={creating}
                >
                  {creating ? "Creating..." : "Create Application"}
                  {!creating && <Plus size={16} />}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}