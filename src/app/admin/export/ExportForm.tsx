"use client";

import { useState } from "react";
import { Field, INPUT_CLASS } from "@/components/ui/form";
import type { ExportCategoryOption, ExportCountBucket, ExportStatus } from "@/lib/db/export";

const SELECT_CLASS = `${INPUT_CLASS} bg-charcoal text-off-white [color-scheme:dark]`;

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
      <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="card-bento p-4">
            <dt className="text-xs font-semibold uppercase tracking-wider text-light-grey">
              {stat.label}
            </dt>
            <dd className="mt-1 font-display text-2xl text-off-white">{stat.value}</dd>
          </div>
        ))}
      </dl>

      <form
        method="GET"
        action="/admin/api/export-csv"
        className="card-bento mt-8 max-w-xl space-y-5 p-6 sm:p-8"
      >
        <div>
          <h2 className="font-display text-xl text-off-white">Download CSV</h2>
          <p className="mt-1 text-sm text-light-grey">
            Choose optional filters below. Leave both set to &ldquo;All&rdquo; to export every
            registration (one row per member).
          </p>
        </div>

        <Field label="Category">
          <select
            name="category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className={SELECT_CLASS}
          >
            <option value="" className="bg-charcoal text-off-white">
              All categories
            </option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.slug} className="bg-charcoal text-off-white">
                {cat.name}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Status">
          <select
            name="status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className={SELECT_CLASS}
          >
            <option value="" className="bg-charcoal text-off-white">
              All statuses
            </option>
            <option value="pending" className="bg-charcoal text-off-white">
              Pending
            </option>
            <option value="approved" className="bg-charcoal text-off-white">
              Approved
            </option>
            <option value="rejected" className="bg-charcoal text-off-white">
              Rejected
            </option>
          </select>
        </Field>

        <div className="pt-2">
          <button type="submit" className="btn-blade btn-blade--solid">
            Download CSV ({total} {total === 1 ? "team" : "teams"})
          </button>
        </div>

        <p className="text-xs text-light-grey">
          This file contains personal data (emails, phone numbers, and student IDs). Every export is
          recorded in the admin audit log and is never cached.
        </p>
      </form>
    </>
  );
}
