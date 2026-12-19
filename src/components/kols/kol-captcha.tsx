"use client";

import { useEffect, useRef, useState } from "react";

const CHALLENGE_URL = "/api/kols/captcha/challenge";

/**
 * Widget ALTCHA (proof-of-work self-hosted). Di-load dinamis karena package
 * altcha hanya untuk browser; hidden input `altcha` otomatis masuk ke form.
 */
export function KolCaptcha() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let disposed = false;
    let widget: HTMLElement | null = null;

    function onStateChange(event: Event) {
      const detail = (event as CustomEvent<{ state?: string }>).detail;
      if (detail?.state === "error") setFailed(true);
    }

    (async () => {
      try {
        await import("altcha");
        if (disposed || !containerRef.current) return;

        const element = document.createElement("altcha-widget");
        element.setAttribute("challenge", CHALLENGE_URL);
        element.setAttribute("auto", "onload");
        element.setAttribute("type", "checkbox");
        element.setAttribute("name", "altcha");
        element.setAttribute("display", "standard");
        element.setAttribute("language", "en");
        element.setAttribute(
          "configuration",
          JSON.stringify({ hideFooter: true, hideLogo: true })
        );
        element.addEventListener("statechange", onStateChange);
        containerRef.current.appendChild(element);
        widget = element;
      } catch (error) {
        console.error("Failed to load ALTCHA widget", error);
        if (!disposed) setFailed(true);
      }
    })();

    return () => {
      disposed = true;
      if (widget) {
        widget.removeEventListener("statechange", onStateChange);
        widget.remove();
      }
    };
  }, []);

  return (
    <div>
      <div ref={containerRef} />
      {failed && (
        <p className="mt-1 text-xs text-danger">
          Human verification failed to load. Refresh and try again.
        </p>
      )}
    </div>
  );
}
