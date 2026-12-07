"use client";

import Link from "next/link";
import { useState } from "react";
import Icon from "@components/Icon";
import { ADDONS, PACKAGES } from "@lib/catalog";

export default function PackageComparison({
  defaultRegion = "US",
  showAddons = true,
}: {
  defaultRegion?: "US" | "CA";
  showAddons?: boolean;
}) {
  const [region, setRegion] = useState<"US" | "CA">(defaultRegion);

  return (
    <div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 16,
          flexWrap: "wrap",
        }}
      >
        <div>
          <span className="eyebrow">TRANSPARENT PER-LOCATION PACKAGES</span>
          <h2 style={{ marginTop: 8 }}>Fixed-scope implementation &amp; ongoing growth</h2>
        </div>

        <div className="p2-country-bar" role="group" aria-label="Select billing country">
          <button
            type="button"
            className={`p2-country-btn ${region === "US" ? "is-active" : ""}`}
            onClick={() => setRegion("US")}
          >
            United States (US$)
          </button>
          <button
            type="button"
            className={`p2-country-btn ${region === "CA" ? "is-active" : ""}`}
            onClick={() => setRegion("CA")}
          >
            Canada (CA$)
          </button>
        </div>
      </div>

      <div className="p2-pricing-grid">
        {PACKAGES.map((pkg) => {
          const price = pkg.prices[region];
          const isFeatured = pkg.slug === "business-optimize";
          const href =
            pkg.billingType === "custom"
              ? `/book-consultation?need=poor_visibility&country=${region}&locations=4`
              : `/checkout?package=${pkg.slug}&country=${region}`;

          return (
            <article
              key={pkg.slug}
              className={`p2-price-card ${isFeatured ? "is-featured" : ""}`}
            >
              <div>
                <span
                  className={`p2-badge ${isFeatured ? "p2-badge-accent" : ""}`}
                >
                  {pkg.badge}
                </span>
              </div>
              <h3 style={{ marginTop: 14, fontSize: 20 }}>{pkg.name}</h3>
              <div className="p2-price-amount">{price.display}</div>
              <div className="p2-price-interval">
                {price.intervalLabel} • before applicable taxes
              </div>
              <p className="p2-price-desc">{pkg.summary}</p>
              <ul className="p2-price-list">
                {pkg.deliverables.map((item) => (
                  <li key={item}>
                    <Icon name="check" size={15} />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <Link
                href={href}
                className={`btn ${isFeatured ? "btn-primary" : "btn-secondary"}`}
              >
                {pkg.billingType === "custom"
                  ? "Request Custom Quote"
                  : "Select & Checkout"}
                <Icon size={16} />
              </Link>
            </article>
          );
        })}
      </div>

      <p style={{ marginTop: 14, fontSize: 12, color: "#59645c" }}>
        Prices shown are per location and exclude applicable taxes. Initial setup
        or major remediation is scoped separately from Business Growth if
        needed. Other regions receive a custom quotation after consultation.
      </p>

      {showAddons && (
        <div style={{ marginTop: 48 }}>
          <span className="eyebrow">OPTIONAL ADD-ON SERVICES</span>
          <h3 style={{ marginTop: 8, marginBottom: 16 }}>
            Targeted remediation, citations &amp; local landing pages
          </h3>
          <div className="p2-table-wrap">
            <table className="p2-table">
              <thead>
                <tr>
                  <th>Add-on Service</th>
                  <th>{region === "CA" ? "Canada Price (CA$)" : "US Price (US$)"}</th>
                  <th>Scope</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {ADDONS.map((addon) => (
                  <tr key={addon.slug}>
                    <td>
                      <strong>{addon.name}</strong>
                    </td>
                    <td>
                      <strong>
                        {region === "CA" ? addon.priceCaLabel : addon.priceUsLabel}
                      </strong>
                    </td>
                    <td>{addon.description}</td>
                    <td>
                      <Link
                        className="text-link"
                        href={
                          addon.billingType === "one_time"
                            ? `/checkout?package=business-optimize&country=${region}&addon=${addon.slug}`
                            : `/book-consultation?country=${region}`
                        }
                      >
                        {addon.billingType === "one_time" ? "Add to order" : "Consult"}{" "}
                        <Icon size={14} />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
