export function TimboLoader({
  fullScreen = false,
  className = "",
}: {
  fullScreen?: boolean;
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Cargando"
      className={
        fullScreen
          ? `fixed inset-0 z-50 flex items-center justify-center bg-background ${className}`
          : `flex min-h-[55dvh] w-full items-center justify-center ${className}`
      }
    >
      <div className="relative flex items-baseline select-none">
        <span className="timbo-splash-t timbo-splash-t--loop font-logo text-[116px] font-bold leading-none tracking-[-0.04em] text-foreground">
          T
        </span>
        <span className="timbo-splash-ball timbo-splash-ball--loop -ml-[2px] inline-block size-[21px] rounded-full bg-foreground" />
      </div>
    </div>
  );
}
