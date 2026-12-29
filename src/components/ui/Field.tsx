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
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className="font-medium">
        {label}
        {required && <span aria-hidden="true"> *</span>}
      </label>
      {children}
      {(error ?? note) && (
        <p id={`${id}-note`} className={error ? "text-destructive" : "text-dust"}>
          {error ?? note}
        </p>
      )}
    </div>
  );
}
