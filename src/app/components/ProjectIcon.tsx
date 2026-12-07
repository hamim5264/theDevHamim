import { useEffect, useState } from "react";
import { Layers } from "lucide-react";
import { isImageUrl } from "../utils/projectHelpers";

interface ProjectIconProps {
  image?: string;
  name?: string;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  className?: string;
}

const SIZE_STYLES = {
  xs: { box: "w-8 h-8 rounded-lg", emoji: "text-lg", fallback: "w-4 h-4" },
  sm: { box: "w-11 h-11 rounded-xl", emoji: "text-2xl", fallback: "w-5 h-5" },
  md: { box: "w-14 h-14 rounded-2xl", emoji: "text-3xl", fallback: "w-6 h-6" },
  lg: { box: "w-20 h-20 rounded-2xl", emoji: "text-5xl", fallback: "w-8 h-8" },
  xl: { box: "w-24 h-24 rounded-3xl", emoji: "text-6xl", fallback: "w-10 h-10" },
};

export function ProjectIcon({ image, name = "Project", size = "md", className = "" }: ProjectIconProps) {
  const [imgError, setImgError] = useState(false);
  const styles = SIZE_STYLES[size];
  const isUrl = isImageUrl(image);

  useEffect(() => {
    setImgError(false);
  }, [image]);

  if (isUrl && !imgError) {
    return (
      <div
        className={`${styles.box} relative overflow-hidden bg-white/5 border border-white/15 shadow-lg flex-shrink-0 flex items-center justify-center ${className}`}
      >
        <img
          src={image}
          alt={name}
          onError={() => setImgError(true)}
          className="w-full h-full object-cover"
          loading="lazy"
        />
      </div>
    );
  }

  return (
    <div
      className={`${styles.box} bg-white/5 border border-white/10 flex-shrink-0 flex items-center justify-center select-none ${className}`}
    >
      {image && !isUrl ? (
        <span className={`${styles.emoji} leading-none`}>{image}</span>
      ) : (
        <Layers className={`${styles.fallback} text-purple-400`} />
      )}
    </div>
  );
}
