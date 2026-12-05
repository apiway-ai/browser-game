import { ImageResponse } from "next/og";

import { appConfig } from "@/app.config";
import type { AppConfig } from "@/lib/app-config";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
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
          fontSize: 110,
        }}
      >
        {(appConfig.name.trim().charAt(0) || "A").toUpperCase()}
      </div>
    ),
    size,
  );
}
