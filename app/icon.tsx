import { ImageResponse } from "next/og";

import { appConfig } from "@/app.config";
import type { AppConfig } from "@/lib/app-config";

export const size = { width: 512, height: 512 };
export const contentType = "image/png";

/** The app's icon: its first letter on a black (or brand-coloured) tile. */
export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: (appConfig as AppConfig).brand?.accent || "#000000",
          color: "#ffffff",
          fontSize: 300,
          borderRadius: 96,
        }}
      >
        {(appConfig.name.trim().charAt(0) || "A").toUpperCase()}
      </div>
    ),
    size,
  );
}
