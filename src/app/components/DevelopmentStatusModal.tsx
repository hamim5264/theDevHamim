import { useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import { X, Wrench, Sparkles, ArrowRight, Clock } from "lucide-react";
import { Link } from "react-router";
import { Project } from "../context/PortfolioContext";
import { ProjectIcon } from "./ProjectIcon";
import { DEFAULT_DEVELOPMENT_MESSAGE } from "../utils/projectHelpers";

interface DevelopmentStatusModalProps {
  project: Pick<Project, "name" | "category" | "image" | "status" | "users" | "developmentMessage"> | null;
  onClose: () => void;
}

export function DevelopmentStatusModal({ project, onClose }: DevelopmentStatusModalProps) {
  useEffect(() => {
    if (!project) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [project, onClose]);

  const message =
    project?.developmentMessage && project.developmentMessage.trim().length > 0
      ? project.developmentMessage.trim()
      : DEFAULT_DEVELOPMENT_MESSAGE;

  const badgeLabel =
    project?.users && project.users.trim().length > 0 && project.users.toLowerCase() !== "live"
      ? project.users
      : project?.status || "Under Development";

  return (
    <AnimatePresence>
      {project && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 sm:p-6"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 16 }}
            transition={{ type: "spring", stiffness: 320, damping: 26 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-lg rounded-3xl bg-zinc-950/95 border border-amber-500/30 shadow-[0_25px_80px_rgba(245,158,11,0.18)] overflow-hidden"
          >
            {/* Ambient Glows */}
            <div className="absolute -top-24 -left-24 w-56 h-56 bg-amber-500/20 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -bottom-24 -right-24 w-56 h-56 bg-purple-500/20 rounded-full blur-3xl pointer-events-none" />

            {/* Top Accent Bar */}
            <div className="h-1.5 w-full bg-gradient-to-r from-amber-500 via-orange-400 to-purple-500" />

            {/* Close Button */}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="absolute top-5 right-5 p-2 rounded-full bg-white/5 hover:bg-white/15 border border-white/10 text-gray-400 hover:text-white transition-colors cursor-pointer z-10"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="relative p-7 sm:p-8 flex flex-col items-center text-center">
              {/* Icon with Animated Halo */}
              <div className="relative mb-5">
                <div className="absolute -inset-2 rounded-3xl bg-gradient-to-tr from-amber-500/30 to-purple-500/30 blur-lg animate-pulse" />
                <div className="relative">
                  <ProjectIcon image={project.image} name={project.name} size="lg" />
                  <span className="absolute -bottom-1.5 -right-1.5 p-1.5 rounded-full bg-amber-500 text-black shadow-lg border-2 border-zinc-950">
                    <Wrench className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>

              {/* Status Pill */}
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-mono uppercase tracking-widest mb-3">
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
                <span>{badgeLabel}</span>
              </div>

              {/* Project Title & Category */}
              <h3 className="text-2xl sm:text-3xl font-bold text-white tracking-tight mb-1">
                {project.name}
              </h3>
              {project.category && (
                <p className="text-xs sm:text-sm text-gray-400 uppercase tracking-wider mb-6">
                  {project.category}
                </p>
              )}

              {/* Custom Message Card */}
              <div className="w-full p-5 rounded-2xl bg-white/[0.04] border border-white/10 text-left mb-7">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-400 mb-2">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Developer Note</span>
                </div>
                <p className="text-gray-200 text-sm sm:text-base leading-relaxed whitespace-pre-line">
                  {message}
                </p>
              </div>

              {/* Actions */}
              <div className="w-full flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 py-3.5 px-6 bg-white text-black hover:bg-gray-200 rounded-xl font-bold text-sm tracking-wide transition-all duration-300 cursor-pointer"
                >
                  GOT IT
                </button>
                <Link to="/contact" onClick={onClose} className="flex-1">
                  <button
                    type="button"
                    className="w-full py-3.5 px-6 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 rounded-xl font-semibold text-sm tracking-wide transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Clock className="w-4 h-4" />
                    <span>REQUEST EARLY ACCESS</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </Link>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
