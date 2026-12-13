"use client";

import { Field, INPUT_CLASS } from "@/components/ui/form";
import type { ExportCategoryOption } from "@/lib/db/export";

export default function ExportForm({ categories }: { categories: ExportCategoryOption[] }) {
  return (
    <form
      method="GET"
      action="/admin/api/export-csv"
      className="card-bento mt-8 max-w-xl space-y-5 p-6 sm:p-8"
    >
      <div>
        <h2 className="font-display text-xl text-off-white">Download CSV</h2>
        <p className="mt-1 text-sm text-light-grey">
          Choose optional filters below. Leave both set to &ldquo;All&rdquo; to export every
          registration.
        </p>
      </div>

      <Field label="Category">
        <select name="category" defaultValue="" className={`${INPUT_CLASS} bg-charcoal`}>
          <option value="">All categories</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.slug}>
              {cat.name}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Status">
        <select name="status" defaultValue="" className={`${INPUT_CLASS} bg-charcoal`}>
          <option value="">All statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
      </Field>

      <div className="pt-2">
        <button type="submit" className="btn-blade btn-blade--solid">
          Download CSV
        </button>
      </div>

      <p className="text-xs text-light-grey">
        This file contains personal data (emails, phone numbers, and student IDs). Every export is
        recorded in the admin audit log and is never cached.
      </p>
    </form>
  );
}
