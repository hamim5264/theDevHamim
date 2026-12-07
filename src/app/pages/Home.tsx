import { useState } from "react";
import { motion } from "motion/react";
import { Link } from "react-router";
import { ArrowRight, Sparkles, Rocket, Brain, Target, Star, Download, Wrench, Pin } from "lucide-react";
import { Navigation } from "../components/Navigation";
import { usePortfolio, Project } from "../context/PortfolioContext";
import resumePdf from "../../../assets/Resume of Hamim_Flutter & AI Developer.pdf";
import { ProfileImage } from "../components/ProfileImage";
import { ProjectIcon } from "../components/ProjectIcon";
import { DevelopmentStatusModal } from "../components/DevelopmentStatusModal";
import { getProjectKeywords, isDevelopmentStatus } from "../utils/projectHelpers";
import Lottie from "lottie-react";
import leoAnimation from "../../../assets/leo.json";


export function Home() {
  const { personalInfo, projects } = usePortfolio();
  const [devModalProject, setDevModalProject] = useState<Project | null>(null);
  const resumeLink = personalInfo.resumeUrl || resumePdf;
  return (
    <div className="min-h-screen bg-black text-white overflow-hidden">
      <Navigation />

      {/* Animated Background */}
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-gray-900 via-black to-black pointer-events-none" />
      <div className="fixed inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiMyMjIiIGZpbGwtb3BhY2l0eT0iMC4wNSI+PHBhdGggZD0iTTM2IDM0djItaDJ2LTJoLTJ6bTAtNHYyaDJ2LTJoLTJ6bS0yIDJ2Mmgydi0yaC0yem0wLTJ2Mmgydi0yaC0yem0wLTJ2Mmgydi0yaC0yem0yLTJ2Mmgydi0yaC0yem0wLTJ2Mmgydi0yaC0yem0tMiAydjJoMnYtMmgtMnptMC0ydjJoMnYtMmgtMnptMC0ydjJoMnYtMmgtMnoiLz48L2c+PC9nPjwvc3ZnPg==')] opacity-20 pointer-events-none" />

      {/* Hero Section */}
      <section className="relative min-h-screen flex items-center justify-center px-6 pt-32 pb-16">
        <div className="max-w-7xl w-full mx-auto grid lg:grid-cols-2 gap-12 items-center">
          {/* Left Side */}
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8 }}
            className="space-y-8"
          >
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.8 }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10 backdrop-blur-sm"
            >
              <Sparkles className="w-4 h-4 text-white" />
              <span className="text-sm text-gray-300 tracking-wide">{personalInfo.title}</span>
            </motion.div>

            <div>
              <motion.h1
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3, duration: 0.8 }}
                className="text-5xl md:text-6xl font-bold tracking-tight leading-none mb-4"
              >
                {personalInfo.firstName}
              </motion.h1>
              <motion.h1
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4, duration: 0.8 }}
                className="text-5xl md:text-6xl font-bold tracking-tight leading-none bg-gradient-to-r from-white via-gray-300 to-gray-600 bg-clip-text text-transparent"
              >
                {personalInfo.lastName}
              </motion.h1>
            </div>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5, duration: 0.8 }}
              className="text-2xl text-gray-400 leading-relaxed max-w-xl tracking-wide"
            >
              {personalInfo.about}
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6, duration: 0.8 }}
              className="flex flex-wrap gap-4 pt-4"
            >
              <Link to="/journey">
                <button className="px-8 py-4 bg-white text-black rounded-lg hover:bg-gray-200 transition-all duration-300 hover:scale-105 flex items-center gap-2 font-semibold tracking-wide">
                  EXPLORE JOURNEY
                  <ArrowRight className="w-5 h-5" />
                </button>
              </Link>
              <a
                href={resumeLink}
                download={personalInfo.resumeName || "Resume_of_Hamim.pdf"}
                target={resumeLink.startsWith("http") ? "_blank" : undefined}
                rel={resumeLink.startsWith("http") ? "noopener noreferrer" : undefined}
              >
                <button className="px-8 py-4 bg-white/5 border border-white/10 rounded-lg hover:bg-white/10 transition-all duration-300 backdrop-blur-sm flex items-center gap-2 font-semibold tracking-wide text-white cursor-pointer">
                  <Download className="w-5 h-5" />
                  DOWNLOAD RESUME
                </button>
              </a>
              <Link to="/projects">
                <button className="px-8 py-4 bg-white/5 border border-white/10 rounded-lg hover:bg-white/10 transition-all duration-300 backdrop-blur-sm font-semibold tracking-wide">
                  VIEW PROJECTS
                </button>
              </Link>
              <Link to="/contact">
                <button className="px-8 py-4 bg-white/5 border border-white/10 rounded-lg hover:bg-white/10 transition-all duration-300 backdrop-blur-sm font-semibold tracking-wide">
                  CONTACT
                </button>
              </Link>
            </motion.div>
          </motion.div>

          {/* Right Side */}
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.4, duration: 0.8 }}
            className="relative pt-12"
          >
            <div className="relative aspect-square max-w-lg mx-auto">
              {/* Animated rings */}
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
                className="absolute inset-0 rounded-full border border-white/10"
                style={{ transform: 'scale(1.1)' }}
              />
              <motion.div
                animate={{ rotate: -360 }}
                transition={{ duration: 25, repeat: Infinity, ease: "linear" }}
                className="absolute inset-0 rounded-full border border-white/5"
                style={{ transform: 'scale(1.2)' }}
              />

              {/* Profile Image with Hover Zoom & Glowing Border */}
              <div className="absolute inset-0 rounded-full overflow-hidden border border-white/20 shadow-[0_0_50px_rgba(168,85,247,0.15)] group bg-gradient-to-br from-gray-900 to-black">
                <ProfileImage 
                  alt={personalInfo.fullName} 
                  className="w-full h-full object-cover object-center transform group-hover:scale-105 transition-transform duration-700 ease-out"
                />
              </div>

              {/* Dynamic Thoughts Speech Bubble (Optional) */}
              {personalInfo.heroThoughts && personalInfo.heroThoughts.trim() !== "" && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.8, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: [0, -8, 0] }}
                  transition={{
                    opacity: { duration: 0.6 },
                    y: { duration: 4, repeat: Infinity, ease: "easeInOut" }
                  }}
                  className="absolute -top-24 sm:-top-20 left-1/2 -translate-x-1/2 z-30 w-64 sm:w-80 px-4 sm:px-5 py-3 rounded-2xl bg-zinc-900/95 border border-purple-500/50 text-white text-xs font-semibold shadow-[0_10px_30px_rgba(168,85,247,0.3)] backdrop-blur-xl text-center leading-relaxed"
                >
                  <p className="line-clamp-4">💭 "{personalInfo.heroThoughts}"</p>
                  <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-4 h-4 bg-zinc-900/95 border-r border-b border-purple-500/50 rotate-45" />
                </motion.div>
              )}


              {/* Floating Tech Badges */}
              {[
                { icon: "🚀", label: "FLUTTER", position: "top-0 right-4 sm:right-12", delay: 0.8 },
                { icon: "🤖", label: "AI", position: "top-12 right-0", delay: 0.9 },
                { icon: "🤖", label: "ANDROID", position: "top-28 -right-2 sm:-right-8", delay: 0.95 },
                { icon: "🍎", label: "IOS", position: "bottom-28 -right-2 sm:-right-8", delay: 1.0 },
                { icon: "⚡", label: "FASTAPI", position: "bottom-12 right-0", delay: 1.05 },
                { icon: "🔥", label: "FIREBASE", position: "bottom-0 right-4 sm:right-12", delay: 1.1 },
                { icon: "⚛️", label: "REACT", position: "bottom-0 left-4 sm:left-12", delay: 1.15 },
                { icon: "🐍", label: "PYTHON", position: "bottom-12 left-0", delay: 1.2 },
                { icon: "🍏", label: "SOFTWARE", position: "bottom-28 -left-2 sm:-left-8", delay: 1.25 },
                { icon: "⚙️", label: "DJANGO", position: "top-28 -left-2 sm:-left-8", delay: 1.3 },
                { icon: "💡", label: "SYSTEMS", position: "top-0 left-4 sm:left-12", delay: 1.35 },
              ]
                .filter((badge) => {
                  const allowed = personalInfo.visibleTechBadges || [
                    "FLUTTER", "AI", "ANDROID", "IOS", "FASTAPI", "FIREBASE", "REACT", "PYTHON", "SOFTWARE", "DJANGO", "SYSTEMS"
                  ];
                  return allowed.includes(badge.label);
                })
                .map((badge) => (
                  <motion.div
                    key={badge.label}
                    initial={{ opacity: 0, scale: 0 }}
                    animate={{ opacity: 1, scale: 1, y: [0, -10, 0] }}
                    transition={{
                      opacity: { delay: badge.delay, duration: 0.5 },
                      scale: { delay: badge.delay, duration: 0.5 },
                      y: { duration: 3, repeat: Infinity, delay: badge.delay }
                    }}
                    className={`absolute ${badge.position} px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-xs sm:text-sm flex items-center gap-1.5 sm:gap-2 font-semibold tracking-wide scale-90 sm:scale-100 z-10`}
                  >
                    <span>{badge.icon}</span>
                    <span className="text-white text-[10px] sm:text-xs">{badge.label}</span>
                  </motion.div>
                ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Overview Sections */}
      <section className="relative py-32 px-6">
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
            className="text-center mb-20"
          >
            <h2 className="text-5xl md:text-6xl font-bold mb-6 tracking-tight">THE ENGINEER</h2>
            <p className="text-xl text-gray-400 max-w-3xl mx-auto tracking-wide">
              More than code. A journey of passion, innovation, and relentless pursuit of excellence.
            </p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                icon: <Brain className="w-16 h-16" />,
                title: "AI ARCHITECT",
                description: "Designing intelligent systems that learn, adapt, and evolve. From LangChain workflows to custom ML models."
              },
              {
                icon: <Rocket className="w-16 h-16" />,
                title: "PRODUCTION BUILDER",
                description: "Shipping real products to thousands of users. From Flutter apps to AI-powered backends."
              },
              {
                icon: <Target className="w-16 h-16" />,
                title: "FOUNDER MINDSET",
                description: "Not just executing - leading. Building teams, products, and visions that create real impact."
              }
            ].map((card, i) => (
              <motion.div
                key={card.title}
                initial={{ opacity: 0, y: 50 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.2, duration: 0.8 }}
                className="p-8 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm hover:bg-white/10 transition-all duration-300 hover:scale-105"
              >
                <div className="text-white mb-6">{card.icon}</div>
                <h3 className="text-2xl font-bold mb-4 tracking-wide">{card.title}</h3>
                <p className="text-gray-400 leading-relaxed tracking-wide">{card.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Projects Preview */}
      <section className="relative py-32 px-6 bg-white/[0.02]">
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
            className="text-center mb-16"
          >
            <h2 className="text-5xl md:text-6xl font-bold mb-6 tracking-tight">FEATURED WORK</h2>
            <p className="text-xl text-gray-400 tracking-wide">Production systems serving thousands</p>
          </motion.div>

          <div className="grid md:grid-cols-2 gap-8 mb-12">
            {(() => {
              const pinnedCount = projects.filter((p) => p.pinned).length;
              const featuredCount = Math.max(4, pinnedCount);
              return projects.slice(0, featuredCount);
            })().map((project, i) => {
              const isDev = isDevelopmentStatus(project.status);
              const keywords = getProjectKeywords(project);

              return (
                <motion.div
                  key={project.id || i}
                  initial={{ opacity: 0, y: 50 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1, duration: 0.8 }}
                >
                  <Link to={`/projects/${project.id}`} className="block h-full">
                    <div className={`group p-8 rounded-2xl bg-white/5 backdrop-blur-sm hover:bg-white/10 transition-all duration-500 hover:scale-105 cursor-pointer h-full flex flex-col border ${
                      project.pinned
                        ? "border-amber-500/35 shadow-[0_0_25px_rgba(245,158,11,0.08)]"
                        : "border-white/10"
                    }`}>
                      <div className="flex items-start justify-between gap-3 mb-4">
                        <div className="flex items-center gap-3.5">
                          <ProjectIcon image={project.image} name={project.name} size="md" />
                          <h3 className="text-2xl sm:text-3xl font-bold tracking-wide">{project.name}</h3>
                        </div>
                        <div className="flex flex-wrap items-center justify-end gap-1.5 flex-shrink-0">
                          {project.pinned && (
                            <span className="inline-flex items-center gap-1 text-[10px] px-2.5 py-1 rounded-full tracking-wider uppercase font-mono bg-amber-500/15 text-amber-300 border border-amber-500/35">
                              <Pin className="w-2.5 h-2.5 fill-amber-400/30" />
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
                              className="inline-flex items-center gap-1.5 text-xs px-3 py-1 rounded-full tracking-wide uppercase font-mono bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 cursor-pointer"
                              title="Tap for development note"
                            >
                              <Wrench className="w-3 h-3" />
                              <span>{project.status}</span>
                            </button>
                          ) : (
                            <span className="text-xs px-3 py-1 rounded-full tracking-wide uppercase font-mono bg-green-500/20 text-green-400 border border-green-500/30">
                              {project.status}
                            </span>
                          )}
                        </div>
                      </div>
                      <p className="text-gray-400 mb-4 tracking-wide text-sm">
                        {project.tech.slice(0, 4).join(" • ")}
                      </p>
                      <div className="mt-auto flex flex-wrap items-center gap-2">
                        {keywords.length > 0 ? (
                          keywords.slice(0, 3).map((kw, idx) => (
                            <span
                              key={`${kw}-${idx}`}
                              className="text-xs px-2.5 py-1 rounded-md bg-purple-500/15 border border-purple-500/25 font-mono font-semibold text-purple-300 uppercase"
                            >
                              {kw}
                            </span>
                          ))
                        ) : (
                          <p className="text-lg font-bold tracking-wide text-purple-400">
                            {project.users || project.impact}
                          </p>
                        )}
                      </div>
                    </div>
                  </Link>
                </motion.div>
              );
            })}
          </div>

          <DevelopmentStatusModal
            project={devModalProject}
            onClose={() => setDevModalProject(null)}
          />

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center"
          >
            <Link to="/projects">
              <button className="px-8 py-4 bg-white text-black rounded-lg hover:bg-gray-200 transition-all duration-300 hover:scale-105 flex items-center gap-2 mx-auto font-semibold tracking-wide">
                VIEW ALL PROJECTS
                <ArrowRight className="w-5 h-5" />
              </button>
            </Link>
          </motion.div>
        </div>
      </section>

      {/* Vision Quote */}
      <section className="relative py-32 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
            className="p-12 rounded-3xl bg-white/5 border border-white/10 backdrop-blur-sm"
          >
            <Star className="w-16 h-16 mx-auto mb-8 text-white" />
            <blockquote className="text-3xl md:text-4xl font-bold mb-8 leading-relaxed tracking-wide">
              "{personalInfo.philosophy}"
            </blockquote>
            <p className="text-xl text-gray-400 tracking-wide">— {personalInfo.lastName}'s Philosophy</p>
          </motion.div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="relative py-32 px-6 overflow-hidden">
        {/* Glow orb */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-purple-500/5 rounded-full blur-[100px] pointer-events-none" />

        <div className="max-w-4xl mx-auto text-center relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
            className="p-12 md:p-16 rounded-3xl bg-white/[0.02] border border-white/5 backdrop-blur-md relative overflow-hidden"
          >
            {/* Corner glows */}
            <div className="absolute -top-10 -left-10 w-24 h-24 bg-purple-500/10 rounded-full blur-2xl pointer-events-none" />
            <div className="absolute -bottom-10 -right-10 w-24 h-24 bg-blue-500/10 rounded-full blur-2xl pointer-events-none" />

            <h2 className="text-4xl md:text-6xl font-black mb-6 tracking-tight bg-gradient-to-r from-white via-gray-300 to-purple-400 bg-clip-text text-transparent uppercase">
              EXPLORE THE JOURNEY
            </h2>
            <p className="text-lg md:text-xl text-gray-400 mb-10 max-w-xl mx-auto leading-relaxed">
              Dive deeper into the projects, professional timeline, skills database, and future vision of a modern AI & full-stack developer.
            </p>
            <div className="flex justify-center">
              <Link to="/about">
                <button className="px-10 py-5 bg-white text-black rounded-xl hover:bg-purple-50 hover:shadow-2xl hover:shadow-purple-500/20 transition-all duration-300 font-bold tracking-wider hover:scale-105 inline-flex items-center gap-2">
                  ABOUT LEON <ArrowRight className="w-5 h-5" />
                </button>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Leo AI Section */}
      <section className="relative py-24 px-6 bg-zinc-950/40 border-t border-white/5 backdrop-blur-md overflow-hidden">
        {/* Glow behind */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-purple-500/10 rounded-full blur-[120px] pointer-events-none" />

        <div className="max-w-6xl mx-auto grid md:grid-cols-2 gap-16 items-center relative z-10">
          {/* Animated Leo Column (Very Big) */}
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
            className="flex justify-center items-center md:order-last"
          >
            <div className="relative group">
              {/* Animated glow */}
              <div className="absolute inset-0 bg-purple-500/15 rounded-full blur-[50px] group-hover:bg-purple-500/25 transition-all duration-500" />
              <Lottie 
                animationData={leoAnimation} 
                loop={true} 
                className="w-64 h-64 md:w-80 md:h-80 relative z-10 drop-shadow-[0_0_50px_rgba(168,85,247,0.4)]" 
              />
            </div>
          </motion.div>

          {/* Description Column */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
            className="space-y-6 text-left"
          >
            <span className="px-4 py-1.5 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-400 text-xs font-mono tracking-widest uppercase font-bold inline-flex items-center gap-1.5">
              <Brain className="w-3.5 h-3.5 animate-pulse" /> AI Companionship
            </span>
            <h2 className="text-3xl md:text-5xl font-black uppercase tracking-tight text-white leading-tight">
              Meet Leo <br/>
              <span className="bg-gradient-to-r from-purple-400 to-blue-500 bg-clip-text text-transparent">Your Smart Companion</span>
            </h2>
            <p className="text-gray-300 text-lg leading-relaxed">
              Leo is my dedicated AI assistant powered by Gemini. He is directly synced with my live database and knows absolutely everything about my projects, programming skills, career journey, and work background.
            </p>
            <div className="space-y-3 pt-2 text-gray-400">
              <div className="flex items-center gap-3">
                <span className="w-2 h-2 rounded-full bg-purple-500 animate-ping" />
                <span>Ask about coding expertise & frameworks</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="w-2 h-2 rounded-full bg-purple-500 animate-ping" />
                <span>Explore dynamic details of built projects</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="w-2 h-2 rounded-full bg-purple-500 animate-ping" />
                <span>Retrieve active channels to contact and hire me</span>
              </div>
            </div>
            <div className="pt-4">
              <Link to="/leo">
                <button className="px-8 py-4 bg-gradient-to-r from-purple-600 to-blue-500 hover:from-purple-500 hover:to-blue-400 text-white rounded-lg transition-all duration-300 font-semibold tracking-wide shadow-lg shadow-purple-500/20 hover:shadow-purple-500/35 hover:scale-105">
                  START TALKING TO LEO
                </button>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
