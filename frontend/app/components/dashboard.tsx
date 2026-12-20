
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  FileText,
  Clock3,
  CheckCircle2,
  AlertCircle,
  ArrowUpRight,
  ArrowRight,
  Plus,
  Sparkles,
  RefreshCw,
} from "lucide-react";

import { getApplications } from "../lib/api";
import { useAuth } from "./auth-provider";
import type { Application, ApplicationStatus } from "../lib/types";

const statusLabels: Record<ApplicationStatus, string> = {
  RECEIVED: "Received",
  INITIAL_REVIEW: "Initial Review",
  DOCUMENT_REVIEW: "Document Review",
  FINAL_REVIEW: "Final Review",
  RETURNED: "Returned",
  APPROVED: "Approved",
  REJECTED: "Rejected",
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

export default function Dashboard() {
  const { user } = useAuth();

  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadDashboard() {
    setLoading(true);
    setError("");

    try {
      const data = await getApplications();
      setApplications(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load dashboard data.",
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  const stats = useMemo(() => [
    {
      label: "Total Applications",
      value: applications.length,
      change: "Applications recorded",
      icon: FileText,
      color: "green",
    },
    {
      label: "Pending Review",
      value: applications.filter((app) =>
        ["RECEIVED", "INITIAL_REVIEW", "DOCUMENT_REVIEW", "FINAL_REVIEW"].includes(
          app.status,
        ),
      ).length,
      change: "Awaiting officer action",
      icon: Clock3,
      color: "amber",
    },
    {
      label: "Approved",
      value: applications.filter((app) => app.status === "APPROVED").length,
      change: "Human decisions recorded",
      icon: CheckCircle2,
      color: "blue",
    },
    {
      label: "Returned",
      value: applications.filter((app) => app.status === "RETURNED").length,
      change: "Awaiting corrections",
      icon: AlertCircle,
      color: "red",
    },
  ], [applications]);

  const recentApplications = useMemo(
    () => [...applications]
      .sort(
        (a, b) =>
          new Date(b.created_at).getTime() -
          new Date(a.created_at).getTime(),
      )
      .slice(0, 5),
    [applications],
  );

  const canCreate =
    user?.roles.includes("administrator") ||
    user?.roles.includes("scrutiny_officer");

  const displayName = user?.name || user?.email || "Officer";

  return (
    <div className="dashboard">
      <section className="welcome-section">
        <div>
          <div className="eyebrow">RATION MITRA WORKSPACE</div>
          <h1>नमस्कार, {displayName} <span>👋</span></h1>
          <p>
            Welcome to your application review workspace. Here's the
            latest application activity.
          </p>
        </div>

        <div className="application-heading-actions">
          <button
            className="secondary-button"
            onClick={loadDashboard}
            disabled={loading}
          >
            <RefreshCw size={15} />
            Refresh
          </button>

          {canCreate && (
            <Link href="/applications" className="primary-button">
              <Plus size={17} />
              New Application
            </Link>
          )}
        </div>
      </section>

      {error && (
        <div className="application-error">
          <strong>Unable to load dashboard.</strong>
          <span>{error}</span>
          <button onClick={loadDashboard}>Try again</button>
        </div>
      )}

      <section className="stats-grid">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <article className="stat-card" key={stat.label}>
              <div className="stat-top">
                <span>{stat.label}</span>
                <div className={`stat-icon ${stat.color}`}>
                  <Icon size={19} />
                </div>
              </div>

              <div className="stat-value">
                {loading ? "—" : stat.value}
              </div>
              <div className="stat-change">{stat.change}</div>
            </article>
          );
        })}
      </section>

      <section className="dashboard-grid">
        <div className="panel applications-panel">
          <div className="panel-heading">
            <div>
              <h2>Recent Applications</h2>
              <p>Latest applications recorded in the system</p>
            </div>

            <Link href="/applications" className="text-link">
              View all <ArrowUpRight size={15} />
            </Link>
          </div>

          {loading ? (
            <div className="application-state">
              <div className="loading-spinner" />
              <p>Loading applications...</p>
            </div>
          ) : recentApplications.length === 0 ? (
            <div className="application-state">
              <FileText size={30} />
              <strong>No applications yet</strong>
              <p>Applications will appear here once created.</p>
            </div>
          ) : (
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>APPLICATION</th>
                    <th>APPLICANT</th>
                    <th>DISTRICT</th>
                    <th>SUBMITTED</th>
                    <th>STATUS</th>
                    <th />
                  </tr>
                </thead>

                <tbody>
                  {recentApplications.map((app) => (
                    <tr key={app.id}>
                      <td>
                        <strong className="application-id">
                          {app.application_number}
                        </strong>
                        <span className="table-subtitle">
                          {app.application_type.replaceAll("_", " ")}
                        </span>
                      </td>

                      <td className="applicant-name">{app.applicant_name}</td>
                      <td>{app.district}</td>
                      <td>
                        {new Date(app.created_at).toLocaleDateString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </td>
                      <td>
                        <span className={`status-badge ${statusClass(app.status)}`}>
                          {statusLabels[app.status]}
                        </span>
                      </td>
                      <td>
                        <Link
                          href={`/applications/${app.id}`}
                          className="table-action"
                          aria-label={`View ${app.application_number}`}
                        >
                          <ArrowRight size={17} />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="panel-footer">
            <span>
              Showing {loading ? "..." : recentApplications.length} of{" "}
              {loading ? "..." : applications.length} applications
            </span>
            <Link href="/applications" className="text-link">
              Browse applications <ArrowRight size={15} />
            </Link>
          </div>
        </div>

        <aside className="right-column">
          <div className="panel workflow-panel">
            <div className="panel-heading">
              <div>
                <h2>Workflow Overview</h2>
                <p>Applications currently at each stage</p>
              </div>
            </div>

            {[
              { label: "Initial Review", status: "INITIAL_REVIEW", color: "fill-green" },
              { label: "Document Review", status: "DOCUMENT_REVIEW", color: "fill-amber" },
              { label: "Final Review", status: "FINAL_REVIEW", color: "fill-blue" },
            ].map((stage) => {
              const count = applications.filter(
                (app) => app.status === stage.status,
              ).length;

              const percentage = applications.length
                ? (count / applications.length) * 100
                : 0;

              return (
                <div className="workflow-item" key={stage.status}>
                  <div className="workflow-label">
                    <span>{stage.label}</span>
                    <strong>{loading ? "—" : count}</strong>
                  </div>
                  <div className="progress-track">
                    <div
                      className={`progress-fill ${stage.color}`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}

            <Link href="/applications" className="workflow-link">
              Explore applications <ArrowRight size={15} />
            </Link>
          </div>

          <div className="ai-card">
            <div className="ai-card-icon">
              <Sparkles size={21} />
            </div>
            <div className="ai-card-tag">AI-ASSISTED WORKSPACE</div>
            <h3>Smarter application reviews.</h3>
            <p>
              Identify potential missing information, surface discrepancies
              and organise case summaries.
            </p>
            <div className="ai-note">
              <span className="ai-pulse" />
              Human decisions always required
            </div>
          </div>
        </aside>
      </section>

      <footer className="dashboard-footer">
        <span>रेशन मित्र · Ration Mitra</span>
        <span>Assessment prototype · Synthetic demonstration data</span>
      </footer>
    </div>
  );
}
