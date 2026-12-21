"use client";

export function HoverVideo({ src, poster, label }: { src: string; poster?: string; label: string }) {
  return (
    <video
      muted
      loop
      playsInline
      {...{ loading: "lazy" }}
      preload={poster ? "none" : "metadata"}
      poster={poster}
      aria-label={label}
      src={src}
      onPointerEnter={event => {
        if (event.pointerType !== "touch") event.currentTarget.play().catch(() => {});
      }}
      onPointerLeave={event => event.currentTarget.pause()}
      className="aspect-[9/16] w-full rounded-xl bg-black object-cover"
    />
  );
}
