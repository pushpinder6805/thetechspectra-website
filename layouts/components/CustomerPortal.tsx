"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { authClient } from "@lib/auth-client";
import Icon from "@components/Icon";
import StatusBadge from "@components/StatusBadge";
import OnboardingWizard from "@components/OnboardingWizard";
import { formatCents } from "@lib/catalog";
import businessConfig from "@config/business.json";

export default function CustomerPortal({
  initialTab = "overview",
  initialProjectId = "",
}: {
  initialTab?: string;
  initialProjectId?: string;
}) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<string>(initialTab || "overview");
  const [selectedProjectId, setSelectedProjectId] = useState<string>(initialProjectId);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const loadPortal = useCallback(async () => {
    try {
      const res = await fetch("/api/portal/projects", { cache: "no-store" });
      if (res.status === 401) {
        window.location.href = "/login?next=/dashboard";
        return;
      }
      const json = await res.json();
      setData(json);
      if (!selectedProjectId && json.projects?.[0]?.id) {
        setSelectedProjectId(json.projects[0].id);
      }
    } catch {
      setError("Failed to load workspace.");
    } finally {
      setLoading(false);
    }
  }, [selectedProjectId]);

  useEffect(() => {
    loadPortal();
  }, [loadPortal]);

  if (loading) {
    return (
      <div className="container">
        <div className="portal-card">Loading your client workspace…</div>
      </div>
    );
  }

  const projects: any[] = data?.projects || [];
  const activeProject =
    projects.find((p) => p.id === selectedProjectId) || projects[0] || null;

  async function handleAddClientTask(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!activeProject) return;
    setBusy(true);
    setError("");
    setFeedback("");
    const form = e.currentTarget;
    const fd = new FormData(form);
    try {
      const res = await fetch(`/api/portal/projects/${activeProject.id}/tasks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phaseId: fd.get("phaseId"),
          title: fd.get("title"),
          description: fd.get("description"),
          taskType: fd.get("taskType"),
          priority: fd.get("priority"),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Unable to add task.");
      form.reset();
      setFeedback("Request added to your project board.");
      await loadPortal();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleApproval(
    approvalId: string,
    status: "approved" | "changes_requested",
    comment: string,
  ) {
    if (!activeProject) return;
    setBusy(true);
    setError("");
    setFeedback("");
    try {
      const res = await fetch(
        `/api/portal/projects/${activeProject.id}/approvals`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ approvalId, status, customerComment: comment }),
        },
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Approval action failed.");
      setFeedback(`Updated approval status to "${status.replace("_", " ")}".`);
      await loadPortal();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateTicket(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!activeProject) return;
    setBusy(true);
    setError("");
    setFeedback("");
    const form = e.currentTarget;
    const fd = new FormData(form);
    try {
      const res = await fetch(
        `/api/portal/projects/${activeProject.id}/tickets`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "create_ticket",
            category: fd.get("category"),
            priority: fd.get("priority"),
            subject: fd.get("subject"),
            description: fd.get("description"),
          }),
        },
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Unable to open ticket.");
      form.reset();
      setFeedback(`Ticket ${json.ticket.ticketCode} opened.`);
      await loadPortal();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleReplyTicket(ticketId: string, body: string) {
    if (!activeProject || !body.trim()) return;
    setBusy(true);
    try {
      const res = await fetch(
        `/api/portal/projects/${activeProject.id}/tickets`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "reply", ticketId, body }),
        },
      );
      if (res.ok) await loadPortal();
    } finally {
      setBusy(false);
    }
  }

  async function handleClientFileUpload(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!activeProject) return;
    setBusy(true);
    setError("");
    setFeedback("");
    const form = e.currentTarget;
    const fd = new FormData(form);
    fd.append("projectId", activeProject.id);
    try {
      const res = await fetch("/api/files/upload", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Upload failed");
      form.reset();
      setFeedback(`Uploaded ${json.attachment.fileName} securely.`);
      await loadPortal();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function openBillingPortal() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/portal/billing-portal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "open_autopay",
          organizationId: activeProject?.organizationId,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.url) throw new Error(json.error || "Unavailable.");
      window.open(json.url, "_blank", "noopener,noreferrer");
      setBusy(false);
    } catch (err: any) {
      setError(err.message);
      setBusy(false);
    }
  }

  async function cancelMonthlySubscription(subscriptionId: string) {
    setBusy(true);
    setError("");
    setFeedback("");
    try {
      const res = await fetch("/api/portal/billing-portal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "cancel_subscription",
          subscriptionId,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Unable to cancel plan.");
      setFeedback("Monthly subscription cancelled. Future renewals stopped.");
      await loadPortal();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleSignOut() {
    await authClient.signOut();
    window.location.href = "/";
  }

  return (
    <div className="container">
      <div className="portal-topbar">
        <div>
          <span className="eyebrow">CLIENT DELIVERY WORKSPACE</span>
          <h1 style={{ fontSize: "clamp(26px, 3.2vw, 38px)", marginTop: 6 }}>
            Welcome, {data?.user?.name}
          </h1>
        </div>

        <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          {data?.user?.isStaff && (
            <Link className="btn btn-secondary" href="/admin">
              Open Agency Admin
            </Link>
          )}
          <Link className="btn btn-secondary" href="/pricing">
            Add Location / Package
          </Link>
          <button type="button" className="btn btn-secondary" onClick={handleSignOut}>
            Sign Out
          </button>
        </div>
      </div>

      {projects.length === 0 ? (
        <div className="portal-card">
          <h2>No active projects linked to {data?.user?.email} yet</h2>
          <p style={{ marginTop: 10, fontSize: 14 }}>
            Once you complete package checkout with this email address, your
            project phases, onboarding wizard, snapshots, and support queue appear
            here automatically.
          </p>
          <div style={{ marginTop: 20, display: "flex", gap: 12, flexWrap: "wrap" }}>
            <Link className="btn btn-primary" href="/pricing">
              Explore Packages <Icon size={16} />
            </Link>
            <Link className="btn btn-secondary" href="/free-google-business-profile-audit">
              Free Preliminary Audit
            </Link>
          </div>
        </div>
      ) : (
        <>
          {projects.length > 1 && (
            <div style={{ marginBottom: 18, maxWidth: 420 }}>
              <label htmlFor="portal-proj-select">Switch Business / Project</label>
              <select
                id="portal-proj-select"
                value={activeProject.id}
                onChange={(e) => setSelectedProjectId(e.target.value)}
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.projectCode} — {p.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Project Hero Progress Summary (PDF Page 12 Design) */}
          <div className="portal-card" style={{ marginBottom: 22 }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                gap: 16,
                flexWrap: "wrap",
              }}
            >
              <div>
                <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                  <span className="p2-badge">{activeProject.projectCode}</span>
                  <StatusBadge status={activeProject.status} />
                </div>
                <h2 style={{ fontSize: 24, marginTop: 10 }}>{activeProject.title}</h2>
                <p style={{ fontSize: 13, color: "#59645c", marginTop: 4 }}>
                  {activeProject.location?.city || ""}{" "}
                  {activeProject.location?.stateProvince || ""}{" "}
                  {activeProject.location?.countryCode || ""} • Last update:{" "}
                  {activeProject.lastCustomerUpdate || "Workspace initialized"}
                </p>
              </div>
              <div style={{ textAlign: "right" }}>
                <strong style={{ fontSize: 30, color: "#076f62" }}>
                  {activeProject.progress.percent}% complete
                </strong>
                <div style={{ fontSize: 12, color: "#59645c" }}>
                  {activeProject.progress.completedRequiredTasks} of{" "}
                  {activeProject.progress.totalRequiredTasks} required tasks complete
                </div>
              </div>
            </div>

            <div className="portal-progress-track">
              <div
                className="portal-progress-fill"
                style={{ width: `${activeProject.progress.percent}%` }}
              />
            </div>

            {(activeProject.externalDependencyNote ||
              activeProject.approvals.some((a: any) => a.status === "pending") ||
              activeProject.onboarding?.status !== "approved") && (
              <div className="p2-banner-note" style={{ marginTop: 14 }}>
                <Icon name="spark" size={18} />
                <div>
                  <strong>Action / External Status:</strong>{" "}
                  {activeProject.externalDependencyNote
                    ? activeProject.externalDependencyNote
                    : activeProject.onboarding?.status === "draft" ||
                        activeProject.onboarding?.status === "changes_requested"
                      ? "Please complete and submit your Phase 1 Onboarding details."
                      : "Check the Approvals tab for pending copy or deliverable sign-offs."}
                </div>
              </div>
            )}
          </div>

          <div className="portal-tabs">
            {[
              ["overview", "Phases & Tasks"],
              ["onboarding", "Phase 1 Onboarding"],
              ["deliverables", "Snapshots, PDF & Excel"],
              [
                "approvals",
                `Approvals (${activeProject.approvals.filter((a: any) => a.status === "pending").length})`,
              ],
              ["support", `Tickets & Complaints (${activeProject.tickets.length})`],
              ["billing", "Billing & Invoices"],
            ].map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={`portal-tab ${tab === key ? "is-active" : ""}`}
                onClick={() => setTab(key)}
              >
                {label}
              </button>
            ))}
          </div>

          {feedback && (
            <div className="p2-banner-note" style={{ marginBottom: 16 }}>
              <Icon name="check" size={17} />
              <span>{feedback}</span>
            </div>
          )}
          {error && (
            <div className="p2-warn-box" style={{ marginBottom: 16 }}>
              <Icon name="shield" size={17} />
              <span>{error}</span>
            </div>
          )}

          {tab === "overview" && (
            <div className="portal-grid-2">
              <div>
                {activeProject.phases.map((phase: any) => (
                  <div className="portal-phase-item" key={phase.id}>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: 10,
                        flexWrap: "wrap",
                      }}
                    >
                      <div>
                        <span className="eyebrow">
                          PHASE {phase.phaseNumber} • {phase.targetWindow}
                        </span>
                        <h3 style={{ fontSize: 18, marginTop: 4 }}>{phase.name}</h3>
                      </div>
                      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                        <span style={{ fontSize: 12, fontWeight: 700 }}>
                          {phase.progress.completedRequiredTasks}/
                          {phase.progress.totalRequiredTasks}
                        </span>
                        <StatusBadge status={phase.status} />
                      </div>
                    </div>

                    {phase.summaryNote && (
                      <p style={{ fontSize: 12.5, marginTop: 8, color: "#172b24" }}>
                        {phase.summaryNote}
                      </p>
                    )}

                    <div style={{ marginTop: 10 }}>
                      {phase.tasks.map((task: any) => (
                        <div className="portal-task-row" key={task.id}>
                          <div>
                            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                              <strong style={{ fontSize: 13.5, color: "#172b24" }}>
                                {task.title}
                              </strong>
                              {task.createdByRole === "customer" && (
                                <span className="p2-badge p2-badge-accent">
                                  Client Request
                                </span>
                              )}
                              {task.isOptional && (
                                <span className="p2-badge">Optional</span>
                              )}
                            </div>
                            {task.description && (
                              <p style={{ fontSize: 12, marginTop: 4 }}>
                                {task.description}
                              </p>
                            )}
                            {task.evidenceSummary && (
                              <p
                                style={{
                                  fontSize: 12,
                                  marginTop: 4,
                                  color: "#076f62",
                                  fontWeight: 600,
                                }}
                              >
                                Evidence: {task.evidenceSummary}
                              </p>
                            )}
                          </div>
                          <StatusBadge status={task.status} />
                        </div>
                      ))}
                    </div>

                    {phase.attachments?.length > 0 && (
                      <div
                        style={{
                          marginTop: 12,
                          paddingTop: 10,
                          borderTop: "1px solid #e7ebe3",
                        }}
                      >
                        <strong style={{ fontSize: 11.5, color: "#59645c" }}>
                          Phase Snapshots &amp; Files ({phase.attachments.length})
                        </strong>
                        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 8 }}>
                          {phase.attachments.map((att: any) => (
                            <a
                              key={att.id}
                              href={`/api/files/${att.id}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p2-route-pill"
                            >
                              {att.title || att.fileName} ↗
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Worklenz-style client request / document request creator */}
              <aside className="portal-card">
                <span className="eyebrow">WORKLENZ CLIENT REQUESTS</span>
                <h3 style={{ marginTop: 8, fontSize: 19 }}>
                  Add a task or request documents
                </h3>
                <p style={{ fontSize: 13, marginTop: 6, marginBottom: 16 }}>
                  Need extra copy edits, a specific report spreadsheet, or
                  another update? Add a request directly into any phase.
                </p>

                <form onSubmit={handleAddClientTask} style={{ display: "grid", gap: 12 }}>
                  <div>
                    <label htmlFor="cli-phase">Target phase</label>
                    <select id="cli-phase" name="phaseId" required>
                      {activeProject.phases.map((ph: any) => (
                        <option key={ph.id} value={ph.id}>
                          Phase {ph.phaseNumber}: {ph.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="cli-type">Request type</label>
                    <select id="cli-type" name="taskType">
                      <option value="client_request">Add Project Task</option>
                      <option value="document_request">Request Document / Report</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="cli-prio">Priority</label>
                    <select id="cli-prio" name="priority" defaultValue="medium">
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                      <option value="urgent">Urgent</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="cli-title">Task / document title</label>
                    <input
                      id="cli-title"
                      name="title"
                      className="form-input"
                      required
                      placeholder="e.g. Export local citation list as Excel"
                    />
                  </div>
                  <div>
                    <label htmlFor="cli-desc">Details</label>
                    <textarea
                      id="cli-desc"
                      name="description"
                      className="form-textarea"
                      rows={3}
                      placeholder="Provide context for your specialist..."
                    />
                  </div>
                  <button className="btn btn-primary" type="submit" disabled={busy}>
                    Add to Project Board <Icon size={16} />
                  </button>
                </form>
              </aside>
            </div>
          )}

          {tab === "onboarding" && (
            <OnboardingWizard project={activeProject} onSaved={loadPortal} />
          )}

          {tab === "deliverables" && (
            <div style={{ display: "grid", gap: 20 }}>
              <div className="portal-card">
                <span className="eyebrow">PHASE SNAPSHOTS, PDFS &amp; EXCEL REPORTS</span>
                <h2 style={{ fontSize: 22, marginTop: 6 }}>
                  Uploaded deliverables &amp; evidence
                </h2>
                <p style={{ fontSize: 13, marginTop: 6, marginBottom: 16 }}>
                  Every snapshot screenshot, PDF audit/completion report, and
                  Excel/CSV keyword or citation sheet uploaded by our team is
                  stored privately for your workspace.
                </p>

                {activeProject.attachments.length === 0 ? (
                  <p style={{ fontSize: 13 }}>
                    No phase snapshots or report files uploaded yet.
                  </p>
                ) : (
                  <div className="p2-table-wrap">
                    <table className="p2-table">
                      <thead>
                        <tr>
                          <th>Title / File</th>
                          <th>Category</th>
                          <th>Phase</th>
                          <th>Preview / Download</th>
                        </tr>
                      </thead>
                      <tbody>
                        {activeProject.attachments.map((att: any) => {
                          const phase = activeProject.phases.find(
                            (p: any) => p.id === att.phaseId,
                          );
                          const isImage = att.mimeType?.startsWith("image/");
                          return (
                            <tr key={att.id}>
                              <td>
                                <strong>{att.title}</strong>
                                <div style={{ fontSize: 12, color: "#59645c" }}>
                                  {att.fileName} •{" "}
                                  {Math.max(1, Math.round(att.fileSizeBytes / 1024))} KB
                                </div>
                                {isImage && (
                                  <div style={{ marginTop: 8 }}>
                                    <img
                                      src={`/api/files/${att.id}`}
                                      alt={att.title}
                                      style={{
                                        maxWidth: 220,
                                        borderRadius: 8,
                                        border: "1px solid #dde3dd",
                                      }}
                                    />
                                  </div>
                                )}
                              </td>
                              <td>
                                <span className="p2-badge">{att.category.replace(/_/g, " ")}</span>
                              </td>
                              <td>
                                {phase ? `Phase ${phase.phaseNumber}: ${phase.name}` : "General"}
                              </td>
                              <td>
                                <div style={{ display: "flex", gap: 10 }}>
                                  <a
                                    href={`/api/files/${att.id}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-link"
                                  >
                                    Open
                                  </a>
                                  <a
                                    href={`/api/files/${att.id}?download=1`}
                                    className="text-link"
                                  >
                                    Download
                                  </a>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}

                <form
                  onSubmit={handleClientFileUpload}
                  style={{
                    marginTop: 22,
                    paddingTop: 18,
                    borderTop: "1px solid #edf0ea",
                    display: "grid",
                    gap: 12,
                    maxWidth: 540,
                  }}
                >
                  <strong style={{ fontSize: 14 }}>
                    Upload a document or requested file for your specialist
                  </strong>
                  <input
                    name="title"
                    className="form-input"
                    placeholder="Document label (e.g. Storefront signage photo)"
                  />
                  <select name="category" defaultValue="document_request_fulfillment">
                    <option value="document_request_fulfillment">
                      Document Request Fulfillment
                    </option>
                    <option value="onboarding_asset">Brand / Photo Asset</option>
                    <option value="ticket_attachment">Support Evidence</option>
                  </select>
                  <input type="file" name="file" required />
                  <button className="btn btn-secondary" type="submit" disabled={busy}>
                    Upload Private File
                  </button>
                </form>
              </div>

              <div className="portal-card">
                <span className="eyebrow">VISIBILITY SNAPSHOTS</span>
                <h2 style={{ fontSize: 22, marginTop: 6 }}>
                  Manually recorded local performance indicators
                </h2>
                <p style={{ fontSize: 12.5, marginTop: 6, marginBottom: 14 }}>
                  {businessConfig.disclosures.metricsDisclaimer}
                </p>

                {activeProject.metrics.length === 0 ? (
                  <p style={{ fontSize: 13 }}>
                    No baseline or monthly metric snapshots recorded yet.
                  </p>
                ) : (
                  <div className="p2-table-wrap">
                    <table className="p2-table">
                      <thead>
                        <tr>
                          <th>Snapshot</th>
                          <th>Date</th>
                          <th>Profile Views</th>
                          <th>Calls</th>
                          <th>Website Clicks</th>
                          <th>Directions</th>
                          <th>Tracked Keywords</th>
                        </tr>
                      </thead>
                      <tbody>
                        {activeProject.metrics.map((m: any) => (
                          <tr key={m.id}>
                            <td>
                              <strong>{m.snapshotLabel}</strong>
                              {m.notes && (
                                <div style={{ fontSize: 11.5, color: "#59645c" }}>
                                  {m.notes}
                                </div>
                              )}
                            </td>
                            <td>{m.metricDate}</td>
                            <td>{m.profileViews ?? "—"}</td>
                            <td>{m.callClicks ?? "—"}</td>
                            <td>{m.websiteClicks ?? "—"}</td>
                            <td>{m.directionRequests ?? "—"}</td>
                            <td>
                              {m.trackedKeywordsCount ?? "—"}{" "}
                              {m.avgLocalPackRank ? `(${m.avgLocalPackRank})` : ""}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === "approvals" && (
            <div className="portal-card">
              <span className="eyebrow">CLIENT APPROVAL GATES</span>
              <h2 style={{ fontSize: 22, marginTop: 6 }}>
                Review &amp; approve copy, categories, and deliverables
              </h2>
              {activeProject.approvals.length === 0 ? (
                <p style={{ marginTop: 14, fontSize: 13.5 }}>
                  No pending approval requests right now.
                </p>
              ) : (
                <div style={{ display: "grid", gap: 14, marginTop: 18 }}>
                  {activeProject.approvals.map((app: any) => (
                    <ApprovalCard
                      key={app.id}
                      approval={app}
                      busy={busy}
                      onAction={handleApproval}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === "support" && (
            <div className="portal-grid-2">
              <div className="portal-card">
                <span className="eyebrow">SUPPORT TICKETS &amp; COMPLAINTS</span>
                <h2 style={{ fontSize: 22, marginTop: 6 }}>
                  Project ticket queue
                </h2>
                {activeProject.tickets.length === 0 ? (
                  <p style={{ marginTop: 12, fontSize: 13 }}>
                    No open tickets or complaints for this project.
                  </p>
                ) : (
                  <div style={{ display: "grid", gap: 16, marginTop: 16 }}>
                    {activeProject.tickets.map((tk: any) => {
                      const tkMessages = activeProject.messages.filter(
                        (m: any) => m.ticketId === tk.id,
                      );
                      return (
                        <TicketCard
                          key={tk.id}
                          ticket={tk}
                          messages={tkMessages}
                          busy={busy}
                          onReply={handleReplyTicket}
                        />
                      );
                    })}
                  </div>
                )}
              </div>

              <aside className="portal-card">
                <span className="eyebrow">RAISE COMPLAINT OR SUPPORT REQUEST</span>
                <h3 style={{ marginTop: 8 }}>Open a ticket</h3>
                <form
                  onSubmit={handleCreateTicket}
                  style={{ display: "grid", gap: 12, marginTop: 14 }}
                >
                  <div>
                    <label htmlFor="tk-cat">Category</label>
                    <select id="tk-cat" name="category" defaultValue="general">
                      <option value="general">General Question</option>
                      <option value="complaint">Service Complaint / Escalation</option>
                      <option value="document_request">Request Documents / Files</option>
                      <option value="revision">Content / Profile Revision</option>
                      <option value="access_help">Google Business Profile Manager Access Help</option>
                      <option value="billing">Billing Question</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="tk-prio">Priority</label>
                    <select id="tk-prio" name="priority" defaultValue="medium">
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                      <option value="urgent">Urgent</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="tk-subj">Subject</label>
                    <input
                      id="tk-subj"
                      name="subject"
                      className="form-input"
                      required
                      placeholder="Brief summary of your request or concern"
                    />
                  </div>
                  <div>
                    <label htmlFor="tk-desc">Details</label>
                    <textarea
                      id="tk-desc"
                      name="description"
                      className="form-textarea"
                      rows={4}
                      required
                    />
                  </div>
                  <button className="btn btn-primary" type="submit" disabled={busy}>
                    Submit Ticket <Icon size={16} />
                  </button>
                </form>
              </aside>
            </div>
          )}

          {tab === "billing" && (
            <div className="portal-card">
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 12,
                }}
              >
                <div>
                  <span className="eyebrow">ORDERS, INVOICES &amp; SUBSCRIPTIONS</span>
                  <h2 style={{ fontSize: 22, marginTop: 6 }}>Billing history</h2>
                </div>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={openBillingPortal}
                  disabled={busy}
                >
                  Manage PayPal Autopay <Icon size={16} />
                </button>
              </div>

              <div className="p2-table-wrap" style={{ marginTop: 18 }}>
                <table className="p2-table">
                  <thead>
                    <tr>
                      <th>Order / Invoice</th>
                      <th>Status</th>
                      <th>Amount</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(data?.orders || []).map((ord: any) => (
                      <tr key={ord.id}>
                        <td>
                          <strong>{ord.orderCode}</strong>
                        </td>
                        <td>
                          <StatusBadge status={ord.status} />
                        </td>
                        <td>{formatCents(ord.totalCents, ord.currency)}</td>
                        <td>{new Date(ord.createdAt).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {data?.subscriptions?.length > 0 && (
                <div style={{ marginTop: 24 }}>
                  <h3>Active &amp; Past Subscriptions</h3>
                  <div className="p2-table-wrap" style={{ marginTop: 12 }}>
                    <table className="p2-table">
                      <thead>
                        <tr>
                          <th>Package</th>
                          <th>Status</th>
                          <th>Monthly Amount</th>
                          <th>Cancel at Period End</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.subscriptions.map((sub: any) => (
                          <tr key={sub.id}>
                            <td>{sub.packageSlug}</td>
                            <td>
                              <StatusBadge status={sub.status} />
                            </td>
                            <td>{formatCents(sub.amountCents, sub.currency)}/mo</td>
                            <td>{sub.cancelAtPeriodEnd ? "Yes" : "No"}</td>
                            <td>
                              {sub.status === "active" && (
                                <button
                                  type="button"
                                  className="btn btn-secondary"
                                  style={{ padding: "6px 12px", minHeight: 34, fontSize: 12 }}
                                  disabled={busy}
                                  onClick={() => cancelMonthlySubscription(sub.id)}
                                >
                                  Cancel Plan
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function ApprovalCard({
  approval,
  busy,
  onAction,
}: {
  approval: any;
  busy: boolean;
  onAction: (id: string, status: "approved" | "changes_requested", comment: string) => void;
}) {
  const [comment, setComment] = useState("");
  return (
    <div className="portal-phase-item">
      <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
        <div>
          <span className="p2-badge">{approval.approvalType.replace(/_/g, " ")}</span>
          <h3 style={{ fontSize: 17, marginTop: 8 }}>{approval.title}</h3>
        </div>
        <StatusBadge status={approval.status} />
      </div>
      <p style={{ marginTop: 10, fontSize: 13.5, whiteSpace: "pre-wrap" }}>
        {approval.proposedContent}
      </p>
      {approval.status === "pending" && (
        <div style={{ marginTop: 14, display: "grid", gap: 10 }}>
          <input
            className="form-input"
            placeholder="Optional feedback or requested edits..."
            value={comment}
            onChange={(e) => setComment(e.target.value)}
          />
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button
              type="button"
              className="btn btn-primary"
              disabled={busy}
              onClick={() => onAction(approval.id, "approved", comment)}
            >
              Approve
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={busy}
              onClick={() => onAction(approval.id, "changes_requested", comment)}
            >
              Request Changes
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function TicketCard({
  ticket,
  messages,
  busy,
  onReply,
}: {
  ticket: any;
  messages: any[];
  busy: boolean;
  onReply: (ticketId: string, body: string) => void;
}) {
  const [reply, setReply] = useState("");
  return (
    <div className="portal-phase-item">
      <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
        <div>
          <span className="p2-badge">{ticket.ticketCode}</span>{" "}
          <span className="p2-badge">{ticket.category.replace(/_/g, " ")}</span>
          <h3 style={{ fontSize: 17, marginTop: 8 }}>{ticket.subject}</h3>
        </div>
        <StatusBadge status={ticket.status} />
      </div>

      <div style={{ marginTop: 12, display: "grid", gap: 8 }}>
        {messages.map((m: any) => (
          <div
            key={m.id}
            style={{
              padding: 10,
              borderRadius: 8,
              background: m.senderRole === "staff" ? "#eef6f2" : "#fff",
              border: "1px solid #dde3dd",
              fontSize: 12.5,
            }}
          >
            <strong>
              {m.senderName} ({m.senderRole}):
            </strong>{" "}
            <span>{m.body}</span>
          </div>
        ))}
      </div>

      <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
        <input
          className="form-input"
          placeholder="Reply on this ticket..."
          value={reply}
          onChange={(e) => setReply(e.target.value)}
        />
        <button
          type="button"
          className="btn btn-secondary"
          disabled={busy || !reply.trim()}
          onClick={() => {
            onReply(ticket.id, reply);
            setReply("");
          }}
        >
          Send
        </button>
      </div>
    </div>
  );
}
