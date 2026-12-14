export function BrandLogo({ size = "sm" }: { size?: "sm" | "md" }) {
  return (
    <span
      className={
        size === "md"
          ? "font-logo text-[32px] font-bold leading-none tracking-[-0.03em] text-foreground sm:text-[38px]"
          : "font-logo text-[25px] font-bold leading-none tracking-[-0.03em] text-foreground sm:text-[28px]"
      }
    >
      Timbo.
    </span>
  );
}
