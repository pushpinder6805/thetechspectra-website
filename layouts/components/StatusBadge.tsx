export default function StatusBadge({ status }: { status?: string | null }) {
  const s = (status || "pending").toLowerCase();
  const label = s.replace(/_/g, " ");

  let tone = "p2-badge";
  if (
    s === "complete" ||
    s === "completed" ||
    s === "approved" ||
    s === "paid" ||
    s === "active" ||
    s === "resolved" ||
    s === "won" ||
    s === "processed"
  ) {
    tone = "p2-badge p2-badge-success";
  } else if (
    s === "in_progress" ||
    s === "under_review" ||
    s === "qa" ||
    s === "submitted" ||
    s === "consultation_booked" ||
    s === "proposal_sent"
  ) {
    tone = "p2-badge p2-badge-accent";
  } else if (
    s === "awaiting_customer" ||
    s === "awaiting_google" ||
    s === "onboarding_pending" ||
    s === "ready_for_approval" ||
    s === "changes_requested" ||
    s === "past_due" ||
    s === "review" ||
    s === "open"
  ) {
    tone = "p2-badge p2-badge-warn";
  } else if (
    s === "blocked" ||
    s === "failed" ||
    s === "cancelled" ||
    s === "lost"
  ) {
    tone = "p2-badge p2-badge-danger";
  }

  return (
    <span className={tone} style={{ textTransform: "capitalize" }}>
      {label}
    </span>
  );
}
