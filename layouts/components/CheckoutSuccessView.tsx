"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Icon from "@components/Icon";
import { formatCents } from "@lib/catalog";

export default function CheckoutSuccessView({
  token = "",
  subscriptionId = "",
  orderCode = "",
}: {
  token?: string;
  subscriptionId?: string;
  orderCode?: string;
}) {
  const [state, setState] = useState<{
    loading: boolean;
    error: string;
    data: any;
  }>({ loading: true, error: "", data: null });

  useEffect(() => {
    if (!token && !subscriptionId) {
      setState({
        loading: false,
        error: "Missing PayPal payment or subscription reference.",
        data: null,
      });
      return;
    }

    const params = new URLSearchParams();
    if (token) params.set("token", token);
    if (subscriptionId) params.set("subscription_id", subscriptionId);
    if (orderCode) params.set("order_code", orderCode);

    let active = true;
    fetch(`/api/checkout?${params.toString()}`)
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Verification failed");
        return json;
      })
      .then((data) => {
        if (active) setState({ loading: false, error: "", data });
      })
      .catch((err) => {
        if (active)
          setState({
            loading: false,
            error: err.message || "Unable to verify checkout.",
            data: null,
          });
      });

    return () => {
      active = false;
    };
  }, [token, subscriptionId, orderCode]);

  if (state.loading) {
    return (
      <div className="portal-card" style={{ maxWidth: 680, margin: "0 auto", textAlign: "center" }}>
        <span className="p2-badge p2-badge-accent">Verifying Payment</span>
        <h2 style={{ marginTop: 14 }}>Confirming your PayPal payment and building your workspace…</h2>
        <p style={{ marginTop: 10, fontSize: 14 }}>
          We verify and capture every order directly with PayPal and provision your Project ID, phases, and tasks.
        </p>
      </div>
    );
  }

  if (state.error || !state.data) {
    return (
      <div className="portal-card" style={{ maxWidth: 680, margin: "0 auto" }}>
        <span className="p2-badge p2-badge-danger">Payment Not Verified</span>
        <h2 style={{ marginTop: 14 }}>We could not verify this payment session</h2>
        <p style={{ marginTop: 10, fontSize: 14 }}>{state.error}</p>
        <div style={{ marginTop: 20, display: "flex", gap: 12 }}>
          <Link className="btn btn-primary" href="/checkout">
            Return to Checkout
          </Link>
          <Link className="btn btn-secondary" href="/contact">
            Contact Support
          </Link>
        </div>
      </div>
    );
  }

  const { data } = state;
  const paid = data.status === "paid";

  return (
    <div className="portal-card" style={{ maxWidth: 740, margin: "0 auto" }}>
      <span className={`p2-badge ${paid ? "p2-badge-success" : "p2-badge-warn"}`}>
        {paid ? "Payment Confirmed" : `Status: ${data.status}`}
      </span>
      <h1 style={{ marginTop: 14, fontSize: "clamp(28px, 3.6vw, 40px)" }}>
        {paid ? "Your local visibility workspace is ready." : "Order recorded — awaiting confirmation"}
      </h1>
      <p style={{ marginTop: 10, fontSize: 14.5 }}>
        Thank you, <strong>{data.businessName}</strong>. Below is your verified order and project record.
      </p>

      <div
        style={{
          marginTop: 22,
          padding: 20,
          borderRadius: 14,
          background: "#f5f9f6",
          border: "1px solid #cce0d6",
          display: "grid",
          gap: 10,
          fontSize: 14,
        }}
      >
        <div>
          <strong>Order ID:</strong> {data.orderCode}
        </div>
        <div>
          <strong>Amount:</strong> {formatCents(data.totalCents, data.currency)}
        </div>
        {data.project && (
          <div>
            <strong>Project ID:</strong> {data.project.projectCode} ({data.project.title})
          </div>
        )}
        <div>
          <strong>Portal email:</strong> {data.email}
        </div>
      </div>

      <div className="p2-banner-note" style={{ marginTop: 20 }}>
        <Icon name="shield" size={18} />
        <div>
          Sign in or register using <strong>{data.email}</strong> to access your client portal,
          complete Phase 1 onboarding, upload brand assets, and track deliverables.
        </div>
      </div>

      <div style={{ marginTop: 22, display: "flex", gap: 12, flexWrap: "wrap" }}>
        <Link
          className="btn btn-primary"
          href={`/signup?email=${encodeURIComponent(data.email || "")}&next=/dashboard`}
        >
          Create / Open Portal Account <Icon size={16} />
        </Link>
        <Link
          className="btn btn-secondary"
          href={`/login?email=${encodeURIComponent(data.email || "")}&next=/dashboard`}
        >
          Existing User? Sign In
        </Link>
      </div>
    </div>
  );
}
