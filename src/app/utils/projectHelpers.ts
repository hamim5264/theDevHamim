import { AvailabilityLink, PlatformLinkType, Project } from "../context/PortfolioContext";

export const DEFAULT_DEVELOPMENT_MESSAGE =
  "This project is currently in active development. Stay tuned for the upcoming public launch — feel free to reach out for early access or a private walkthrough!";

export function isImageUrl(value?: string): boolean {
  if (!value) return false;
  const trimmed = value.trim();
  return (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("data:image/") ||
    trimmed.startsWith("/")
  );
}

export function isDevelopmentStatus(status?: string): boolean {
  if (!status) return false;
  const s = status.toLowerCase();
  return s.includes("dev") || s.includes("coming soon") || s.includes("progress");
}

export function parseCommaSeparated(input: string): string[] {
  return input
    .split(",")
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

export function getProjectKeywords(
  project?: Partial<Pick<Project, "keywords" | "impact">> | null
): string[] {
  if (!project) return [];
  if (Array.isArray(project.keywords) && project.keywords.length > 0) {
    return project.keywords.map((k) => k.trim()).filter(Boolean);
  }
  if (typeof project.impact === "string" && project.impact.trim().length > 0) {
    return parseCommaSeparated(project.impact);
  }
  return [];
}

export function inferPlatformFromUrl(url: string, label?: string): PlatformLinkType {
  const lowerUrl = (url || "").toLowerCase();
  const lowerLabel = (label || "").toLowerCase();

  if (lowerUrl.includes("play.google.com") || lowerLabel.includes("play")) return "playstore";
  if (lowerUrl.includes("apps.apple.com") || lowerLabel.includes("app store") || lowerLabel.includes("ios")) return "appstore";
  if (lowerUrl.includes("github.com") || lowerLabel.includes("github") || lowerLabel.includes("code")) return "github";
  if (lowerUrl.endsWith(".apk") || lowerLabel.includes("apk")) return "apk";
  if (lowerLabel.includes("web app") || lowerLabel.includes("webapp")) return "webapp";
  if (lowerLabel.includes("demo")) return "demo";
  if (lowerUrl.startsWith("http") || lowerLabel.includes("website") || lowerLabel.includes("web")) return "website";
  return "custom";
}

export function getProjectAvailabilityLinks(
  project?: Partial<
    Pick<Project, "availabilityLinks" | "playstoreLink" | "liveLink" | "githubLink" | "users">
  > | null
): AvailabilityLink[] {
  if (!project) return [];

  if (Array.isArray(project.availabilityLinks) && project.availabilityLinks.length > 0) {
    return project.availabilityLinks
      .filter((link) => (link.url && link.url.trim().length > 0) || (link.label && link.label.trim().length > 0))
      .map((link, idx) => ({
        id: link.id || `link-${idx}`,
        label: link.label?.trim() || getDefaultLabelForPlatform(link.platform || "website"),
        url: link.url?.trim() || "",
        platform: link.platform || inferPlatformFromUrl(link.url, link.label),
      }));
  }

  // Backward-compatible conversion from legacy single fields
  const legacy: AvailabilityLink[] = [];
  if (project.playstoreLink && project.playstoreLink.trim().startsWith("http")) {
    legacy.push({
      id: "legacy-playstore",
      label:
        project.users && project.users.toLowerCase().includes("play")
          ? project.users
          : "Live on Google Play",
      url: project.playstoreLink.trim(),
      platform: "playstore",
    });
  }
  if (project.liveLink && project.liveLink.trim().startsWith("http")) {
    legacy.push({
      id: "legacy-live",
      label:
        project.users && !project.users.toLowerCase().includes("play") && project.users !== "Live"
          ? project.users
          : "Live Website",
      url: project.liveLink.trim(),
      platform: "website",
    });
  }
  if (project.githubLink && project.githubLink.trim().startsWith("http")) {
    legacy.push({
      id: "legacy-github",
      label: "GitHub Code",
      url: project.githubLink.trim(),
      platform: "github",
    });
  }

  return legacy;
}

export function getDefaultLabelForPlatform(platform: PlatformLinkType): string {
  switch (platform) {
    case "playstore":
      return "Live on Google Play";
    case "appstore":
      return "Live on App Store";
    case "website":
      return "Live Website";
    case "webapp":
      return "Live Web App";
    case "github":
      return "GitHub Repository";
    case "apk":
      return "Download APK";
    case "demo":
      return "Live Demo";
    default:
      return "Open Link";
  }
}

export const PLATFORM_PRESETS: Array<{
  platform: PlatformLinkType;
  shortName: string;
  defaultLabel: string;
  placeholder: string;
}> = [
  {
    platform: "playstore",
    shortName: "Google Play",
    defaultLabel: "Live on Google Play",
    placeholder: "https://play.google.com/store/apps/details?id=...",
  },
  {
    platform: "appstore",
    shortName: "App Store",
    defaultLabel: "Live on App Store",
    placeholder: "https://apps.apple.com/app/...",
  },
  {
    platform: "website",
    shortName: "Website",
    defaultLabel: "Live Website",
    placeholder: "https://yourwebsite.com",
  },
  {
    platform: "webapp",
    shortName: "Web App",
    defaultLabel: "Live Web App",
    placeholder: "https://app.yourwebsite.com",
  },
  {
    platform: "github",
    shortName: "GitHub",
    defaultLabel: "GitHub Repository",
    placeholder: "https://github.com/username/repo",
  },
  {
    platform: "apk",
    shortName: "APK Download",
    defaultLabel: "Download APK",
    placeholder: "https://.../app-release.apk",
  },
  {
    platform: "demo",
    shortName: "Live Demo",
    defaultLabel: "Live Demo",
    placeholder: "https://demo.yourwebsite.com",
  },
  {
    platform: "custom",
    shortName: "Custom Link",
    defaultLabel: "View Platform",
    placeholder: "https://...",
  },
];
