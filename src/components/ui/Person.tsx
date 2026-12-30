import { User } from "lucide-react";
import { cn } from "~/lib/utils";

// White on each of them is at least 5:1.
const COLORS = ["#0055cc", "#206a83", "#216e4e", "#5e4db2", "#943d73", "#a54800"];

const colorOf = (name: string) =>
  COLORS[[...name].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) % 9973, 0) % COLORS.length];

/** The initials of a person, or an empty place while nobody is known. */
export function Avatar({ name, className }: { name?: string | null; className?: string }) {
  const initials = name?.split(/\s+/).slice(0, 2).map((word) => word[0]).join("").toUpperCase();
  return (
    <span
      aria-hidden="true"
      style={name ? { backgroundColor: colorOf(name) } : undefined}
      className={cn(
        "inline-grid size-6 shrink-0 place-items-center rounded-full text-xs font-semibold leading-none tracking-tight text-white",
        !name && "bg-neutral text-muted-foreground",
        className,
      )}
    >
      {initials ?? <User className="size-3.5" />}
    </span>
  );
}

/** A picture and a name. Where the name does not fit, it stays for a screen reader and as a hint. */
export function Person({ name, nobody, nameClass }: { name?: string | null; nobody: string; nameClass?: string }) {
  return (
    <span className="inline-flex max-w-full items-center gap-2" title={name ?? nobody}>
      <Avatar name={name} />
      <span className={cn("truncate", !name && "text-subtle", nameClass)}>{name ?? nobody}</span>
    </span>
  );
}
