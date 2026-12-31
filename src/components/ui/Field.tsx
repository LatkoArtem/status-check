import { CircleAlert, TriangleAlert } from "lucide-react";

/** A label above its control, and below it an error or a note. */
export function Field({
  id,
  label,
  required,
  error,
  note,
  children,
}: {
  id: string;
  label: string;
  required?: boolean;
  error?: string;
  note?: string;
  children: React.ReactNode;
}) {
  const Icon = error ? CircleAlert : TriangleAlert;
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <label htmlFor={id} className="text-sm font-semibold text-muted-foreground">
        {label}
        {required && (
          <span aria-hidden="true" className="text-destructive">
            {" *"}
          </span>
        )}
      </label>
      {children}
      {(error ?? note) && (
        <p
          id={`${id}-note`}
          className={`flex items-start gap-1.5 text-sm ${error ? "text-destructive" : "text-warning"}`}
        >
          <Icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {error ?? note}
        </p>
      )}
    </div>
  );
}
