"use client";

import { useState, useEffect } from "react";

// Returns false during SSR and initial client render, then updates after mount.
// This prevents hydration mismatches when layout depends on screen size.
export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(false);

  useEffect(() => {
    const media = window.matchMedia(query);
    const update = () => setMatches(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, [query]);

  // Always return false on first render (SSR + initial client), 
  // then update after mount. This prevents hydration mismatch.
  return matches;
}

export function useIsDesktop() {
  return useMediaQuery("(min-width: 1024px)");
}
