
"use client";

import { useState } from "react";
import { ArrowRight, RotateCcw, ShieldCheck } from "lucide-react";
import { useAuth } from "../../../components/auth-provider";
import {
  resubmitApplication,
  transitionApplication,
} from "../../../lib/api";
import type { Application, ApplicationStatus } from "../../../lib/types";

interface WorkflowActionsProps {
  application: Application;
  onUpdated: () => Promise<void>;
}

const STATUS_LABELS: Partial<Record<ApplicationStatus, string>> = {
  INITIAL_REVIEW: "Start Initial Review",
  DOCUMENT_REVIEW: "Move to Document Review",
  FINAL_REVIEW: "Move to Final Review",
  RETURNED: "Return for Correction",
  APPROVED: "Approve Application",
  REJECTED: "Reject Application",
};

export default function WorkflowActions({
  application,
  onUpdated,
}: WorkflowActionsProps) {
  const { user } = useAuth();

  const [nextStatus, setNextStatus] = useState<ApplicationStatus | "">("");
  const [remarks, setRemarks] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const roles = user?.roles ?? [];
  const isScrutiny = roles.includes("scrutiny_officer");
  const isReviewing = roles.includes("reviewing_officer");
  const isDecision = roles.includes("decision_officer");
  const isAdmin = roles.includes("administrator");

  let allowedStatuses: ApplicationStatus[] = [];

  if (application.status === "RECEIVED" && isScrutiny) {
    allowedStatuses = ["INITIAL_REVIEW"];
  } else if (application.status === "INITIAL_REVIEW" && isScrutiny) {
    allowedStatuses = ["DOCUMENT_REVIEW", "RETURNED"];
  } else if (application.status === "DOCUMENT_REVIEW" && isReviewing) {
    allowedStatuses = ["FINAL_REVIEW", "RETURNED"];
  } else if (application.status === "FINAL_REVIEW" && isDecision) {
    allowedStatuses = ["APPROVED", "REJECTED", "RETURNED"];
  }

  const canResubmit =
    application.status === "RETURNED" && (isScrutiny || isAdmin);

  const hasActions = allowedStatuses.length > 0 || canResubmit;

  async function handleSubmit() {
    setError("");
    setSuccess("");

    if (remarks.trim().length < 3 || remarks.trim().length > 2000) {
      setError("Remarks must contain between 3 and 2000 characters.");
      return;
    }

    if (!canResubmit && !nextStatus) {
      setError("Please select the next workflow action.");
      return;
    }

    try {
      setSubmitting(true);

      if (canResubmit) {
        await resubmitApplication(application.id, {
          remarks: remarks.trim(),
        });
      } else {
        await transitionApplication(application.id, {
          to_status: nextStatus as ApplicationStatus,
          remarks: remarks.trim(),
        });
      }

      await onUpdated();
      setRemarks("");
      setNextStatus("");
      setSuccess(
        canResubmit
          ? "Application successfully resubmitted."
          : "Workflow successfully updated.",
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update workflow.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="workflow-action-panel">
      <div className="workflow-action-heading">
        <div className="workflow-action-icon">
          <ArrowRight size={19} />
        </div>
        <div>
          <h2>Workflow Actions</h2>
          <p>Review and update the application's current stage.</p>
        </div>
      </div>

      <div className="workflow-current-status">
        <span>Current application status</span>
        <strong>{application.status.replaceAll("_", " ")}</strong>
      </div>

      {!hasActions ? (
        <div className="workflow-no-action">
          <ShieldCheck size={19} />
          <p>
            No workflow action is available for your role at this stage.
            The next action must be performed by the authorised officer.
          </p>
        </div>
      ) : (
        <div className="workflow-action-form">
          {canResubmit ? (
            <div className="workflow-resubmit-note">
              <RotateCcw size={18} />
              <span>
                This application was returned. Resubmission restores it to
                its previous workflow stage.
              </span>
            </div>
          ) : (
            <div className="form-field">
              <label htmlFor="workflow-next-status">Next action</label>
              <select
                id="workflow-next-status"
                value={nextStatus}
                onChange={(event) =>
                  setNextStatus(event.target.value as ApplicationStatus | "")
                }
              >
                <option value="">Select a workflow action</option>
                {allowedStatuses.map((status) => (
                  <option key={status} value={status}>
                    {STATUS_LABELS[status]}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="form-field">
            <label htmlFor="workflow-remarks">Officer remarks *</label>
            <textarea
              id="workflow-remarks"
              value={remarks}
              onChange={(event) => setRemarks(event.target.value)}
              minLength={3}
              maxLength={2000}
              rows={3}
              placeholder="Record the reason or details for this action..."
            />
            <span className="field-hint">
              Required · 3–2000 characters
            </span>
          </div>

          {error && <div className="workflow-feedback error">{error}</div>}
          {success && (
            <div className="workflow-feedback success">{success}</div>
          )}

          <div className="workflow-action-footer">
            <span>All decisions and remarks are recorded in the history.</span>
            <button
              type="button"
              className="primary-button"
              onClick={handleSubmit}
              disabled={submitting || (!canResubmit && !nextStatus)}
            >
              {submitting
                ? "Saving..."
                : canResubmit
                  ? "Resubmit Application"
                  : "Update Workflow"}
              {!submitting && <ArrowRight size={16} />}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
