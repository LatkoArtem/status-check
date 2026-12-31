import { CircleAlert } from "lucide-react";
import { Field } from "~/components/ui/Field";

export function AuthField({
  label,
  error,
  ...props
}: { id: string; label: string; error?: string } & React.ComponentProps<"input">) {
  return (
    <Field id={props.id} label={label} error={error}>
      <input
        required
        aria-invalid={!!error}
        aria-describedby={error && `${props.id}-note`}
        className="input !min-h-10"
        {...props}
      />
    </Field>
  );
}

/** What is wrong with the whole form. An error of one field stands under that field. */
export function FormError({ children }: { children: React.ReactNode }) {
  return (
    <p
      role="alert"
      data-status="expired"
      className="flex items-start gap-2 rounded-sm bg-(--s-soft) px-3 py-2 text-sm text-(--s-text)"
    >
      <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      {children}
    </p>
  );
}
