const LoadingSpinner = () => {
  return (
    <div role="status" aria-live="polite" className="flex min-h-40 items-center justify-center bg-surface dark:bg-slate-950">
      <div className="flex flex-col items-center gap-4">
        <div aria-hidden="true" className="h-10 w-10 motion-safe:animate-spin rounded-full border-4 border-primary/20 border-t-primary" />
        <p className="text-sm font-semibold text-muted dark:text-slate-300">Loading PawAdopt...</p>
      </div>
    </div>
  );
};

export default LoadingSpinner;
