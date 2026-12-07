"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { authClient } from "@lib/auth-client";
import Icon from "@components/Icon";
import StatusBadge from "@components/StatusBadge";
import { formatCents } from "@lib/catalog";

export default function AdminPortal() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"projects" | "crm" | "support" | "finance">("projects");
  const [viewMode, setViewMode] = useState<"list" | "kanban">("list");
  const [selectedProjectId, setSelectedProjectId] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const loadAdmin = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/overview", { cache: "no-store" });
      if (res.status === 401) {
        window.location.href = "/login?next=/admin";
        return;
      }
      if (res.status === 403) {
        setError("Staff permission required.");
        setLoading(false);
        return;
      }
      const json = await res.json();
      setData(json);
      if (!selectedProjectId && json.projects?.[0]?.id) {
        setSelectedProjectId(json.projects[0].id);
      }
    } catch {
      setError("Unable to load agency admin workspace.");
    } finally {
      setLoading(false);
    }
  }, [selectedProjectId]);

  useEffect(() => {
    loadAdmin();
  }, [loadAdmin]);

  if (loading) {
    return (
      <div className="container">
        <div className="portal-card">Loading agency operations console…</div>
      </div>
    );
  }

  const projects: any[] = data?.projects || [];
  const activeProject =
    projects.find((p) => p.id === selectedProjectId) || projects[0] || null;

  async function patchProject(projectId: string, payload: Record<string, unknown>, msg: string) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const res = await fetch(`/api/admin/projects/${projectId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Update failed.");
      setNotice(msg);
      await loadAdmin();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleAdminUpload(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!activeProject) return;
    setBusy(true);
    setError("");
    setNotice("");
    const form = e.currentTarget;
    const fd = new FormData(form);
    fd.append("projectId", activeProject.id);
    try {
      const res = await fetch("/api/files/upload", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Upload failed.");
      form.reset();
      setNotice(`Uploaded ${json.attachment.fileName} to private storage.`);
      await loadAdmin();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleAddMetric(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!activeProject) return;
    const form = e.currentTarget;
    const fd = new FormData(form);
    await patchProject(
      activeProject.id,
      {
        action: "add_manual_metric",
        phaseId: fd.get("phaseId") || undefined,
        snapshotLabel: fd.get("snapshotLabel"),
        metricDate: fd.get("metricDate"),
        profileViews: fd.get("profileViews") ? Number(fd.get("profileViews")) : null,
        callClicks: fd.get("callClicks") ? Number(fd.get("callClicks")) : null,
        websiteClicks: fd.get("websiteClicks") ? Number(fd.get("websiteClicks")) : null,
        directionRequests: fd.get("directionRequests")
          ? Number(fd.get("directionRequests"))
          : null,
        trackedKeywordsCount: fd.get("trackedKeywordsCount")
          ? Number(fd.get("trackedKeywordsCount"))
          : null,
        avgLocalPackRank: fd.get("avgLocalPackRank") || "",
        notes: fd.get("notes") || "",
      },
      "Manual visibility snapshot saved.",
    );
    form.reset();
  }

  async function handleLeadStatus(leadId: string, status: string) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const res = await fetch(`/api/admin/leads/${leadId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "update_lead", status }),
      });
      if (!res.ok) throw new Error("Lead update failed.");
      setNotice(`Lead updated to ${status.replace("_", " ")}.`);
      await loadAdmin();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleSendProposal(e: React.FormEvent<HTMLFormElement>, leadId: string) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    const fd = new FormData(e.currentTarget);
    try {
      const res = await fetch(`/api/admin/leads/${leadId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "send_proposal",
          packageSlug: fd.get("packageSlug"),
          countryCode: fd.get("countryCode"),
          currency: fd.get("countryCode") === "CA" ? "CAD" : "USD",
          amountCents: Math.round(Number(fd.get("amountDollars") || 399) * 100),
          billingType: fd.get("packageSlug") === "business-growth" ? "recurring" : "one_time",
          scopeSummary: fd.get("scopeSummary"),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Proposal send failed.");
      setNotice(`Proposal ${json.proposal.proposalCode} sent with checkout link.`);
      await loadAdmin();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleTicketReply(
    projectId: string,
    ticketId: string,
    body: string,
    isInternalNote: boolean,
  ) {
    if (!body.trim()) return;
    setBusy(true);
    try {
      await fetch(`/api/portal/projects/${projectId}/tickets`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "reply",
          ticketId,
          body,
          isInternalNote,
        }),
      });
      setNotice(isInternalNote ? "Internal staff note saved." : "Reply sent to customer.");
      await loadAdmin();
    } finally {
      setBusy(false);
    }
  }

  async function handleSignOut() {
    await authClient.signOut();
    window.location.href = "/";
  }

  const allTickets = projects.flatMap((p) =>
    (p.tickets || []).map((tk: any) => ({
      ...tk,
      projectCode: p.projectCode,
      projectTitle: p.title,
      messages: (p.messages || []).filter((m: any) => m.ticketId === tk.id),
    })),
  );

  return (
    <div className="container">
      <div className="portal-topbar">
        <div>
          <span className="eyebrow">AGENCY OPERATIONS PLATFORM</span>
          <h1 style={{ fontSize: "clamp(26px, 3.2vw, 38px)", marginTop: 6 }}>
            TheTechSpectra Admin
          </h1>
          <p style={{ fontSize: 13, color: "#59645c", marginTop: 4 }}>
            Signed in as {data?.user?.email} • Role: {data?.user?.role}
          </p>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Link className="btn btn-secondary" href="/dashboard">
            Client View
          </Link>
          <button type="button" className="btn btn-secondary" onClick={handleSignOut}>
            Sign Out
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="portal-stats-grid">
        <div className="portal-stat-card">
          <small>Active Projects</small>
          <strong>{data?.stats?.activeProjects ?? 0}</strong>
        </div>
        <div className="portal-stat-card">
          <small>CRM Leads</small>
          <strong>{data?.stats?.totalLeads ?? 0}</strong>
        </div>
        <div className="portal-stat-card">
          <small>Open Tickets / Complaints</small>
          <strong>{data?.stats?.openTickets ?? 0}</strong>
        </div>
        <div className="portal-stat-card">
          <small>Paid Orders (USD / CAD)</small>
          <strong>
            {data?.stats?.paidOrdersCount ?? 0}
          </strong>
          {data?.stats?.paidRevenueUsdCents !== null && (
            <span style={{ fontSize: 12, color: "#076f62", fontWeight: 700 }}>
              {formatCents(data.stats.paidRevenueUsdCents, "USD")} •{" "}
              {formatCents(data.stats.paidRevenueCadCents || 0, "CAD")}
            </span>
          )}
        </div>
      </div>

      <div className="portal-tabs">
        {[
          ["projects", `Projects & Delivery (${projects.length})`],
          ["crm", `CRM & Leads (${data?.leads?.length || 0})`],
          ["support", `Tickets & Complaints (${allTickets.length})`],
          ["finance", "Orders, Webhooks & Audit"],
        ].map(([key, label]) => (
          <button
            key={key}
            type="button"
            className={`portal-tab ${tab === key ? "is-active" : ""}`}
            onClick={() => setTab(key as typeof tab)}
          >
            {label}
          </button>
        ))}
      </div>

      {notice && (
        <div className="p2-banner-note" style={{ marginBottom: 16 }}>
          <Icon name="check" size={17} />
          <span>{notice}</span>
        </div>
      )}
      {error && (
        <div className="p2-warn-box" style={{ marginBottom: 16 }}>
          <Icon name="shield" size={17} />
          <span>{error}</span>
        </div>
      )}

      {tab === "projects" && (
        <div style={{ display: "grid", gap: 22 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
            <div className="p2-country-bar">
              <button
                type="button"
                className={`p2-country-btn ${viewMode === "list" ? "is-active" : ""}`}
                onClick={() => setViewMode("list")}
              >
                List &amp; Workspace
              </button>
              <button
                type="button"
                className={`p2-country-btn ${viewMode === "kanban" ? "is-active" : ""}`}
                onClick={() => setViewMode("kanban")}
              >
                Kanban Pipeline
              </button>
            </div>
          </div>

          {viewMode === "kanban" && (
            <div className="portal-kanban">
              {[
                { label: "Onboarding / Review", statuses: ["onboarding_pending", "under_review"] },
                { label: "In Progress", statuses: ["in_progress"] },
                { label: "Awaiting Client / Google / Blocked", statuses: ["awaiting_customer", "awaiting_google", "blocked", "on_hold"] },
                { label: "QA / Approval / Done", statuses: ["qa", "ready_for_approval", "completed"] },
              ].map((col) => {
                const colProjects = projects.filter((p) => col.statuses.includes(p.status));
                return (
                  <div className="portal-kanban-col" key={col.label}>
                    <strong style={{ fontSize: 12 }}>
                      {col.label} ({colProjects.length})
                    </strong>
                    {colProjects.map((p) => (
                      <div
                        key={p.id}
                        className="portal-kanban-card"
                        style={{ cursor: "pointer" }}
                        onClick={() => {
                          setSelectedProjectId(p.id);
                          setViewMode("list");
                        }}
                      >
                        <div style={{ fontWeight: 700 }}>{p.projectCode}</div>
                        <div style={{ marginTop: 4 }}>{p.title}</div>
                        <div style={{ marginTop: 8, display: "flex", justifyContent: "space-between" }}>
                          <StatusBadge status={p.status} />
                          <strong>{p.progress.percent}%</strong>
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          )}

          {projects.length === 0 ? (
            <div className="portal-card">
              <p style={{ fontSize: 14 }}>
                No projects provisioned yet. Completed PayPal checkouts automatically
                create projects here.
              </p>
            </div>
          ) : (
            <div className="portal-grid-2">
              <div style={{ display: "grid", gap: 18 }}>
                {/* Project selector */}
                <div className="portal-card">
                  <label htmlFor="adm-proj-sel">Active Project Workspace</label>
                  <select
                    id="adm-proj-sel"
                    value={activeProject?.id || ""}
                    onChange={(e) => setSelectedProjectId(e.target.value)}
                  >
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.projectCode} • {p.title} ({p.progress.percent}%)
                      </option>
                    ))}
                  </select>

                  {activeProject && (
                    <div style={{ marginTop: 18, display: "grid", gap: 12 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
                        <div>
                          <span className="p2-badge">{activeProject.projectCode}</span>{" "}
                          <StatusBadge status={activeProject.status} />
                          <div style={{ fontSize: 12, color: "#59645c", marginTop: 6 }}>
                            Client Org: {activeProject.organization?.name} ({activeProject.organization?.billingEmail})
                          </div>
                        </div>
                        <strong>{activeProject.progress.percent}% weighted complete</strong>
                      </div>

                      <form
                        key={`${activeProject.id}:${activeProject.status}:${activeProject.lastCustomerUpdate || ""}:${activeProject.externalDependencyNote || ""}`}
                        onSubmit={(e) => {
                          e.preventDefault();
                          const fd = new FormData(e.currentTarget);
                          patchProject(
                            activeProject.id,
                            {
                              action: "update_project_status",
                              status: fd.get("status"),
                              externalDependencyNote: fd.get("externalDependencyNote"),
                              lastCustomerUpdate: fd.get("lastCustomerUpdate"),
                            },
                            "Project status updated.",
                          );
                        }}
                        style={{ display: "grid", gap: 10, paddingTop: 12, borderTop: "1px solid #edf0ea" }}
                      >
                        <div className="p2-banner-note" style={{ marginBottom: 4 }}>
                          <Icon name="check" size={16} />
                          <div>
                            <strong>Approval Flow:</strong>{" "}
                            1. Approve Onboarding (
                            <strong>{activeProject.onboarding?.status || "draft"}</strong>) →{" "}
                            2. Complete Phases &amp; Upload Snapshots/PDF/Excel (
                            <strong>{activeProject.attachments?.length || 0}</strong> files) →{" "}
                            3. Client Approvals (
                            <strong>
                              {(activeProject.approvals || []).filter((a: any) => a.status === "approved").length}/
                              {activeProject.approvals?.length || 0}
                            </strong>
                            ) → 4. Mark Complete.
                          </div>
                        </div>
                        <div className="form-grid">
                          <div>
                            <label>Project status</label>
                            <select name="status" defaultValue={activeProject.status}>
                              {[
                                "onboarding_pending",
                                "under_review",
                                "in_progress",
                                "awaiting_customer",
                                "awaiting_google",
                                "blocked",
                                "qa",
                                "ready_for_approval",
                                "completed",
                                "on_hold",
                                "cancelled",
                              ].map((st) => (
                                <option key={st} value={st}>
                                  {st.replace(/_/g, " ")}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label>Last customer-visible update</label>
                            <input
                              name="lastCustomerUpdate"
                              className="form-input"
                              defaultValue={activeProject.lastCustomerUpdate || ""}
                            />
                          </div>
                        </div>
                        <div>
                          <label>External dependency / blocker note (visible to client)</label>
                          <input
                            name="externalDependencyNote"
                            className="form-input"
                            placeholder="e.g. Awaiting Google video verification review"
                            defaultValue={activeProject.externalDependencyNote || ""}
                          />
                        </div>
                        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                          <button className="btn btn-secondary" type="submit" disabled={busy}>
                            Save Project Status
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary"
                            disabled={busy}
                            onClick={() =>
                              patchProject(
                                activeProject.id,
                                {
                                  action: "update_project_status",
                                  status: "ready_for_approval",
                                  lastCustomerUpdate:
                                    "Deliverables uploaded and ready for final client review & sign-off.",
                                },
                                "Project marked ready for final client approval.",
                              )
                            }
                          >
                            Mark Ready for Approval
                          </button>
                          <button
                            type="button"
                            className="btn btn-primary"
                            disabled={busy}
                            onClick={() =>
                              patchProject(
                                activeProject.id,
                                {
                                  action: "update_project_status",
                                  status: "completed",
                                  lastCustomerUpdate:
                                    "All project phases approved and completed. Final deliverables are available in your portal.",
                                },
                                "Project approved and marked Completed.",
                              )
                            }
                          >
                            Approve &amp; Complete Project
                          </button>
                        </div>
                      </form>
                    </div>
                  )}
                </div>

                {/* Phases & Tasks */}
                {activeProject && (
                  <div className="portal-card">
                    <h3>Phases &amp; Tasks</h3>
                    <div style={{ marginTop: 14 }}>
                      {activeProject.phases.map((ph: any) => (
                        <div className="portal-phase-item" key={ph.id}>
                          <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
                            <strong>
                              Phase {ph.phaseNumber}: {ph.name}
                            </strong>
                            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                              <select
                                value={ph.status}
                                onChange={(e) =>
                                  patchProject(
                                    activeProject.id,
                                    {
                                      action: "update_phase",
                                      phaseId: ph.id,
                                      status: e.target.value,
                                    },
                                    `Phase ${ph.phaseNumber} updated.`,
                                  )
                                }
                                style={{ minHeight: 36, padding: "4px 8px", width: "auto" }}
                              >
                                {[
                                  "pending",
                                  "in_progress",
                                  "awaiting_customer",
                                  "awaiting_google",
                                  "completed",
                                  "skipped",
                                ].map((st) => (
                                  <option key={st} value={st}>
                                    {st.replace(/_/g, " ")}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>

                          {ph.tasks.map((t: any) => (
                            <div className="portal-task-row" key={t.id}>
                              <div style={{ flex: 1 }}>
                                <div style={{ fontWeight: 700, fontSize: 13 }}>
                                  {t.title}{" "}
                                  {!t.customerVisible && (
                                    <span className="p2-badge p2-badge-warn">Internal only</span>
                                  )}
                                  {t.createdByRole === "customer" && (
                                    <span className="p2-badge p2-badge-accent">Client Request</span>
                                  )}
                                </div>
                                {t.description && (
                                  <div style={{ fontSize: 12, color: "#59645c", marginTop: 4 }}>
                                    {t.description}
                                  </div>
                                )}
                                {t.internalNotes && (
                                  <div style={{ fontSize: 11.5, color: "#825b14", marginTop: 4 }}>
                                    Private Staff Note: {t.internalNotes}
                                  </div>
                                )}
                              </div>
                              <select
                                value={t.status}
                                onChange={(e) =>
                                  patchProject(
                                    activeProject.id,
                                    {
                                      action: "update_task",
                                      taskId: t.id,
                                      status: e.target.value,
                                    },
                                    `Task "${t.title}" updated.`,
                                  )
                                }
                                style={{ minHeight: 36, padding: "4px 8px", width: "auto" }}
                              >
                                {[
                                  "pending",
                                  "in_progress",
                                  "awaiting_customer",
                                  "awaiting_google",
                                  "blocked",
                                  "review",
                                  "complete",
                                  "skipped",
                                ].map((st) => (
                                  <option key={st} value={st}>
                                    {st.replace(/_/g, " ")}
                                  </option>
                                ))}
                              </select>
                            </div>
                          ))}
                        </div>
                      ))}
                    </div>

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const form = e.currentTarget;
                        const fd = new FormData(form);
                        patchProject(
                          activeProject.id,
                          {
                            action: "create_task",
                            phaseId: fd.get("phaseId"),
                            title: fd.get("title"),
                            taskType: fd.get("taskType"),
                            priority: fd.get("priority"),
                            weight: Number(fd.get("weight") || 10),
                            customerVisible: fd.get("customerVisible") === "true",
                            description: fd.get("description") || "",
                          },
                          "Task added to project phase.",
                        );
                        form.reset();
                      }}
                      style={{ marginTop: 18, paddingTop: 16, borderTop: "1px solid #edf0ea", display: "grid", gap: 10 }}
                    >
                      <strong style={{ fontSize: 13 }}>Add Agency Task or Milestone</strong>
                      <div className="form-grid">
                        <select name="phaseId" required>
                          {activeProject.phases.map((ph: any) => (
                            <option key={ph.id} value={ph.id}>
                              Phase {ph.phaseNumber}: {ph.name}
                            </option>
                          ))}
                        </select>
                        <select name="taskType" defaultValue="agency_work">
                          <option value="agency_work">Agency Task</option>
                          <option value="approval">Approval Milestone</option>
                          <option value="document_request">Document Request</option>
                          <option value="client_request">Client Request</option>
                        </select>
                      </div>
                      <input
                        name="title"
                        className="form-input"
                        required
                        placeholder="Task title (e.g. Publish secondary Google Business Profile categories)"
                      />
                      <div className="form-grid">
                        <select name="priority" defaultValue="medium">
                          <option value="low">Low Priority</option>
                          <option value="medium">Medium Priority</option>
                          <option value="high">High Priority</option>
                          <option value="urgent">Urgent</option>
                        </select>
                        <select name="customerVisible" defaultValue="true">
                          <option value="true">Visible to Client</option>
                          <option value="false">Internal Staff Only</option>
                        </select>
                      </div>
                      <input
                        name="description"
                        className="form-input"
                        placeholder="Optional deliverable summary..."
                      />
                      <button className="btn btn-secondary" type="submit" disabled={busy}>
                        Add Task to Phase
                      </button>
                    </form>
                  </div>
                )}
              </div>

              {/* Right Column: Upload Snapshots/PDF/Excel, Onboarding Review, Approvals, Metrics */}
              {activeProject && (
                <div style={{ display: "grid", gap: 18 }}>
                  {/* Upload Snapshot / PDF / Excel */}
                  <div className="portal-card">
                    <span className="eyebrow">UPLOAD PHASE EVIDENCE</span>
                    <h3 style={{ marginTop: 6 }}>Upload Snapshot, PDF, or Excel</h3>
                    <form onSubmit={handleAdminUpload} style={{ display: "grid", gap: 10, marginTop: 12 }}>
                      <select name="phaseId" required>
                        {activeProject.phases.map((ph: any) => (
                          <option key={ph.id} value={ph.id}>
                            Phase {ph.phaseNumber}: {ph.name}
                          </option>
                        ))}
                      </select>
                      <select name="category" defaultValue="phase_snapshot">
                        <option value="phase_snapshot">Profile Snapshot (PNG/JPG)</option>
                        <option value="pdf_report">PDF Report</option>
                        <option value="excel_data">Excel / CSV Data Sheet</option>
                        <option value="before_after_evidence">Before &amp; After Evidence</option>
                      </select>
                      <input
                        name="title"
                        className="form-input"
                        required
                        placeholder="Title (e.g. Phase 2 Baseline Report.pdf)"
                      />
                      <select name="customerVisible" defaultValue="true">
                        <option value="true">Visible to Customer</option>
                        <option value="false">Internal Staff Only</option>
                      </select>
                      <input type="file" name="file" required />
                      <button className="btn btn-primary" type="submit" disabled={busy}>
                        Upload Deliverable <Icon size={15} />
                      </button>
                    </form>

                    {(activeProject.attachments || []).length > 0 && (
                      <div style={{ marginTop: 14, paddingTop: 12, borderTop: "1px solid #edf0ea", display: "grid", gap: 8 }}>
                        <strong style={{ fontSize: 12.5 }}>
                          Uploaded Deliverables ({activeProject.attachments.length})
                        </strong>
                        {activeProject.attachments.map((att: any) => (
                          <div
                            key={att.id}
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                              gap: 8,
                              fontSize: 12,
                              padding: "8px 10px",
                              background: "#f6f8f4",
                              borderRadius: 8,
                            }}
                          >
                            <div>
                              <strong>{att.title || att.fileName}</strong>{" "}
                              {!att.customerVisible && (
                                <span className="p2-badge p2-badge-warn">Internal</span>
                              )}
                            </div>
                            <a
                              href={`/api/files/${att.id}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{ color: "#076f62", fontWeight: 700 }}
                            >
                              Download
                            </a>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Manual Metrics Entry */}
                  <div className="portal-card">
                    <span className="eyebrow">MANUAL VISIBILITY METRICS</span>
                    <h3 style={{ marginTop: 6 }}>Record snapshot metrics</h3>
                    <form onSubmit={handleAddMetric} style={{ display: "grid", gap: 10, marginTop: 12 }}>
                      <input
                        name="snapshotLabel"
                        className="form-input"
                        required
                        placeholder="Baseline or Month 1"
                      />
                      <input
                        name="metricDate"
                        type="date"
                        className="form-input"
                        required
                        defaultValue={new Date().toISOString().slice(0, 10)}
                      />
                      <div className="form-grid">
                        <input name="profileViews" type="number" className="form-input" placeholder="Profile views" />
                        <input name="callClicks" type="number" className="form-input" placeholder="Call clicks" />
                      </div>
                      <div className="form-grid">
                        <input name="websiteClicks" type="number" className="form-input" placeholder="Website clicks" />
                        <input name="trackedKeywordsCount" type="number" className="form-input" placeholder="Tracked keywords" />
                      </div>
                      <input name="avgLocalPackRank" className="form-input" placeholder="Avg pack position (e.g. Top 5)" />
                      <button className="btn btn-secondary" type="submit" disabled={busy}>
                        Save Metrics Snapshot
                      </button>
                    </form>
                  </div>

                  {/* Onboarding Review & Approvals */}
                  <div className="portal-card">
                    <span className="eyebrow">ONBOARDING &amp; CLIENT APPROVALS</span>
                    <div style={{ marginTop: 8, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <strong>Onboarding Status:</strong>
                      <StatusBadge status={activeProject.onboarding?.status || "draft"} />
                    </div>
                    {activeProject.onboarding?.data && (
                      <pre
                        style={{
                          marginTop: 10,
                          padding: 10,
                          borderRadius: 8,
                          background: "#f6f8f4",
                          fontSize: 11,
                          maxHeight: 160,
                          overflow: "auto",
                        }}
                      >
                        {JSON.stringify(activeProject.onboarding.data, null, 2)}
                      </pre>
                    )}
                    <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
                      <button
                        type="button"
                        className="btn btn-primary"
                        disabled={busy}
                        onClick={() =>
                          patchProject(
                            activeProject.id,
                            { action: "approve_onboarding" },
                            "Onboarding approved; project moved to In Progress.",
                          )
                        }
                      >
                        Approve Onboarding
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        disabled={busy}
                        onClick={() => {
                          const note = window.prompt(
                            "Enter missing onboarding details needed (form will NOT reset):",
                          );
                          if (note) {
                            patchProject(
                              activeProject.id,
                              {
                                action: "request_onboarding_details",
                                missingDetailsNote: note,
                              },
                              "Requested missing details from customer.",
                            );
                          }
                        }}
                      >
                        Request Missing Details
                      </button>
                    </div>

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const form = e.currentTarget;
                        const fd = new FormData(form);
                        patchProject(
                          activeProject.id,
                          {
                            action: "create_approval",
                            approvalType: fd.get("approvalType"),
                            title: fd.get("title"),
                            proposedContent: fd.get("proposedContent"),
                          },
                          "Approval request sent to client.",
                        );
                        form.reset();
                      }}
                      style={{ marginTop: 16, paddingTop: 14, borderTop: "1px solid #edf0ea", display: "grid", gap: 8 }}
                    >
                      <strong style={{ fontSize: 13 }}>Request client approval</strong>
                      <select name="approvalType" defaultValue="description">
                        <option value="description">Business Description Copy</option>
                        <option value="categories">Categories &amp; Services</option>
                        <option value="seo_changes">Website / Local SEO Changes</option>
                        <option value="final_delivery">Final Delivery &amp; Handover</option>
                      </select>
                      <input name="title" className="form-input" required placeholder="Approval title" />
                      <textarea name="proposedContent" className="form-textarea" rows={3} required placeholder="Content for client sign-off..." />
                      <button className="btn btn-secondary" type="submit" disabled={busy}>
                        Send Approval Request
                      </button>
                    </form>

                    {(activeProject.approvals || []).length > 0 && (
                      <div style={{ marginTop: 14, paddingTop: 12, borderTop: "1px solid #edf0ea", display: "grid", gap: 8 }}>
                        <strong style={{ fontSize: 12.5 }}>
                          Client Approval Requests ({activeProject.approvals.length})
                        </strong>
                        {activeProject.approvals.map((appr: any) => (
                          <div
                            key={appr.id}
                            style={{
                              padding: 10,
                              borderRadius: 8,
                              background: "#f6f8f4",
                              border: "1px solid #dde3dd",
                              fontSize: 12,
                            }}
                          >
                            <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center" }}>
                              <strong>{appr.title}</strong>
                              <StatusBadge status={appr.status} />
                            </div>
                            {appr.customerComment && (
                              <div style={{ marginTop: 4, color: "#59645c" }}>
                                Client comment: {appr.customerComment}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {tab === "crm" && (
        <div style={{ display: "grid", gap: 18 }}>
          {(data?.leads || []).length === 0 ? (
            <div className="portal-card">No CRM leads logged yet.</div>
          ) : (
            (data?.leads || []).map((lead: any) => (
              <div className="portal-card" key={lead.id}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                  <div>
                    <span className="p2-badge">{lead.leadCode}</span>{" "}
                    <span className="p2-badge">{lead.source.replace(/_/g, " ")}</span>{" "}
                    <StatusBadge status={lead.status} />
                    <h3 style={{ marginTop: 8 }}>{lead.businessName}</h3>
                    <p style={{ fontSize: 13, color: "#59645c" }}>
                      {lead.contactName} ({lead.email}) • {lead.countryCode} •{" "}
                      {lead.cityServiceArea || "N/A"} • Need: {lead.currentNeed || "N/A"}
                    </p>
                  </div>
                  <div>
                    <select
                      value={lead.status}
                      onChange={(e) => handleLeadStatus(lead.id, e.target.value)}
                      style={{ minHeight: 38, padding: "4px 10px" }}
                    >
                      {["new", "qualified", "consultation_booked", "proposal_sent", "won", "lost"].map(
                        (st) => (
                          <option key={st} value={st}>
                            {st.replace(/_/g, " ")}
                          </option>
                        ),
                      )}
                    </select>
                  </div>
                </div>

                {lead.auditScore !== null && lead.auditScore !== undefined && (
                  <p style={{ fontSize: 13, marginTop: 8 }}>
                    <strong>Preliminary Audit Score:</strong> {lead.auditScore}/100 •{" "}
                    Website: {lead.websiteUrl || "None"}
                  </p>
                )}

                <form
                  onSubmit={(e) => handleSendProposal(e, lead.id)}
                  style={{
                    marginTop: 14,
                    paddingTop: 14,
                    borderTop: "1px solid #edf0ea",
                    display: "grid",
                    gap: 10,
                  }}
                >
                  <strong style={{ fontSize: 12.5 }}>Send Proposal &amp; Checkout Link</strong>
                  <div className="form-grid" style={{ gridTemplateColumns: "1fr 0.7fr 0.7fr" }}>
                    <select name="packageSlug" defaultValue={lead.recommendedPackageSlug || "business-optimize"}>
                      <option value="business-launch">Business Launch</option>
                      <option value="business-optimize">Business Optimize</option>
                      <option value="business-growth">Business Growth</option>
                    </select>
                    <select name="countryCode" defaultValue={lead.countryCode === "CA" ? "CA" : "US"}>
                      <option value="US">US (USD)</option>
                      <option value="CA">Canada (CAD)</option>
                    </select>
                    <input
                      name="amountDollars"
                      type="number"
                      className="form-input"
                      defaultValue="399"
                      placeholder="Amount"
                    />
                  </div>
                  <input
                    name="scopeSummary"
                    className="form-input"
                    required
                    placeholder="Scope summary sent in proposal email..."
                  />
                  <button className="btn btn-secondary" type="submit" disabled={busy}>
                    Email Proposal &amp; Checkout Link
                  </button>
                </form>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "support" && (
        <div style={{ display: "grid", gap: 16 }}>
          {allTickets.length === 0 ? (
            <div className="portal-card">No support tickets or complaints yet.</div>
          ) : (
            allTickets.map((tk: any) => (
              <AdminTicketCard
                key={tk.id}
                ticket={tk}
                busy={busy}
                onStatus={(status) =>
                  patchProject(
                    tk.projectId,
                    { action: "update_ticket", ticketId: tk.id, status },
                    `Ticket ${tk.ticketCode} marked ${status}.`,
                  )
                }
                onReply={(body, isInternal) =>
                  handleTicketReply(tk.projectId, tk.id, body, isInternal)
                }
              />
            ))
          )}
        </div>
      )}

      {tab === "finance" && (
        <div style={{ display: "grid", gap: 20 }}>
          <div className="portal-card">
            <h3>Orders &amp; PayPal Webhooks</h3>
            <div className="p2-table-wrap" style={{ marginTop: 12 }}>
              <table className="p2-table">
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Status</th>
                    <th>Total</th>
                    <th>Country</th>
                    <th>Created</th>
                  </tr>
                </thead>
                <tbody>
                  {(data?.orders || []).map((o: any) => (
                    <tr key={o.id}>
                      <td><strong>{o.orderCode}</strong></td>
                      <td><StatusBadge status={o.status} /></td>
                      <td>{formatCents(o.totalCents, o.currency)}</td>
                      <td>{o.countryCode}</td>
                      <td>{new Date(o.createdAt).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="portal-card">
            <h3>Recent Webhook Events (Idempotency Log)</h3>
            <div className="p2-table-wrap" style={{ marginTop: 12 }}>
              <table className="p2-table">
                <thead>
                  <tr>
                    <th>Provider Event</th>
                    <th>Type</th>
                    <th>Status</th>
                    <th>Received</th>
                  </tr>
                </thead>
                <tbody>
                  {(data?.webhookEvents || []).map((ev: any) => (
                    <tr key={ev.id}>
                      <td>{ev.providerEventId}</td>
                      <td>{ev.eventType}</td>
                      <td><StatusBadge status={ev.status} /></td>
                      <td>{new Date(ev.createdAt).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function AdminTicketCard({
  ticket,
  busy,
  onStatus,
  onReply,
}: {
  ticket: any;
  busy: boolean;
  onStatus: (status: string) => void;
  onReply: (body: string, isInternal: boolean) => void;
}) {
  const [reply, setReply] = useState("");
  const [isInternal, setIsInternal] = useState(false);

  return (
    <div className="portal-card">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10, flexWrap: "wrap" }}>
        <div>
          <span className="p2-badge">{ticket.ticketCode}</span>{" "}
          <span className="p2-badge">{ticket.projectCode}</span>{" "}
          <span className="p2-badge p2-badge-warn">{ticket.category}</span>
          <h3 style={{ marginTop: 8 }}>{ticket.subject}</h3>
        </div>
        <select
          value={ticket.status}
          onChange={(e) => onStatus(e.target.value)}
          style={{ minHeight: 36, height: 38, padding: "4px 10px", width: "auto" }}
        >
          {["open", "in_progress", "awaiting_customer", "resolved", "closed"].map((st) => (
            <option key={st} value={st}>
              {st.replace(/_/g, " ")}
            </option>
          ))}
        </select>
      </div>

      <div style={{ marginTop: 12, display: "grid", gap: 8 }}>
        {(ticket.messages || []).map((m: any) => (
          <div
            key={m.id}
            style={{
              padding: 10,
              borderRadius: 8,
              background: m.isInternalNote ? "#fffaf0" : "#f6f8f4",
              border: "1px solid #dde3dd",
              fontSize: 12.5,
            }}
          >
            <strong>
              {m.senderName} ({m.isInternalNote ? "Internal Staff Note" : m.senderRole}):
            </strong>{" "}
            {m.body}
          </div>
        ))}
      </div>

      <div style={{ marginTop: 12, display: "grid", gap: 8 }}>
        <input
          className="form-input"
          placeholder="Reply to customer or leave private internal note..."
          value={reply}
          onChange={(e) => setReply(e.target.value)}
        />
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
          <label style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 0 }}>
            <input
              type="checkbox"
              checked={isInternal}
              onChange={(e) => setIsInternal(e.target.checked)}
            />
            <span>Private internal staff note (hidden from customer)</span>
          </label>
          <button
            type="button"
            className="btn btn-primary"
            disabled={busy || !reply.trim()}
            onClick={() => {
              onReply(reply, isInternal);
              setReply("");
            }}
          >
            Post Message
          </button>
        </div>
      </div>
    </div>
  );
}
