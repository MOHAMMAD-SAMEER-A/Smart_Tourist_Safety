export function PanelSkeleton({ height = 'h-64' }: { height?: string }) {
  return (
    <div
      className={`panel p-5 animate-pulse space-y-3 ${height}`}
      role="status"
      aria-label="Loading module"
    >
      <div className="h-4 w-1/3 bg-surface-muted rounded" />
      <div className="h-3 w-2/3 bg-surface-muted rounded" />
      <div className="flex-1 h-32 bg-surface-elevated rounded-xl mt-4" />
    </div>
  );
}
