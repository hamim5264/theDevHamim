import { useState, useEffect } from "react";
import { usePortfolio } from "../context/PortfolioContext";
import hamimPic from "../../../assets/hamim.png";

interface ProfileImageProps {
  className?: string;
  alt?: string;
}

export function ProfileImage({ className, alt }: ProfileImageProps) {
  const { personalInfo } = usePortfolio();
  const [hasError, setHasError] = useState(false);

  const configuredPic = personalInfo?.profilePic?.trim() || "";
  const isCustomPic =
    configuredPic.length > 0 && configuredPic !== "/assets/hamim.png";

  // Reset error state whenever the profile photo URL changes (e.g. replaced in Admin Media)
  useEffect(() => {
    setHasError(false);
  }, [configuredPic]);

  const src = isCustomPic && !hasError ? configuredPic : hamimPic;

  return (
    <img
      src={src}
      alt={alt || "Profile"}
      className={className}
      onError={() => setHasError(true)}
    />
  );
}
