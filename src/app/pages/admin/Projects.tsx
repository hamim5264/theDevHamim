import { useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Plus,
  Edit,
  Trash2,
  X,
  Search,
  Save,
  Upload,
  Link2,
  Smile,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Wrench,
  Sparkles,
  ExternalLink,
  Pin,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import { ref, uploadBytesResumable, getDownloadURL } from "firebase/storage";
import { storage } from "../../firebase";
import {
  usePortfolio,
  Project,
  AvailabilityLink,
  PlatformLinkType,
} from "../../context/PortfolioContext";
import { ProjectIcon } from "../../components/ProjectIcon";
import { PlatformIcon } from "../../components/PlatformIcon";
import {
  DEFAULT_DEVELOPMENT_MESSAGE,
  PLATFORM_PRESETS,
  getDefaultLabelForPlatform,
  getProjectAvailabilityLinks,
  getProjectKeywords,
  isDevelopmentStatus,
  isImageUrl,
  parseCommaSeparated,
} from "../../utils/projectHelpers";

type IconMode = "upload" | "url" | "emoji";

const EMOJI_LIST = [
  "🚀", "💻", "📱", "🤖", "🧠", "⚡", "⚙️", "🌐", "🔒", "🛡️", "🔥", "💡",
  "📊", "💼", "🏢", "🏨", "🕌", "📖", "✨", "✈️", "🗺️", "⚽", "🎮", "🎨",
  "📺", "💬", "🎓", "🛒", "🔍", "🩸", "✍️", "👶", "🎟️", "🥗", "🎵", "📦",
];

const DEV_MESSAGE_TEMPLATES = [
  {
    label: "Launching Soon",
    text: "This project is currently in active development and polishing for launch. Stay tuned — it will be live very soon!",
  },
  {
    label: "Private Beta",
    text: "Currently in private beta testing with select users. Reach out if you'd like an early preview or live demo walkthrough.",
  },
  {
    label: "Client Build",
    text: "This product is actively being engineered for production release. Public links will be published once deployment is complete.",
  },
];

function normalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function AdminProjects() {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All Status");
  const { projects, addProject, updateProject, deleteProject, reorderProjects } = usePortfolio();

  // Modal State
  const [isOpen, setIsOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [currentProject, setCurrentProject] = useState<Partial<Project>>({
    id: "",
    name: "",
    category: "",
    description: "",
    tech: [],
    impact: "Mobile Application",
    keywords: ["Mobile Application"],
    status: "Live",
    image: "",
    users: "",
    availabilityLinks: [],
    developmentMessage: "",
    lastUpdated: "Today",
  });

  const [techInput, setTechInput] = useState("");
  const [keywordsInput, setKeywordsInput] = useState("");
  const [availabilityLinks, setAvailabilityLinks] = useState<AvailabilityLink[]>([]);

  // Image / Icon State
  const [iconMode, setIconMode] = useState<IconMode>("upload");
  const [imageUrlInput, setImageUrlInput] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const resetUploadStatus = () => {
    setUploadingImage(false);
    setUploadProgress(0);
    setUploadError(null);
    setUploadSuccess(false);
  };

  const handleOpenAdd = () => {
    resetUploadStatus();
    setCurrentProject({
      id: "project-" + Date.now(),
      name: "",
      category: "",
      description: "",
      tech: [],
      impact: "Mobile Application",
      keywords: ["Mobile Application"],
      status: "Live",
      image: "",
      users: "Live",
      developmentMessage: "",
      pinned: false,
      lastUpdated: "Today",
    });
    setTechInput("");
    setKeywordsInput("Mobile Application");
    setAvailabilityLinks([
      {
        id: `link-${Date.now()}`,
        platform: "playstore",
        label: "Live on Google Play",
        url: "",
      },
    ]);
    setImageUrlInput("");
    setIconMode("upload");
    setIsEditing(false);
    setIsOpen(true);
  };

  const handleOpenEdit = (project: Project) => {
    resetUploadStatus();
    const existingKeywords = getProjectKeywords(project);
    const existingLinks = getProjectAvailabilityLinks(project);
    const normalizedStatus = isDevelopmentStatus(project.status) ? "Development" : "Live";

    setCurrentProject({
      ...project,
      status: normalizedStatus,
      users:
        project.users ||
        (normalizedStatus === "Development" ? "Under Development" : "Live"),
      developmentMessage: project.developmentMessage || "",
    });
    setTechInput((project.tech || []).join(", "));
    setKeywordsInput(existingKeywords.join(", "));
    setAvailabilityLinks(existingLinks);

    if (isImageUrl(project.image)) {
      setImageUrlInput(project.image);
      setIconMode(
        project.image.includes("firebasestorage") ? "upload" : "url"
      );
    } else {
      setImageUrlInput("");
      setIconMode("upload");
    }

    setIsEditing(true);
    setIsOpen(true);
  };

  const handleImageFileUpload = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      setUploadError("Please select a valid image file (PNG, JPG, WEBP, SVG).");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setUploadError("Image size must be under 5MB.");
      return;
    }

    setUploadingImage(true);
    setUploadProgress(0);
    setUploadError(null);
    setUploadSuccess(false);

    try {
      const safeProjectId = String(currentProject.id || `project-${Date.now()}`).replace(
        /[^a-zA-Z0-9_-]/g,
        "-"
      );
      const safeFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const storageRef = ref(
        storage,
        `projects/${safeProjectId}/${Date.now()}-${safeFileName}`
      );

      const uploadTask = uploadBytesResumable(storageRef, file, {
        contentType: file.type,
      });

      await new Promise<void>((resolve, reject) => {
        uploadTask.on(
          "state_changed",
          (snapshot) => {
            const pct = Math.round(
              (snapshot.bytesTransferred / snapshot.totalBytes) * 100
            );
            setUploadProgress(pct);
          },
          (error) => reject(error),
          async () => {
            try {
              const downloadUrl = await getDownloadURL(uploadTask.snapshot.ref);
              setCurrentProject((prev) => ({ ...prev, image: downloadUrl }));
              setImageUrlInput(downloadUrl);
              setUploadSuccess(true);
              resolve();
            } catch (err) {
              reject(err);
            }
          }
        );
      });
    } catch (err: any) {
      console.error("Firebase Storage upload error:", err);
      const code = err?.code || "";
      if (code === "storage/unauthorized") {
        setUploadError(
          "Firebase Storage permission denied. Please check your Firebase Storage Rules to allow authenticated writes."
        );
      } else {
        setUploadError(
          err?.message || "Failed to upload image to Firebase Storage. You can also paste an Image URL."
        );
      }
    } finally {
      setUploadingImage(false);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleImageFileUpload(file);
    }
    e.target.value = "";
  };

  const handleAddPlatformLink = (platform: PlatformLinkType) => {
    const preset = PLATFORM_PRESETS.find((p) => p.platform === platform);
    setAvailabilityLinks((prev) => [
      ...prev,
      {
        id: `link-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        platform,
        label: preset?.defaultLabel || getDefaultLabelForPlatform(platform),
        url: "",
      },
    ]);
  };

  const handleUpdateLink = (
    linkId: string,
    field: keyof AvailabilityLink,
    value: string
  ) => {
    setAvailabilityLinks((prev) =>
      prev.map((link) => {
        if (link.id !== linkId) return link;
        if (field === "platform") {
          const newPlatform = value as PlatformLinkType;
          const oldDefault = getDefaultLabelForPlatform(link.platform || "website");
          const shouldUpdateLabel = !link.label.trim() || link.label === oldDefault;
          return {
            ...link,
            platform: newPlatform,
            label: shouldUpdateLabel
              ? getDefaultLabelForPlatform(newPlatform)
              : link.label,
          };
        }
        return { ...link, [field]: value };
      })
    );
  };

  const handleRemoveLink = (linkId: string) => {
    setAvailabilityLinks((prev) => prev.filter((l) => l.id !== linkId));
  };

  const handleSave = () => {
    if (uploadingImage) return;

    if (!currentProject.name?.trim() || !String(currentProject.id || "").trim()) {
      alert("Please enter project name and unique ID.");
      return;
    }

    const techArray = parseCommaSeparated(techInput);
    const keywordsArray = parseCommaSeparated(keywordsInput);
    const isDev = isDevelopmentStatus(currentProject.status);

    const cleanedLinks: AvailabilityLink[] = availabilityLinks
      .filter((l) => l.url.trim().length > 0)
      .map((l) => ({
        id: l.id,
        platform: l.platform || "website",
        label: l.label.trim() || getDefaultLabelForPlatform(l.platform || "website"),
        url: normalizeUrl(l.url),
      }));

    // Keep legacy fields in sync for complete backward compatibility
    const firstPlaystore = cleanedLinks.find((l) => l.platform === "playstore")?.url || "";
    const firstGithub = cleanedLinks.find((l) => l.platform === "github")?.url || "";
    const firstWebOrOther =
      cleanedLinks.find(
        (l) => l.platform !== "playstore" && l.platform !== "github"
      )?.url || "";

    const resolvedUsers = isDev
      ? currentProject.users?.trim() || "Under Development"
      : cleanedLinks.length > 0
      ? cleanedLinks.map((l) => l.label).slice(0, 2).join(" • ") +
        (cleanedLinks.length > 2 ? ` +${cleanedLinks.length - 2}` : "")
      : currentProject.users?.trim() || "Live";

    const isPinned = Boolean(currentProject.pinned);
    const projectToSave: Project = {
      ...(currentProject as Project),
      id: String(currentProject.id).trim(),
      name: currentProject.name.trim(),
      category: currentProject.category?.trim() || "",
      description: currentProject.description?.trim() || "",
      image: currentProject.image?.trim() || "🚀",
      tech: techArray,
      keywords: keywordsArray,
      impact: keywordsArray.join(", "),
      status: isDev ? "Development" : "Live",
      users: resolvedUsers,
      availabilityLinks: isDev ? [] : cleanedLinks,
      developmentMessage: isDev
        ? currentProject.developmentMessage?.trim() || ""
        : currentProject.developmentMessage || "",
      pinned: isPinned,
      pinnedAt: isPinned ? (currentProject.pinnedAt || Date.now()) : undefined,
      liveLink: isDev ? "" : firstWebOrOther,
      playstoreLink: isDev ? "" : firstPlaystore,
      githubLink: isDev ? "" : firstGithub,
      lastUpdated: "Just now",
    };

    if (isEditing) {
      updateProject(projectToSave.id, projectToSave);
    } else {
      addProject(projectToSave);
    }

    setIsOpen(false);
  };

  const handleTogglePin = (project: Project) => {
    const nextPinned = !project.pinned;
    updateProject(project.id, {
      pinned: nextPinned,
      pinnedAt: nextPinned ? Date.now() : undefined,
    });
  };

  const handleMovePinned = (projectId: string | number, direction: "up" | "down") => {
    const pinnedList = projects.filter((p) => p.pinned);
    const currentIndex = pinnedList.findIndex((p) => p.id === projectId);
    if (currentIndex === -1) return;
    const swapIndex = direction === "up" ? currentIndex - 1 : currentIndex + 1;
    if (swapIndex < 0 || swapIndex >= pinnedList.length) return;

    const reorderedPinned = [...pinnedList];
    const [moved] = reorderedPinned.splice(currentIndex, 1);
    reorderedPinned.splice(swapIndex, 0, moved);

    // Reassign sequential pinnedAt timestamps so order persists cleanly in Firestore
    const baseTime = Date.now();
    const updatedPinnedMap = new Map(
      reorderedPinned.map((p, idx) => [p.id, { ...p, pinned: true, pinnedAt: baseTime + idx * 1000 }])
    );

    const updatedAll = projects.map((p) => updatedPinnedMap.get(p.id) || p);
    reorderProjects(updatedAll);
  };

  const pinnedProjects = projects.filter((p) => p.pinned);
  const parsedKeywordsPreview = parseCommaSeparated(keywordsInput);
  const isDevSelected = isDevelopmentStatus(currentProject.status);

  const filteredProjects = projects.filter((p) => {
    const q = searchQuery.toLowerCase();
    const pKeywords = getProjectKeywords(p);
    const matchesSearch =
      p.name.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q) ||
      (p.category || "").toLowerCase().includes(q) ||
      p.tech.some((t) => t.toLowerCase().includes(q)) ||
      pKeywords.some((k) => k.toLowerCase().includes(q));

    const matchesStatus =
      statusFilter === "All Status" ||
      (statusFilter === "Pinned"
        ? Boolean(p.pinned)
        : statusFilter === "Development"
        ? isDevelopmentStatus(p.status)
        : !isDevelopmentStatus(p.status));

    return matchesSearch && matchesStatus;
  });

  return (
    <div className="p-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8 flex items-center justify-between gap-4 flex-wrap"
      >
        <div>
          <h1 className="text-3xl font-bold mb-2">Projects CRUD Manager</h1>
          <p className="text-gray-400">
            Add, edit, and delete dynamic portfolio projects
          </p>
        </div>
        <button
          onClick={handleOpenAdd}
          className="px-6 py-3 bg-white text-black rounded-lg hover:bg-gray-200 transition-all duration-300 font-semibold flex items-center gap-2 cursor-pointer"
        >
          <Plus className="w-5 h-5" />
          Add New Project
        </button>
      </motion.div>

      {/* Search & Filter */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="mb-6 flex gap-4"
      >
        <div className="flex-1 relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search projects, tech stack, or keywords..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-12 pr-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white placeholder-gray-500 focus:outline-none focus:border-white/30 transition-colors"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-3 rounded-lg bg-zinc-900 border border-white/10 text-white focus:outline-none focus:border-white/30 transition-colors cursor-pointer"
        >
          <option>All Status</option>
          <option value="Pinned">Pinned ({pinnedProjects.length})</option>
          <option>Live</option>
          <option>Development</option>
        </select>
      </motion.div>

      {/* Projects Table */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="rounded-xl bg-white/5 border border-white/10 overflow-x-auto"
      >
        <table className="w-full">
          <thead className="bg-white/5 border-b border-white/10">
            <tr>
              <th className="px-6 py-4 text-left text-sm font-semibold text-gray-400">
                Project
              </th>
              <th className="px-6 py-4 text-left text-sm font-semibold text-gray-400">
                Status & Availability
              </th>
              <th className="px-6 py-4 text-left text-sm font-semibold text-gray-400">
                Tech Stack
              </th>
              <th className="px-6 py-4 text-left text-sm font-semibold text-gray-400">
                Keywords
              </th>
              <th className="px-6 py-4 text-left text-sm font-semibold text-gray-400">
                Last Updated
              </th>
              <th className="px-6 py-4 text-right text-sm font-semibold text-gray-400">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {filteredProjects.map((project, i) => {
              const pKeywords = getProjectKeywords(project);
              const pLinks = getProjectAvailabilityLinks(project);
              const isDev = isDevelopmentStatus(project.status);
              const pinRank = project.pinned
                ? pinnedProjects.findIndex((pp) => pp.id === project.id) + 1
                : 0;

              return (
                <motion.tr
                  key={project.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.03 }}
                  className={`hover:bg-white/5 transition-colors ${
                    project.pinned ? "bg-amber-500/[0.03]" : ""
                  }`}
                >
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <ProjectIcon
                        image={project.image}
                        name={project.name}
                        size="sm"
                      />
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold text-white">
                            {project.name}
                          </span>
                          {project.pinned && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-[10px] font-bold tracking-wider uppercase">
                              <Pin className="w-2.5 h-2.5" />
                              PINNED #{pinRank}
                            </span>
                          )}
                        </div>
                        {project.category && (
                          <div className="text-xs text-gray-500">
                            {project.category}
                          </div>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-col items-start gap-1.5">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-medium ${
                          !isDev
                            ? "bg-green-500/20 text-green-400 border border-green-500/30"
                            : "bg-orange-500/20 text-orange-400 border border-orange-500/30"
                        }`}
                      >
                        {project.status.toUpperCase()}
                      </span>
                      {isDev ? (
                        <span className="text-[11px] text-amber-400/80 flex items-center gap-1">
                          <Wrench className="w-3 h-3" />
                          {project.developmentMessage
                            ? "Custom popup message set"
                            : "Default dev popup"}
                        </span>
                      ) : pLinks.length > 0 ? (
                        <span className="text-[11px] text-gray-400 flex items-center gap-1">
                          <ExternalLink className="w-3 h-3 text-blue-400" />
                          {pLinks.length} platform{" "}
                          {pLinks.length === 1 ? "link" : "links"}
                        </span>
                      ) : null}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-wrap gap-1.5">
                      {project.tech.slice(0, 3).map((tech) => (
                        <span
                          key={tech}
                          className="px-2 py-1 rounded bg-white/10 text-xs text-gray-300"
                        >
                          {tech}
                        </span>
                      ))}
                      {project.tech.length > 3 && (
                        <span className="px-2 py-1 rounded bg-white/10 text-xs text-gray-400">
                          +{project.tech.length - 3}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-wrap gap-1.5 max-w-[220px]">
                      {pKeywords.slice(0, 3).map((kw) => (
                        <span
                          key={kw}
                          className="px-2 py-0.5 rounded-md bg-purple-500/15 border border-purple-500/25 text-purple-300 font-mono text-[11px] font-semibold"
                        >
                          {kw}
                        </span>
                      ))}
                      {pKeywords.length > 3 && (
                        <span className="px-2 py-0.5 rounded-md bg-purple-500/10 text-purple-300/70 font-mono text-[11px]">
                          +{pKeywords.length - 3}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-gray-400 text-sm whitespace-nowrap">
                    {project.lastUpdated}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center justify-end gap-1.5">
                      {project.pinned && pinnedProjects.length > 1 && (
                        <>
                          <button
                            onClick={() => handleMovePinned(project.id, "up")}
                            disabled={pinRank <= 1}
                            className="p-1.5 rounded-lg hover:bg-white/10 disabled:opacity-25 transition-colors cursor-pointer disabled:cursor-not-allowed"
                            title="Move pinned project up"
                          >
                            <ArrowUp className="w-3.5 h-3.5 text-amber-300" />
                          </button>
                          <button
                            onClick={() => handleMovePinned(project.id, "down")}
                            disabled={pinRank >= pinnedProjects.length}
                            className="p-1.5 rounded-lg hover:bg-white/10 disabled:opacity-25 transition-colors cursor-pointer disabled:cursor-not-allowed"
                            title="Move pinned project down"
                          >
                            <ArrowDown className="w-3.5 h-3.5 text-amber-300" />
                          </button>
                        </>
                      )}
                      <button
                        onClick={() => handleTogglePin(project)}
                        className={`p-2 rounded-lg transition-colors cursor-pointer ${
                          project.pinned
                            ? "bg-amber-500/20 border border-amber-500/35 text-amber-300 hover:bg-amber-500/30"
                            : "hover:bg-white/10 text-gray-400 hover:text-amber-300"
                        }`}
                        title={
                          project.pinned
                            ? "Unpin from top of public view"
                            : "Pin to top of public view"
                        }
                      >
                        <Pin className={`w-4 h-4 ${project.pinned ? "fill-amber-400/30" : ""}`} />
                      </button>
                      <button
                        onClick={() => handleOpenEdit(project)}
                        className="p-2 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
                        title="Edit"
                      >
                        <Edit className="w-4 h-4 text-gray-400 hover:text-white" />
                      </button>
                      <button
                        onClick={() => {
                          if (
                            confirm(
                              "Are you sure you want to delete this project?"
                            )
                          ) {
                            deleteProject(project.id);
                          }
                        }}
                        className="p-2 rounded-lg hover:bg-red-500/10 transition-colors cursor-pointer"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4 text-gray-400 hover:text-red-400" />
                      </button>
                    </div>
                  </td>
                </motion.tr>
              );
            })}
          </tbody>
        </table>
      </motion.div>

      {/* Editor Modal */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 sm:p-6"
          >
            <motion.div
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              className="bg-zinc-950 border border-white/10 w-full max-w-3xl rounded-3xl p-6 sm:p-8 max-h-[92vh] overflow-y-auto shadow-2xl"
            >
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h2 className="text-2xl font-bold">
                    {isEditing ? "Edit Project Details" : "Create New Project"}
                  </h2>
                  <p className="text-xs text-gray-400 mt-1">
                    Configure icon image, keywords, platforms, and status behavior
                  </p>
                </div>
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-2 hover:bg-white/10 rounded-full cursor-pointer"
                >
                  <X className="w-6 h-6 text-gray-400 hover:text-white" />
                </button>
              </div>

              <div className="space-y-6">
                {/* Project Image / Icon Picker */}
                <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/10">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                    <label className="text-sm font-semibold text-gray-200">
                      Project Image / Icon
                    </label>
                    <div className="inline-flex p-1 rounded-xl bg-zinc-900 border border-white/10">
                      <button
                        type="button"
                        onClick={() => setIconMode("upload")}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                          iconMode === "upload"
                            ? "bg-white text-black"
                            : "text-gray-400 hover:text-white"
                        }`}
                      >
                        <Upload className="w-3.5 h-3.5" />
                        Upload Image
                      </button>
                      <button
                        type="button"
                        onClick={() => setIconMode("url")}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                          iconMode === "url"
                            ? "bg-white text-black"
                            : "text-gray-400 hover:text-white"
                        }`}
                      >
                        <Link2 className="w-3.5 h-3.5" />
                        Image Link
                      </button>
                      <button
                        type="button"
                        onClick={() => setIconMode("emoji")}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                          iconMode === "emoji"
                            ? "bg-white text-black"
                            : "text-gray-400 hover:text-white"
                        }`}
                      >
                        <Smile className="w-3.5 h-3.5" />
                        Emoji
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-5 items-start sm:items-center">
                    {/* Live Preview */}
                    <div className="flex flex-col items-center gap-2">
                      <ProjectIcon
                        image={currentProject.image}
                        name={currentProject.name || "Preview"}
                        size="lg"
                      />
                      {isImageUrl(currentProject.image) && (
                        <button
                          type="button"
                          onClick={() => {
                            setCurrentProject({ ...currentProject, image: "" });
                            setImageUrlInput("");
                            setUploadSuccess(false);
                          }}
                          className="text-[11px] text-red-400 hover:text-red-300 cursor-pointer"
                        >
                          Remove image
                        </button>
                      )}
                    </div>

                    {/* Active Mode Controls */}
                    <div className="flex-1 w-full">
                      {iconMode === "upload" && (
                        <div className="space-y-2.5">
                          <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            onChange={handleFileInputChange}
                            className="hidden"
                          />
                          <button
                            type="button"
                            disabled={uploadingImage}
                            onClick={() => fileInputRef.current?.click()}
                            className="w-full py-4 px-4 rounded-xl border border-dashed border-white/20 hover:border-white/40 bg-white/[0.02] hover:bg-white/[0.05] transition-all flex flex-col items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                          >
                            {uploadingImage ? (
                              <>
                                <Loader2 className="w-5 h-5 text-purple-400 animate-spin" />
                                <span className="text-sm font-medium text-white">
                                  Uploading to Firebase Storage... {uploadProgress}%
                                </span>
                              </>
                            ) : (
                              <>
                                <Upload className="w-5 h-5 text-purple-400" />
                                <span className="text-sm font-medium text-white">
                                  Click to upload project logo or icon
                                </span>
                                <span className="text-xs text-gray-500">
                                  PNG, JPG, WEBP, SVG • Up to 5MB • Stored in Firebase Storage
                                </span>
                              </>
                            )}
                          </button>

                          {uploadingImage && (
                            <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-gradient-to-r from-purple-500 to-blue-400 transition-all duration-200"
                                style={{ width: `${uploadProgress}%` }}
                              />
                            </div>
                          )}

                          {uploadSuccess && !uploadingImage && (
                            <div className="flex items-center gap-2 text-xs text-green-400">
                              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                              <span>Uploaded to Firebase Storage successfully!</span>
                            </div>
                          )}

                          {uploadError && (
                            <div className="flex items-start gap-2 text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg p-2.5">
                              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                              <span>{uploadError}</span>
                            </div>
                          )}
                        </div>
                      )}

                      {iconMode === "url" && (
                        <div className="space-y-2">
                          <input
                            type="url"
                            value={imageUrlInput}
                            onChange={(e) => {
                              const val = e.target.value;
                              setImageUrlInput(val);
                              setCurrentProject({ ...currentProject, image: val.trim() });
                              setUploadError(null);
                              setUploadSuccess(false);
                            }}
                            placeholder="https://example.com/app-icon.png"
                            className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-gray-500 focus:outline-none focus:border-white/30 text-sm"
                          />
                          <p className="text-xs text-gray-500">
                            Paste any direct image or icon URL (PNG, JPG, WEBP, SVG). The preview updates live.
                          </p>
                        </div>
                      )}

                      {iconMode === "emoji" && (
                        <div className="grid grid-cols-9 gap-1.5 max-h-36 overflow-y-auto p-2 rounded-xl bg-zinc-900 border border-white/10">
                          {EMOJI_LIST.map((emoji) => (
                            <button
                              key={emoji}
                              type="button"
                              onClick={() => {
                                setCurrentProject({ ...currentProject, image: emoji });
                                setImageUrlInput("");
                              }}
                              className={`text-xl p-1.5 rounded-lg hover:bg-white/15 transition-colors cursor-pointer ${
                                currentProject.image === emoji ? "bg-white/20 ring-1 ring-white/40" : ""
                              }`}
                            >
                              {emoji}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Unique ID & Project Name */}
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm text-gray-400 mb-2">
                      Unique ID (lowercase, e.g. "qari")
                    </label>
                    <input
                      type="text"
                      disabled={isEditing}
                      value={currentProject.id}
                      onChange={(e) =>
                        setCurrentProject({ ...currentProject, id: e.target.value })
                      }
                      className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white focus:outline-none focus:border-white/30 disabled:opacity-50"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-400 mb-2">
                      Project Name
                    </label>
                    <input
                      type="text"
                      value={currentProject.name}
                      onChange={(e) =>
                        setCurrentProject({ ...currentProject, name: e.target.value })
                      }
                      placeholder="e.g. BinGi"
                      className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white focus:outline-none focus:border-white/30"
                    />
                  </div>
                </div>

                {/* Category & Comma-Separated Keywords */}
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm text-gray-400 mb-2">
                      Category (e.g. AI Quran Platform)
                    </label>
                    <input
                      type="text"
                      value={currentProject.category}
                      onChange={(e) =>
                        setCurrentProject({
                          ...currentProject,
                          category: e.target.value,
                        })
                      }
                      placeholder="Hotel Booking & Travel Technology"
                      className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white focus:outline-none focus:border-white/30"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-400 mb-2">
                      App Keywords (comma separated)
                    </label>
                    <input
                      type="text"
                      value={keywordsInput}
                      onChange={(e) => setKeywordsInput(e.target.value)}
                      placeholder="Mobile Application, Travel, Hotel Booking"
                      className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-gray-500 focus:outline-none focus:border-white/30"
                    />
                    {parsedKeywordsPreview.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {parsedKeywordsPreview.map((kw, idx) => (
                          <span
                            key={`${kw}-${idx}`}
                            className="px-2.5 py-0.5 rounded-full bg-purple-500/15 border border-purple-500/30 text-purple-300 font-mono text-[11px]"
                          >
                            {kw}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Development Status & Platform Availability / Dev Popup */}
                <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/10 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <label className="block text-sm font-semibold text-gray-200">
                        Development Status
                      </label>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {isDevSelected
                          ? "Visitors tapping this project's action button will see your custom popup message."
                          : "Add one or multiple live links across Play Store, App Store, Website, GitHub, etc."}
                      </p>
                    </div>
                    <div className="inline-flex p-1 rounded-xl bg-zinc-900 border border-white/10 self-start sm:self-auto">
                      <button
                        type="button"
                        onClick={() =>
                          setCurrentProject({
                            ...currentProject,
                            status: "Live",
                            users:
                              currentProject.users === "Under Development"
                                ? "Live"
                                : currentProject.users,
                          })
                        }
                        className={`px-4 py-2 rounded-lg text-xs font-bold tracking-wide transition-all cursor-pointer ${
                          !isDevSelected
                            ? "bg-green-500 text-black shadow-lg shadow-green-500/20"
                            : "text-gray-400 hover:text-white"
                        }`}
                      >
                        ● LIVE
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setCurrentProject({
                            ...currentProject,
                            status: "Development",
                            users:
                              !currentProject.users ||
                              currentProject.users.toLowerCase() === "live"
                                ? "Under Development"
                                : currentProject.users,
                          })
                        }
                        className={`px-4 py-2 rounded-lg text-xs font-bold tracking-wide transition-all cursor-pointer ${
                          isDevSelected
                            ? "bg-amber-500 text-black shadow-lg shadow-amber-500/20"
                            : "text-gray-400 hover:text-white"
                        }`}
                      >
                        🛠️ DEVELOPMENT
                      </button>
                    </div>
                  </div>

                  {/* LIVE MODE: Multiple Availability Links */}
                  {!isDevSelected ? (
                    <div className="space-y-4">
                      <div>
                        <p className="text-xs text-gray-400 mb-2 font-medium">
                          Quick Add Platform / Website Link:
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {PLATFORM_PRESETS.map((preset) => (
                            <button
                              key={preset.platform}
                              type="button"
                              onClick={() => handleAddPlatformLink(preset.platform)}
                              className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-xs font-medium text-gray-200 flex items-center gap-1.5 transition-colors cursor-pointer"
                            >
                              <PlatformIcon
                                platform={preset.platform}
                                className="w-3.5 h-3.5"
                              />
                              <span>+ {preset.shortName}</span>
                            </button>
                          ))}
                        </div>
                      </div>

                      {availabilityLinks.length === 0 ? (
                        <div className="p-4 rounded-xl border border-dashed border-white/15 text-center text-xs text-gray-500">
                          No live platform links added yet. Click any platform button above to add Google Play, App Store, Website, Web App, or GitHub links.
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {availabilityLinks.map((link, idx) => {
                            const preset = PLATFORM_PRESETS.find(
                              (p) => p.platform === link.platform
                            );
                            return (
                              <div
                                key={link.id}
                                className="p-3.5 rounded-xl bg-zinc-900/80 border border-white/10 space-y-3"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <div className="flex items-center gap-2 text-xs font-semibold text-gray-300">
                                    <PlatformIcon
                                      platform={link.platform}
                                      className="w-4 h-4 text-blue-400"
                                    />
                                    <span>Link #{idx + 1}</span>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveLink(link.id)}
                                    className="p-1.5 rounded-lg hover:bg-red-500/15 text-gray-400 hover:text-red-400 transition-colors cursor-pointer"
                                    title="Remove link"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>

                                <div className="grid sm:grid-cols-3 gap-3">
                                  <select
                                    value={link.platform || "website"}
                                    onChange={(e) =>
                                      handleUpdateLink(
                                        link.id,
                                        "platform",
                                        e.target.value
                                      )
                                    }
                                    className="px-3 py-2.5 rounded-lg bg-zinc-950 border border-white/10 text-white text-xs focus:outline-none focus:border-white/30 cursor-pointer"
                                  >
                                    {PLATFORM_PRESETS.map((p) => (
                                      <option key={p.platform} value={p.platform}>
                                        {p.shortName}
                                      </option>
                                    ))}
                                  </select>

                                  <input
                                    type="text"
                                    value={link.label}
                                    onChange={(e) =>
                                      handleUpdateLink(link.id, "label", e.target.value)
                                    }
                                    placeholder="Label (e.g. Live on Google Play)"
                                    className="px-3 py-2.5 rounded-lg bg-white/5 border border-white/10 text-white text-xs placeholder-gray-500 focus:outline-none focus:border-white/30"
                                  />

                                  <input
                                    type="url"
                                    value={link.url}
                                    onChange={(e) =>
                                      handleUpdateLink(link.id, "url", e.target.value)
                                    }
                                    placeholder={preset?.placeholder || "https://..."}
                                    className="px-3 py-2.5 rounded-lg bg-white/5 border border-white/10 text-white text-xs placeholder-gray-500 focus:outline-none focus:border-white/30"
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  ) : (
                    /* DEVELOPMENT MODE: Custom Popup Message */
                    <div className="p-4 rounded-xl bg-amber-500/[0.06] border border-amber-500/25 space-y-4">
                      <div className="flex items-center gap-2 text-amber-300 text-xs font-bold uppercase tracking-wider">
                        <Sparkles className="w-4 h-4" />
                        <span>Development Action Popup Configuration</span>
                      </div>

                      <div>
                        <label className="block text-xs text-gray-300 mb-1.5">
                          Action Button / Status Label
                        </label>
                        <input
                          type="text"
                          value={currentProject.users || ""}
                          onChange={(e) =>
                            setCurrentProject({
                              ...currentProject,
                              users: e.target.value,
                            })
                          }
                          placeholder="e.g. Under Development, Coming Soon, In Private Beta"
                          className="w-full px-4 py-2.5 rounded-xl bg-zinc-950/80 border border-amber-500/25 text-white text-sm placeholder-gray-500 focus:outline-none focus:border-amber-400"
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1.5 flex-wrap">
                          <label className="text-xs text-gray-300">
                            Popup Message (shown when visitors tap in public view)
                          </label>
                          <div className="flex flex-wrap gap-1.5">
                            {DEV_MESSAGE_TEMPLATES.map((tpl) => (
                              <button
                                key={tpl.label}
                                type="button"
                                onClick={() =>
                                  setCurrentProject({
                                    ...currentProject,
                                    developmentMessage: tpl.text,
                                  })
                                }
                                className="px-2 py-0.5 rounded-md bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-[11px] text-amber-300 transition-colors cursor-pointer"
                              >
                                Use "{tpl.label}"
                              </button>
                            ))}
                          </div>
                        </div>
                        <textarea
                          rows={3}
                          value={currentProject.developmentMessage || ""}
                          onChange={(e) =>
                            setCurrentProject({
                              ...currentProject,
                              developmentMessage: e.target.value,
                            })
                          }
                          placeholder={DEFAULT_DEVELOPMENT_MESSAGE}
                          className="w-full px-4 py-3 rounded-xl bg-zinc-950/80 border border-amber-500/25 text-white text-sm placeholder-gray-500 focus:outline-none focus:border-amber-400 resize-none"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Description */}
                <div>
                  <label className="block text-sm text-gray-400 mb-2">
                    Description
                  </label>
                  <textarea
                    rows={4}
                    value={currentProject.description}
                    onChange={(e) =>
                      setCurrentProject({
                        ...currentProject,
                        description: e.target.value,
                      })
                    }
                    className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white focus:outline-none focus:border-white/30 resize-none"
                  />
                </div>

                {/* Tech Stack */}
                <div>
                  <label className="block text-sm text-gray-400 mb-2">
                    Tech Stack (comma separated, e.g. "Flutter, Dart, Firebase")
                  </label>
                  <input
                    type="text"
                    value={techInput}
                    onChange={(e) => setTechInput(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white focus:outline-none focus:border-white/30"
                  />
                </div>

                {/* Pin to Top Toggle */}
                <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div
                      className={`p-2.5 rounded-xl border ${
                        currentProject.pinned
                          ? "bg-amber-500/15 border-amber-500/35 text-amber-300"
                          : "bg-white/5 border-white/10 text-gray-400"
                      }`}
                    >
                      <Pin className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-white">
                        Pin Project to Top
                      </div>
                      <p className="text-xs text-gray-400">
                        Pinned projects appear first on the public Projects page & Home Featured Work (you can pin multiple)
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setCurrentProject((prev) => ({
                        ...prev,
                        pinned: !prev.pinned,
                        pinnedAt: !prev.pinned ? prev.pinnedAt || Date.now() : undefined,
                      }))
                    }
                    className={`px-4 py-2 rounded-xl text-xs font-bold tracking-wide transition-all cursor-pointer flex-shrink-0 ${
                      currentProject.pinned
                        ? "bg-amber-500 text-black shadow-lg shadow-amber-500/20"
                        : "bg-white/5 border border-white/15 text-gray-300 hover:bg-white/10"
                    }`}
                  >
                    {currentProject.pinned ? "PINNED ✓" : "PIN PROJECT"}
                  </button>
                </div>

                {/* Modal Actions */}
                <div className="flex gap-4 pt-4 border-t border-white/10">
                  <button
                    onClick={handleSave}
                    disabled={uploadingImage}
                    className="flex-1 py-4 bg-white text-black hover:bg-gray-200 disabled:opacity-50 rounded-xl transition-all duration-300 font-bold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Save className="w-5 h-5" />
                    {uploadingImage ? "Uploading Image..." : "Save Project"}
                  </button>
                  <button
                    onClick={() => setIsOpen(false)}
                    className="px-6 py-4 bg-white/5 border border-white/10 hover:bg-white/10 rounded-xl transition-colors font-bold cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
