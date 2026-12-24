"use client";

import { useEffect } from "react";
import { loadPixel } from "@/lib/pixel";

/** Loads the Meta Pixel on the ad landing pages that use it (see lib/pixel.ts for the list). */
export default function PixelLoader() {
  useEffect(() => loadPixel(), []);
  return null;
}
