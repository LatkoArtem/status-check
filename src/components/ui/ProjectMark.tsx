/** The colour of a project. Its name is always next to it. */
export const ProjectMark = ({ color }: { color: string }) => (
  <span aria-hidden="true" className="size-3 shrink-0 rounded-[3px]" style={{ backgroundColor: color }} />
);

export const ProjectName = ({ name, color }: { name: string; color: string }) => (
  <span className="inline-flex max-w-full items-center gap-2" title={name}>
    <ProjectMark color={color} />
    <span className="truncate">{name}</span>
  </span>
);
