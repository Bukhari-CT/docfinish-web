"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { LiveTemplatePreview } from "@/components/document/live-template-preview";

/**
 * Always shows the hand-made SVG thumbnail first (no blank or skeleton state). Once the card is near the viewport the
 * live render mounts on top, invisible, and fades in only when its first pagination pass is ready.
 */
export function LazyLivePreview({ templateId, previewImage, alt }: { templateId: string; previewImage: string; alt: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [ready, setReady] = useState(false);
  const onReady = useCallback(() => setReady(true), []);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          io.disconnect();
        }
      },
      { rootMargin: "600px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className="relative aspect-[300/424] w-full overflow-hidden">
      <Image src={previewImage} alt={alt} fill sizes="320px" className="object-cover" unoptimized />
      {visible && (
        <div className={`absolute inset-0 bg-white transition-opacity duration-300 ${ready ? "opacity-100" : "opacity-0"}`} aria-hidden={!ready}>
          <LiveTemplatePreview templateId={templateId} onReady={onReady} />
        </div>
      )}
    </div>
  );
}
