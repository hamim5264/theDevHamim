import { useState } from "react";
import { Navigation } from "../components/Navigation";
import { motion } from "motion/react";
import { Link } from "react-router";
import { ArrowRight, Wrench, ExternalLink, Pin } from "lucide-react";
import { usePortfolio, Project } from "../context/PortfolioContext";
import { ProjectIcon } from "../components/ProjectIcon";
import { PlatformIcon } from "../components/PlatformIcon";
import { DevelopmentStatusModal } from "../components/DevelopmentStatusModal";
import {
  getProjectAvailabilityLinks,
  getProjectKeywords,
  isDevelopmentStatus,
} from "../utils/projectHelpers";

export function Projects() {
  const { projects } = usePortfolio();
  const [devModalProject, setDevModalProject] = useState<Project | null>(null);

  return (
    <div className="min-h-screen bg-black text-white overflow-hidden">
      <Navigation />

      {/* Animated Background */}
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-gray-900 via-black to-black pointer-events-none" />

      {/* Hero */}
      <section className="relative min-h-[60vh] flex items-center justify-center px-6 pt-32 pb-20">
        <div className="max-w-5xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <h1 className="text-7xl md:text-8xl font-bold mb-8 tracking-tight">
              PRODUCTION PROJECTS
            </h1>
            <p className="text-2xl md:text-3xl text-gray-400 leading-relaxed tracking-wide">
              Real systems serving real users — from concept to production
            </p>
          </motion.div>
        </div>
      </section>

      {/* Projects Grid */}
      <section className="relative py-20 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-2 gap-8">
            {projects.map((project, i) => {
              const keywords = getProjectKeywords(project);
              const links = getProjectAvailabilityLinks(project);
              const isDev = isDevelopmentStatus(project.status);

              return (
                <motion.div
                  key={project.id}
                  initial={{ opacity: 0, y: 50 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.08, duration: 0.7 }}
                >
                  <Link to={`/projects/${project.id}`} className="block h-full">
                    <div className={`group p-8 rounded-2xl bg-white/5 backdrop-blur-sm hover:bg-white/10 transition-all duration-500 hover:scale-[1.02] cursor-pointer h-full flex flex-col border ${
                      project.pinned
                        ? "border-amber-500/35 shadow-[0_0_30px_rgba(245,158,11,0.08)]"
                        : "border-white/10"
                    }`}>
                      {/* Top Row: Icon + Pinned & Status */}
                      <div className="flex items-start justify-between gap-4 mb-6">
                        <ProjectIcon
                          image={project.image}
                          name={project.name}
                          size="lg"
                        />

                        <div className="flex flex-wrap items-center justify-end gap-2">
                          {project.pinned && (
                            <span className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/35 font-semibold tracking-wider uppercase">
                              <Pin className="w-3 h-3 fill-amber-400/30" />
                              PINNED
                            </span>
                          )}
                          {isDev ? (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                setDevModalProject(project);
                              }}
                              className="inline-flex items-center gap-2 text-xs px-3.5 py-1.5 rounded-full bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 tracking-wide font-semibold transition-all cursor-pointer shadow-lg shadow-amber-500/10"
                              title="Tap to view development status message"
                            >
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping" />
                              <span>{project.status.toUpperCase()}</span>
                            </button>
                          ) : (
                            <span
                              className={`text-xs px-3 py-1 rounded-full tracking-wide font-semibold ${
                                project.status === "Beta"
                                  ? "bg-blue-500/20 text-blue-400 border border-blue-500/30"
                                  : "bg-green-500/20 text-green-400 border border-green-500/30"
                              }`}
                            >
                              {project.status.toUpperCase()}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Header */}
                      <div className="mb-4">
                        <p className="text-sm text-gray-400 mb-2 tracking-wide uppercase">
                          {project.category}
                        </p>
                        <h3 className="text-3xl font-bold tracking-wide mb-2">
                          {project.name}
                        </h3>
                      </div>

                      {/* Description */}
                      <p className="text-gray-400 mb-6 leading-relaxed tracking-wide">
                        {project.description}
                      </p>

                      {/* Tech Stack */}
                      <div className="flex flex-wrap gap-2 mb-5">
                        {project.tech.map((tech) => (
                          <span
                            key={tech}
                            className="text-xs px-3 py-1 rounded-full bg-white/5 border border-white/10 tracking-wide"
                          >
                            {tech}
                          </span>
                        ))}
                      </div>

                      {/* Availability Links or Development Action Pill */}
                      {isDev ? (
                        <div className="mb-5">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              setDevModalProject(project);
                            }}
                            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-300 text-xs font-semibold tracking-wide transition-all cursor-pointer"
                          >
                            <Wrench className="w-3.5 h-3.5" />
                            <span>
                              {project.users &&
                              project.users.toLowerCase() !== "live"
                                ? project.users
                                : "Under Development"}
                            </span>
                            <span className="text-amber-400/70">• Tap for info</span>
                          </button>
                        </div>
                      ) : (
                        links.length > 0 && (
                          <div className="flex flex-wrap gap-2 mb-5">
                            {links.map((link) => (
                              <button
                                key={link.id}
                                type="button"
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  if (link.url) {
                                    window.open(
                                      link.url,
                                      "_blank",
                                      "noopener,noreferrer"
                                    );
                                  }
                                }}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white text-gray-200 hover:text-black border border-white/15 text-xs font-semibold transition-all cursor-pointer"
                              >
                                <PlatformIcon
                                  platform={link.platform}
                                  className="w-3.5 h-3.5"
                                />
                                <span>{link.label}</span>
                                <ExternalLink className="w-3 h-3 opacity-60" />
                              </button>
                            ))}
                          </div>
                        )
                      )}

                      {/* Keywords Footer */}
                      <div className="flex items-center justify-between gap-4 border-t border-white/5 pt-4 mt-auto">
                        <div className="flex flex-wrap gap-1.5">
                          {keywords.length > 0 ? (
                            keywords.map((kw, idx) => (
                              <span
                                key={`${kw}-${idx}`}
                                className="text-xs px-2.5 py-1 rounded-md bg-purple-500/15 border border-purple-500/25 font-mono font-bold tracking-wider text-purple-300 uppercase"
                              >
                                {kw}
                              </span>
                            ))
                          ) : (
                            <span className="text-sm font-mono font-bold tracking-widest text-purple-400 uppercase">
                              {project.impact}
                            </span>
                          )}
                        </div>
                        <div className="flex gap-2 flex-shrink-0">
                          <div className="p-2 rounded-lg bg-white/5 group-hover:bg-white/10 transition-colors">
                            <ArrowRight className="w-5 h-5" />
                          </div>
                        </div>
                      </div>
                    </div>
                  </Link>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Development Status Popup Modal */}
      <DevelopmentStatusModal
        project={devModalProject}
        onClose={() => setDevModalProject(null)}
      />

      {/* Stats Section */}
      <section className="relative py-32 px-6 bg-white/[0.02]">
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="grid md:grid-cols-4 gap-8 text-center"
          >
            {[
              { value: "8+", label: "PRODUCTION PROJECTS" },
              { value: "75K+", label: "TOTAL USERS SERVED" },
              { value: "99.9%", label: "UPTIME AVERAGE" },
              { value: "12+", label: "TECHNOLOGIES MASTERED" },
            ].map((stat, i) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="p-8 rounded-2xl bg-white/5 border border-white/10"
              >
                <div className="text-5xl font-bold mb-3 tracking-tight">
                  {stat.value}
                </div>
                <div className="text-sm text-gray-400 tracking-wide">
                  {stat.label}
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* CTA */}
      <section className="relative py-32 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <h2 className="text-5xl font-bold mb-8 tracking-tight">
              WANT TO COLLABORATE?
            </h2>
            <p className="text-xl text-gray-400 mb-12 tracking-wide">
              Let's build something amazing together
            </p>
            <Link to="/contact">
              <button className="px-8 py-4 bg-white text-black rounded-lg hover:bg-gray-200 transition-all duration-300 hover:scale-105 font-semibold tracking-wide flex items-center gap-2 mx-auto cursor-pointer">
                GET IN TOUCH
                <ArrowRight className="w-5 h-5" />
              </button>
            </Link>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
