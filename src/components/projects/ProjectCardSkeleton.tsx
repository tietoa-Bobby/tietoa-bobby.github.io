/** Loading placeholder matching ProjectCard's footprint to avoid layout shift. */
export default function ProjectCardSkeleton() {
  return (
    <div className="glass flex h-full flex-col rounded-2xl p-6" aria-hidden="true">
      <div className="flex items-start justify-between gap-3">
        <div className="skeleton h-5 w-1/2 rounded" />
        <div className="skeleton h-4 w-8 rounded" />
      </div>
      <div className="mt-4 space-y-2">
        <div className="skeleton h-3 w-full rounded" />
        <div className="skeleton h-3 w-11/12 rounded" />
        <div className="skeleton h-3 w-2/3 rounded" />
      </div>
      <div className="mt-6 flex items-center justify-between">
        <div className="skeleton h-3 w-24 rounded" />
        <div className="skeleton h-7 w-24 rounded-full" />
      </div>
    </div>
  );
}
