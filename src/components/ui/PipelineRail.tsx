import { forwardRef } from "react";

/**
 * The timeline's connector, lit like StarBorder: a resting track, an orange
 * trail with pulses flowing along it, and a sparkling star at its leading end.
 * Position, length and --pipe-progress are set by the Timeline.
 */
const PipelineRail = forwardRef<HTMLDivElement>(function PipelineRail(_, ref) {
  return (
    <div ref={ref} aria-hidden className="pointer-events-none absolute bg-white/10">
      {/* Filled part */}
      <div className="absolute left-0 top-0 h-full w-[calc(var(--pipe-progress,0)*100%)] overflow-hidden bg-gradient-to-r from-orange/30 to-orange">
        <span className="pipe-flow motion-reduce:hidden" />
      </div>

      {/* Star at the head */}
      <span className="absolute left-[calc(var(--pipe-progress,0)*100%)] top-1/2">
        <span className="absolute -left-5 -top-5 h-10 w-10 rounded-full bg-[radial-gradient(circle,rgba(255,107,26,0.75),transparent_65%)]" />
        <span className="absolute -left-2.5 -top-px h-0.5 w-5 animate-pulse bg-gradient-to-r from-transparent via-white to-transparent" />
        <span className="absolute -left-px -top-2.5 h-5 w-0.5 animate-pulse bg-gradient-to-b from-transparent via-white to-transparent" />
        <span className="absolute -left-[3px] -top-[3px] h-1.5 w-1.5 rounded-full bg-white" />
      </span>
    </div>
  );
});

export default PipelineRail;
