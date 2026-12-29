export function AuthField({
  label,
  ...props
}: { id: string; label: string } & React.ComponentProps<"input">) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={props.id} className="block font-medium">
        {label}
      </label>
      <input required className="input" {...props} />
    </div>
  );
}

export function FormError({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="rounded-md border border-destructive px-3 py-2 text-destructive">
      {children}
    </p>
  );
}
