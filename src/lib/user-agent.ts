export type DeviceKind = "desktop" | "mobile" | "tablet" | "unknown";

export interface DeviceDescription {
  browser: string;
  os: string;
  kind: DeviceKind;
}

// A rough, readable description of a browser's User-Agent string,
// e.g. "Chrome on Windows". Order matters: Edge and Opera also say
// "Chrome", and Chrome also says "Safari".
export function describeDevice(userAgent: string | null): DeviceDescription {
  if (!userAgent) {
    return {
      browser: "Unknown browser",
      os: "Unknown system",
      kind: "unknown",
    };
  }
  const ua = userAgent;

  const browser = /Edg(e|A|iOS)?\//.test(ua)
    ? "Edge"
    : /OPR\/|Opera/.test(ua)
      ? "Opera"
      : /SamsungBrowser\//.test(ua)
        ? "Samsung Internet"
        : /Firefox\/|FxiOS\//.test(ua)
          ? "Firefox"
          : /Chrome\/|CriOS\//.test(ua)
            ? "Chrome"
            : /Safari\//.test(ua)
              ? "Safari"
              : /curl|python|httpx|PostmanRuntime|insomnia/i.test(ua)
                ? "API client"
                : "Unknown browser";

  const os = /Windows/.test(ua)
    ? "Windows"
    : /iPhone/.test(ua)
      ? "iPhone"
      : /iPad/.test(ua)
        ? "iPad"
        : /Android/.test(ua)
          ? "Android"
          : /Mac OS X|Macintosh/.test(ua)
            ? "macOS"
            : /CrOS/.test(ua)
              ? "ChromeOS"
              : /Linux/.test(ua)
                ? "Linux"
                : "Unknown system";

  const kind: DeviceKind =
    /iPad|Tablet/.test(ua) || (/Android/.test(ua) && !/Mobile/.test(ua))
      ? "tablet"
      : /Mobi|iPhone|Android/.test(ua)
        ? "mobile"
        : os === "Unknown system"
          ? "unknown"
          : "desktop";

  return { browser, os, kind };
}
