"use client";

import dynamic from "next/dynamic";

// Leaflet needs the browser.
export const StationsMap = dynamic(() => import("./Map"), { ssr: false });
