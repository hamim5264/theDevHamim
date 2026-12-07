import { Globe, Smartphone, Github, Download, ExternalLink, Monitor, Link2 } from "lucide-react";
import { PlatformLinkType } from "../context/PortfolioContext";
import playPng from "../../../assets/paly.png";

interface PlatformIconProps {
  platform?: PlatformLinkType;
  className?: string;
}

export function PlatformIcon({ platform = "website", className = "w-4 h-4" }: PlatformIconProps) {
  switch (platform) {
    case "playstore":
      return <img src={playPng} alt="Google Play" className={`${className} object-contain`} />;
    case "appstore":
      return <Smartphone className={className} />;
    case "website":
      return <Globe className={className} />;
    case "webapp":
      return <Monitor className={className} />;
    case "github":
      return <Github className={className} />;
    case "apk":
      return <Download className={className} />;
    case "demo":
      return <ExternalLink className={className} />;
    default:
      return <Link2 className={className} />;
  }
}
