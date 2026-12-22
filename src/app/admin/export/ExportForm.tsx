"use client";

import { useState } from "react";
import { AdminField } from "@/components/admin/forms";
import Icon from "@/components/admin/icons";
import type { ExportCategoryOption, ExportCountBucket, ExportStatus } from "@/lib/db/export";

export default function ExportForm({
  categories,
  buckets,
}: {
  categories: ExportCategoryOption[];
  buckets: ExportCountBucket[];
}) {
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");

  const matchingBuckets = buckets.filter(
    (b) => (!category || b.category_slug === category) && (!status || b.status === status)
  );

  const countFor = (st: ExportStatus) =>
    matchingBuckets.filter((b) => b.status === st).reduce((sum, b) => sum + b.count, 0);

  const total = matchingBuckets.reduce((sum, b) => sum + b.count, 0);
  const stats = [
    { label: "Matching teams", value: total },
    { label: "Pending", value: countFor("pending") },
    { label: "Approved", value: countFor("approved") },
    { label: "Rejected", value: countFor("rejected") },
  ];

  return (
    <>
      <dl className="adm-grid adm-grid--stats">
        {stats.map((stat) => (
          <div key={stat.label} className="adm-card adm-stat">
            <dt className="adm-stat-label">{stat.label}</dt>
            <dd className="adm-stat-value">
              {stat.value}
            </dd>
          </div>
        ))}
      </dl>

      <form method="GET" action="/admin/api/export-csv" className="adm-card adm-card-pad adm-stack adm-form-narrow">
        <div>
          <h2 className="adm-card-title">Download CSV</h2>
          <p className="adm-card-sub">
            Choose optional filters below. Leave both set to &ldquo;All&rdquo; to export every registration (one row per
            member).
          </p>
        </div>

        <AdminField label="Category">
          <select name="category" value={category} onChange={(e) => setCategory(e.target.value)} className="adm-input">
            <option value="">All categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.slug}>
                {cat.name}
              </option>
            ))}
          </select>
        </AdminField>

        <AdminField label="Status">
          <select name="status" value={status} onChange={(e) => setStatus(e.target.value)} className="adm-input">
            <option value="">All statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </AdminField>

        <div>
          <button type="submit" className="adm-btn">
            <Icon name="export" size={16} />
            Export CSV ({total} {total === 1 ? "team" : "teams"})
          </button>
        </div>

        <p className="adm-note">
          This file contains personal data (emails, phone numbers, and student IDs). Every export is recorded in the
          admin audit log and is never cached.
        </p>
      </form>
    </>
  );
}
