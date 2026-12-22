import type { ReactNode } from "react";

/** Title block at the top of every admin page. */
export default function PageHeader({
  title,
  description,
  eyebrow,
  actions,
}: {
  title: string;
  description?: ReactNode;
  eyebrow?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="adm-page-head">
      <div>
        {eyebrow ? <p className="adm-eyebrow">{eyebrow}</p> : null}
        <h1 className="adm-title">{title}</h1>
        {description ? <p className="adm-subtitle">{description}</p> : null}
      </div>
      {actions ? <div className="adm-actions">{actions}</div> : null}
    </div>
  );
}
