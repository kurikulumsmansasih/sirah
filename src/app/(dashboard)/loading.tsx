export default function DashboardLoading() {
  return (
    <div className="animate-pulse space-y-4">
      <div className="h-24 rounded-2xl bg-emerald-900/10" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="h-24 rounded-2xl bg-slate-200/80" />
        <div className="h-24 rounded-2xl bg-slate-200/80" />
        <div className="h-24 rounded-2xl bg-slate-200/80" />
        <div className="h-24 rounded-2xl bg-slate-200/80" />
      </div>
      <div className="h-64 rounded-2xl bg-slate-200/70" />
    </div>
  );
}
