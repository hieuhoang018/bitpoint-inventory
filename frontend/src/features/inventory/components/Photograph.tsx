import { useState } from "react";
import { resolvePhotographPath } from "../lib/resolvePhotographPath";
import "./Photograph.css";

export interface PhotographProps {
  readonly path: string | null;
  readonly itemName: string;
}

export function Photograph({ path, itemName }: PhotographProps) {
  const src = resolvePhotographPath(path);
  // Reset per path so a broken photograph never prevents a later one from loading.
  return <PhotographImage key={src} src={src} itemName={itemName} />;
}

function PhotographImage({
  src,
  itemName,
}: {
  src: string | null;
  itemName: string;
}) {
  const [state, setState] = useState<"loading" | "loaded" | "error">("loading");
  return (
    <div className="item-photograph">
      {src && state !== "error" ? (
        <>
          {state === "loading" && (
            <span className="item-photograph__hint">Loading photograph…</span>
          )}
          <img
            src={src}
            alt={itemName}
            width={560}
            height={320}
            loading="eager"
            decoding="async"
            onLoad={() => setState("loaded")}
            onError={() => setState("error")}
          />
        </>
      ) : (
        <div
          className="item-photograph__placeholder"
          role="img"
          aria-label={`No photograph available for ${itemName}`}
        >
          <span aria-hidden="true">▦</span>
          <p>
            {state === "error"
              ? "Photograph unavailable"
              : "No photograph available"}
          </p>
        </div>
      )}
    </div>
  );
}
