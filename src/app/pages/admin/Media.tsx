import { useState, useRef, useEffect, useCallback } from "react";
import { motion } from "motion/react";
import {
  Upload,
  FileText,
  Image as ImageIcon,
  Check,
  Download,
  ShieldAlert,
  Trash2,
  RefreshCw,
  ExternalLink,
  Copy,
  Cloud,
  FolderOpen,
  AlertCircle,
  Loader2,
  Replace,
  CheckCircle2,
  Sparkles,
} from "lucide-react";
import {
  ref,
  uploadBytesResumable,
  getDownloadURL,
  deleteObject,
  listAll,
  getMetadata,
  StorageReference,
} from "firebase/storage";
import { storage } from "../../firebase";
import { usePortfolio } from "../../context/PortfolioContext";
import hamimFallbackPic from "../../../../assets/hamim.png";

interface StorageAssetItem {
  name: string;
  fullPath: string;
  url: string;
  contentType: string;
  size: number;
  updated: string;
  category: "profile" | "resume" | "projects" | "assets";
}

function formatFileSize(bytes: number): string {
  if (!bytes) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function isFirebaseStorageUrl(url?: string): boolean {
  if (!url) return false;
  return (
    url.includes("firebasestorage.googleapis.com") ||
    url.includes(".firebasestorage.app")
  );
}

function classifyCategory(fullPath: string): StorageAssetItem["category"] {
  if (fullPath.startsWith("media/profile/")) return "profile";
  if (fullPath.startsWith("media/resume/")) return "resume";
  if (fullPath.startsWith("projects/")) return "projects";
  return "assets";
}

function sanitizeFilename(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, "_");
}

export function AdminMedia() {
  const { personalInfo, updatePersonalInfo, projects, updateProject } =
    usePortfolio();

  // Profile state
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileProgress, setProfileProgress] = useState(0);
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);

  // Resume state
  const [resumeLoading, setResumeLoading] = useState(false);
  const [resumeProgress, setResumeProgress] = useState(0);
  const [resumeSuccess, setResumeSuccess] = useState<string | null>(null);
  const [resumeError, setResumeError] = useState<string | null>(null);

  // Storage Library state
  const [storageAssets, setStorageAssets] = useState<StorageAssetItem[]>([]);
  const [loadingLibrary, setLoadingLibrary] = useState(true);
  const [libraryError, setLibraryError] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<
    "all" | "profile" | "resume" | "projects" | "assets"
  >("all");
  const [copiedPath, setCopiedPath] = useState<string | null>(null);
  const [busyPath, setBusyPath] = useState<string | null>(null);

  // General asset upload & item replace state
  const [assetUploading, setAssetUploading] = useState(false);
  const [assetUploadProgress, setAssetUploadProgress] = useState(0);
  const [replacingItem, setReplacingItem] = useState<StorageAssetItem | null>(
    null
  );

  const profileInputRef = useRef<HTMLInputElement>(null);
  const resumeInputRef = useRef<HTMLInputElement>(null);
  const generalAssetInputRef = useRef<HTMLInputElement>(null);
  const replaceItemInputRef = useRef<HTMLInputElement>(null);

  const hasCustomProfilePic =
    Boolean(personalInfo.profilePic) &&
    personalInfo.profilePic !== "/assets/hamim.png";
  const hasCustomResume = Boolean(personalInfo.resumeUrl);

  // Helper: upload a file to Firebase Storage with progress
  const uploadToFirebaseStorage = (
    storagePath: string,
    file: File,
    onProgress: (pct: number) => void
  ): Promise<{ url: string; fullPath: string }> => {
    return new Promise((resolve, reject) => {
      const storageRef = ref(storage, storagePath);
      const task = uploadBytesResumable(storageRef, file, {
        contentType: file.type || undefined,
      });

      task.on(
        "state_changed",
        (snapshot) => {
          const pct = Math.round(
            (snapshot.bytesTransferred / snapshot.totalBytes) * 100
          );
          onProgress(pct);
        },
        (err) => reject(err),
        async () => {
          try {
            const url = await getDownloadURL(task.snapshot.ref);
            resolve({ url, fullPath: task.snapshot.ref.fullPath });
          } catch (err) {
            reject(err);
          }
        }
      );
    });
  };

  // Helper: safely delete an object from Firebase Storage by path or download URL
  const safeDeleteFromStorage = async (pathOrUrl?: string) => {
    if (!pathOrUrl) return;
    if (
      !pathOrUrl.startsWith("media/") &&
      !pathOrUrl.startsWith("projects/") &&
      !isFirebaseStorageUrl(pathOrUrl)
    ) {
      return;
    }
    try {
      const targetRef = ref(storage, pathOrUrl);
      await deleteObject(targetRef);
    } catch (err: any) {
      if (err?.code !== "storage/object-not-found") {
        console.warn("Could not delete old Firebase Storage object:", err);
      }
    }
  };

  // Recursively collect all files under a Storage folder
  const collectItemsRecursively = async (
    folderRef: StorageReference
  ): Promise<StorageReference[]> => {
    const result = await listAll(folderRef);
    let items: StorageReference[] = [...result.items];
    for (const prefix of result.prefixes) {
      const nested = await collectItemsRecursively(prefix);
      items = items.concat(nested);
    }
    return items;
  };

  // Fetch all files stored in Firebase Storage
  const fetchStorageAssets = useCallback(async () => {
    setLoadingLibrary(true);
    setLibraryError(null);
    try {
      const rootRef = ref(storage, "");
      const allRefs = await collectItemsRecursively(rootRef);

      const loaded = await Promise.all(
        allRefs.map(async (itemRef): Promise<StorageAssetItem | null> => {
          try {
            const [url, meta] = await Promise.all([
              getDownloadURL(itemRef),
              getMetadata(itemRef),
            ]);
            return {
              name: itemRef.name,
              fullPath: itemRef.fullPath,
              url,
              contentType: meta.contentType || "application/octet-stream",
              size: meta.size || 0,
              updated: meta.updated || meta.timeCreated || "",
              category: classifyCategory(itemRef.fullPath),
            };
          } catch (err) {
            console.warn("Failed reading metadata for", itemRef.fullPath, err);
            return null;
          }
        })
      );

      const validItems = loaded
        .filter((x): x is StorageAssetItem => x !== null)
        .sort((a, b) => (b.updated || "").localeCompare(a.updated || ""));

      setStorageAssets(validItems);
    } catch (err: any) {
      console.error("Failed to list Firebase Storage assets:", err);
      if (err?.code === "storage/unauthorized") {
        setLibraryError(
          "Firebase Storage read/list permission denied. Ensure your Firebase Storage rules allow read/list and authenticated writes."
        );
      } else {
        setLibraryError(
          err?.message || "Could not load Firebase Storage files right now."
        );
      }
    } finally {
      setLoadingLibrary(false);
    }
  }, []);

  useEffect(() => {
    fetchStorageAssets();
  }, [fetchStorageAssets]);

  // Upload or Replace Profile Photo
  const handleProfilePicUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setProfileError("Please select a valid image file (JPG, PNG, WEBP).");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setProfileError("Image size must be under 10MB.");
      return;
    }

    setProfileLoading(true);
    setProfileProgress(0);
    setProfileError(null);
    setProfileSuccess(null);

    try {
      const previousPathOrUrl =
        personalInfo.profilePicPath ||
        (isFirebaseStorageUrl(personalInfo.profilePic)
          ? personalInfo.profilePic
          : undefined);

      const storagePath = `media/profile/${Date.now()}-${sanitizeFilename(
        file.name
      )}`;
      const { url, fullPath } = await uploadToFirebaseStorage(
        storagePath,
        file,
        setProfileProgress
      );

      await updatePersonalInfo({
        profilePic: url,
        profilePicPath: fullPath,
        profilePicName: file.name,
      });

      // Clean up old Storage file when replacing
      if (previousPathOrUrl && previousPathOrUrl !== fullPath) {
        await safeDeleteFromStorage(previousPathOrUrl);
      }

      setProfileSuccess(
        hasCustomProfilePic
          ? "Profile photo replaced in Firebase Storage!"
          : "Profile photo uploaded to Firebase Storage!"
      );
      await fetchStorageAssets();
    } catch (err: any) {
      console.error("Failed to upload profile pic:", err);
      setProfileError(
        err?.code === "storage/unauthorized"
          ? "Firebase Storage permission denied. Please check your Storage rules."
          : err?.message || "Failed to upload photo to Firebase Storage."
      );
    } finally {
      setProfileLoading(false);
    }
  };

  // Delete Profile Photo
  const handleDeleteProfilePic = async () => {
    if (
      !confirm(
        "Delete the active profile photo from Firebase Storage and revert to the default photo?"
      )
    ) {
      return;
    }

    setProfileLoading(true);
    setProfileError(null);
    setProfileSuccess(null);

    try {
      const target =
        personalInfo.profilePicPath ||
        (isFirebaseStorageUrl(personalInfo.profilePic)
          ? personalInfo.profilePic
          : undefined);

      await safeDeleteFromStorage(target);
      await updatePersonalInfo({
        profilePic: "",
        profilePicPath: "",
        profilePicName: "",
      });
      setProfileSuccess("Profile photo deleted. Public view reverted to default.");
      await fetchStorageAssets();
    } catch (err: any) {
      console.error("Failed to delete profile pic:", err);
      setProfileError(err?.message || "Failed to delete profile photo.");
    } finally {
      setProfileLoading(false);
    }
  };

  // Upload or Replace Resume PDF
  const handleResumeUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (
      file.type !== "application/pdf" &&
      !file.name.toLowerCase().endsWith(".pdf")
    ) {
      setResumeError("Please select a valid PDF document.");
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      setResumeError("PDF size must be under 20MB.");
      return;
    }

    setResumeLoading(true);
    setResumeProgress(0);
    setResumeError(null);
    setResumeSuccess(null);

    try {
      const previousPathOrUrl =
        personalInfo.resumePath ||
        (isFirebaseStorageUrl(personalInfo.resumeUrl)
          ? personalInfo.resumeUrl
          : undefined);

      const storagePath = `media/resume/${Date.now()}-${sanitizeFilename(
        file.name
      )}`;
      const { url, fullPath } = await uploadToFirebaseStorage(
        storagePath,
        file,
        setResumeProgress
      );

      await updatePersonalInfo({
        resumeUrl: url,
        resumePath: fullPath,
        resumeName: file.name,
      });

      // Clean up old Storage file when replacing
      if (previousPathOrUrl && previousPathOrUrl !== fullPath) {
        await safeDeleteFromStorage(previousPathOrUrl);
      }

      setResumeSuccess(
        hasCustomResume
          ? "Resume PDF replaced in Firebase Storage!"
          : "Resume PDF uploaded to Firebase Storage!"
      );
      await fetchStorageAssets();
    } catch (err: any) {
      console.error("Failed to upload resume:", err);
      setResumeError(
        err?.code === "storage/unauthorized"
          ? "Firebase Storage permission denied. Please check your Storage rules."
          : err?.message || "Failed to upload resume PDF to Firebase Storage."
      );
    } finally {
      setResumeLoading(false);
    }
  };

  // Delete Resume PDF
  const handleDeleteResume = async () => {
    if (
      !confirm(
        "Delete the uploaded resume PDF from Firebase Storage and revert to the default static resume?"
      )
    ) {
      return;
    }

    setResumeLoading(true);
    setResumeError(null);
    setResumeSuccess(null);

    try {
      const target =
        personalInfo.resumePath ||
        (isFirebaseStorageUrl(personalInfo.resumeUrl)
          ? personalInfo.resumeUrl
          : undefined);

      await safeDeleteFromStorage(target);
      await updatePersonalInfo({
        resumeUrl: "",
        resumePath: "",
        resumeName: "",
      });
      setResumeSuccess("Resume deleted. Public view reverted to default resume.");
      await fetchStorageAssets();
    } catch (err: any) {
      console.error("Failed to delete resume:", err);
      setResumeError(err?.message || "Failed to delete resume.");
    } finally {
      setResumeLoading(false);
    }
  };

  // Upload a general media asset into Firebase Storage
  const handleGeneralAssetUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (file.size > 20 * 1024 * 1024) {
      setLibraryError("File size must be under 20MB.");
      return;
    }

    setAssetUploading(true);
    setAssetUploadProgress(0);
    setLibraryError(null);

    try {
      const storagePath = `media/assets/${Date.now()}-${sanitizeFilename(
        file.name
      )}`;
      await uploadToFirebaseStorage(storagePath, file, setAssetUploadProgress);
      await fetchStorageAssets();
    } catch (err: any) {
      console.error("General asset upload failed:", err);
      setLibraryError(
        err?.code === "storage/unauthorized"
          ? "Firebase Storage permission denied. Check your Storage rules."
          : err?.message || "Failed to upload asset."
      );
    } finally {
      setAssetUploading(false);
    }
  };

  // Replace an existing item in Firebase Storage (and sync Firestore references if active)
  const handleTriggerReplaceItem = (item: StorageAssetItem) => {
    setReplacingItem(item);
    replaceItemInputRef.current?.click();
  };

  const handleReplaceItemFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    const targetItem = replacingItem;
    setReplacingItem(null);
    if (!file || !targetItem) return;

    setBusyPath(targetItem.fullPath);
    setLibraryError(null);

    try {
      const folder = targetItem.fullPath.includes("/")
        ? targetItem.fullPath.slice(0, targetItem.fullPath.lastIndexOf("/"))
        : "media/assets";
      const newPath = `${folder}/${Date.now()}-${sanitizeFilename(file.name)}`;

      const { url: newUrl, fullPath: createdPath } =
        await uploadToFirebaseStorage(newPath, file, () => {});

      // Sync active references in Firestore so public view immediately updates
      if (
        personalInfo.profilePic === targetItem.url ||
        personalInfo.profilePicPath === targetItem.fullPath
      ) {
        await updatePersonalInfo({
          profilePic: newUrl,
          profilePicPath: createdPath,
          profilePicName: file.name,
        });
      }

      if (
        personalInfo.resumeUrl === targetItem.url ||
        personalInfo.resumePath === targetItem.fullPath
      ) {
        await updatePersonalInfo({
          resumeUrl: newUrl,
          resumePath: createdPath,
          resumeName: file.name,
        });
      }

      // Sync any project using this Storage URL as its icon/image
      for (const proj of projects) {
        if (proj.image === targetItem.url) {
          updateProject(proj.id, { image: newUrl });
        }
      }

      // Delete old Storage object
      if (targetItem.fullPath !== createdPath) {
        await safeDeleteFromStorage(targetItem.fullPath);
      }

      await fetchStorageAssets();
    } catch (err: any) {
      console.error("Failed to replace Storage item:", err);
      setLibraryError(err?.message || "Failed to replace asset.");
    } finally {
      setBusyPath(null);
    }
  };

  // Delete an item from Firebase Storage (and clear any active Firestore references)
  const handleDeleteStorageItem = async (item: StorageAssetItem) => {
    const isActiveProfile =
      personalInfo.profilePic === item.url ||
      personalInfo.profilePicPath === item.fullPath;
    const isActiveResume =
      personalInfo.resumeUrl === item.url ||
      personalInfo.resumePath === item.fullPath;
    const linkedProjects = projects.filter((p) => p.image === item.url);

    const warningNote =
      isActiveProfile || isActiveResume || linkedProjects.length > 0
        ? "\n\nThis file is currently active on your public portfolio — deleting it will automatically update the public view."
        : "";

    if (!confirm(`Permanently delete "${item.name}" from Firebase Storage?${warningNote}`)) {
      return;
    }

    setBusyPath(item.fullPath);
    setLibraryError(null);

    try {
      await safeDeleteFromStorage(item.fullPath);

      if (isActiveProfile) {
        await updatePersonalInfo({
          profilePic: "",
          profilePicPath: "",
          profilePicName: "",
        });
      }
      if (isActiveResume) {
        await updatePersonalInfo({
          resumeUrl: "",
          resumePath: "",
          resumeName: "",
        });
      }
      for (const proj of linkedProjects) {
        updateProject(proj.id, { image: "🚀" });
      }

      await fetchStorageAssets();
    } catch (err: any) {
      console.error("Failed to delete Storage item:", err);
      setLibraryError(err?.message || "Failed to delete file from Storage.");
    } finally {
      setBusyPath(null);
    }
  };

  // Set any stored image/PDF as active Profile Photo or Resume
  const handleSetAsActive = async (item: StorageAssetItem) => {
    setBusyPath(item.fullPath);
    try {
      if (item.contentType.startsWith("image/")) {
        await updatePersonalInfo({
          profilePic: item.url,
          profilePicPath: item.fullPath,
          profilePicName: item.name,
        });
        setProfileSuccess("Active profile photo switched from Firebase Storage!");
      } else if (
        item.contentType === "application/pdf" ||
        item.name.toLowerCase().endsWith(".pdf")
      ) {
        await updatePersonalInfo({
          resumeUrl: item.url,
          resumePath: item.fullPath,
          resumeName: item.name,
        });
        setResumeSuccess("Active resume PDF switched from Firebase Storage!");
      }
    } finally {
      setBusyPath(null);
    }
  };

  const handleCopyUrl = (item: StorageAssetItem) => {
    navigator.clipboard.writeText(item.url);
    setCopiedPath(item.fullPath);
    setTimeout(() => setCopiedPath(null), 2000);
  };

  const filteredAssets = storageAssets.filter((item) =>
    categoryFilter === "all" ? true : item.category === categoryFilter
  );

  const getActiveLabel = (item: StorageAssetItem): string | null => {
    if (
      personalInfo.profilePic === item.url ||
      personalInfo.profilePicPath === item.fullPath
    ) {
      return "Active Profile Photo";
    }
    if (
      personalInfo.resumeUrl === item.url ||
      personalInfo.resumePath === item.fullPath
    ) {
      return "Active Resume PDF";
    }
    const usedBy = projects.find((p) => p.image === item.url);
    if (usedBy) {
      return `Project: ${usedBy.name}`;
    }
    return null;
  };

  return (
    <div className="p-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8 flex flex-wrap items-center justify-between gap-4"
      >
        <div>
          <h1 className="text-3xl font-bold mb-2">Media & Assets</h1>
          <p className="text-gray-400">
            Upload, replace, delete, and manage live Firebase Storage assets synced to your public portfolio
          </p>
        </div>
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-green-500/10 border border-green-500/25 text-green-400 text-xs font-semibold">
          <Cloud className="w-4 h-4" />
          <span>Firebase Storage Connected</span>
        </div>
      </motion.div>

      {/* Main Assets Grid */}
      <div className="grid md:grid-cols-2 gap-8 mb-10">
        {/* Profile Picture Uploader */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.1 }}
          className="p-6 rounded-2xl bg-white/5 border border-white/10 flex flex-col justify-between"
        >
          <div>
            <div className="flex items-start justify-between gap-3 mb-6">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-blue-500/10 rounded-xl">
                  <ImageIcon className="w-6 h-6 text-blue-400" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white">
                    Profile Photo Asset
                  </h3>
                  <p className="text-sm text-gray-400">
                    Directly syncs to home page orb avatar
                  </p>
                </div>
              </div>
              <span
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border whitespace-nowrap ${
                  isFirebaseStorageUrl(personalInfo.profilePic)
                    ? "bg-green-500/15 text-green-400 border-green-500/30"
                    : hasCustomProfilePic
                    ? "bg-blue-500/15 text-blue-300 border-blue-500/30"
                    : "bg-white/5 text-gray-400 border-white/10"
                }`}
              >
                {isFirebaseStorageUrl(personalInfo.profilePic)
                  ? "Firebase Storage"
                  : hasCustomProfilePic
                  ? "Legacy / URL"
                  : "Default Local"}
              </span>
            </div>

            {/* Active Preview */}
            <div className="flex flex-col justify-center items-center p-6 bg-zinc-900 border border-white/5 rounded-xl mb-5 relative overflow-hidden group min-h-[230px]">
              <div className="relative">
                <img
                  src={
                    hasCustomProfilePic
                      ? personalInfo.profilePic
                      : hamimFallbackPic
                  }
                  alt="Current Profile Pic"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = hamimFallbackPic;
                  }}
                  className="w-40 h-40 rounded-full object-cover border-2 border-white/20 shadow-2xl transition-transform group-hover:scale-105"
                />
                {hasCustomProfilePic && (
                  <a
                    href={personalInfo.profilePic}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="absolute inset-0 rounded-full bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center gap-1.5 transition-opacity text-xs text-white font-semibold"
                  >
                    <ExternalLink className="w-4 h-4" />
                    <span>Open Full</span>
                  </a>
                )}
              </div>
              <p className="text-xs text-gray-400 mt-3 truncate max-w-full px-4">
                {personalInfo.profilePicName
                  ? personalInfo.profilePicName
                  : isFirebaseStorageUrl(personalInfo.profilePic)
                  ? "Stored in Firebase Storage"
                  : hasCustomProfilePic
                  ? "Active custom photo (upload to move to Firebase Storage)"
                  : "Using default local fallback photo"}
              </p>
            </div>

            {profileLoading && (
              <div className="mb-4 space-y-1.5">
                <div className="flex justify-between text-xs text-blue-300">
                  <span>Uploading to Firebase Storage...</span>
                  <span>{profileProgress}%</span>
                </div>
                <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-blue-500 to-purple-500 transition-all duration-200"
                    style={{ width: `${profileProgress}%` }}
                  />
                </div>
              </div>
            )}

            {profileSuccess && (
              <div className="mb-4 p-3 rounded-xl bg-green-500/10 border border-green-500/25 text-xs text-green-400 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                <span>{profileSuccess}</span>
              </div>
            )}

            {profileError && (
              <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/25 text-xs text-red-400 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span>{profileError}</span>
              </div>
            )}
          </div>

          <div>
            <input
              type="file"
              ref={profileInputRef}
              onChange={handleProfilePicUpload}
              accept="image/*"
              className="hidden"
            />
            <div className="flex gap-3">
              <button
                onClick={() => profileInputRef.current?.click()}
                disabled={profileLoading}
                className="flex-1 py-3.5 px-4 rounded-xl font-bold transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer bg-white text-black hover:bg-gray-200 disabled:opacity-50"
              >
                {profileLoading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>Processing...</span>
                  </>
                ) : hasCustomProfilePic ? (
                  <>
                    <Replace className="w-5 h-5" />
                    <span>Replace Photo</span>
                  </>
                ) : (
                  <>
                    <Upload className="w-5 h-5" />
                    <span>Upload New Photo</span>
                  </>
                )}
              </button>

              {hasCustomProfilePic && (
                <button
                  onClick={handleDeleteProfilePic}
                  disabled={profileLoading}
                  title="Delete from Firebase Storage"
                  className="px-4 py-3.5 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-red-400 font-semibold flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Trash2 className="w-5 h-5" />
                  <span>Delete</span>
                </button>
              )}
            </div>
            <p className="text-center text-xs text-gray-500 mt-2">
              Stored in Firebase Storage (`media/profile/`). Auto-syncs to public portfolio.
            </p>
          </div>
        </motion.div>

        {/* Resume PDF Uploader */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.1 }}
          className="p-6 rounded-2xl bg-white/5 border border-white/10 flex flex-col justify-between"
        >
          <div>
            <div className="flex items-start justify-between gap-3 mb-6">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-purple-500/10 rounded-xl">
                  <FileText className="w-6 h-6 text-purple-400" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white">
                    Professional PDF Resume
                  </h3>
                  <p className="text-sm text-gray-400">
                    Directly syncs to download resume button
                  </p>
                </div>
              </div>
              <span
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border whitespace-nowrap ${
                  isFirebaseStorageUrl(personalInfo.resumeUrl)
                    ? "bg-green-500/15 text-green-400 border-green-500/30"
                    : hasCustomResume
                    ? "bg-purple-500/15 text-purple-300 border-purple-500/30"
                    : "bg-white/5 text-gray-400 border-white/10"
                }`}
              >
                {isFirebaseStorageUrl(personalInfo.resumeUrl)
                  ? "Firebase Storage"
                  : hasCustomResume
                  ? "Legacy Base64"
                  : "Default Local"}
              </span>
            </div>

            {/* Active Preview */}
            <div className="flex flex-col justify-center items-center p-6 bg-zinc-900 border border-white/5 rounded-xl mb-5 min-h-[230px]">
              {hasCustomResume ? (
                <div className="text-center space-y-4">
                  <div className="w-20 h-20 bg-purple-500/10 rounded-2xl border border-purple-500/30 flex items-center justify-center mx-auto shadow-lg">
                    <FileText className="w-10 h-10 text-purple-400" />
                  </div>
                  <div>
                    <h4 className="font-bold text-white break-all px-4">
                      {personalInfo.resumeName || "Resume_of_Hamim.pdf"}
                    </h4>
                    <p className="text-xs text-green-400 mt-1">
                      {isFirebaseStorageUrl(personalInfo.resumeUrl)
                        ? "Live on Firebase Storage"
                        : "Live Database Connection Sync'd"}
                    </p>
                  </div>
                  <div className="flex flex-wrap justify-center gap-2">
                    <a
                      href={personalInfo.resumeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      download={personalInfo.resumeName || "Resume_of_Hamim.pdf"}
                      className="px-4 py-2 bg-white/10 hover:bg-white/20 border border-white/15 rounded-lg text-xs font-semibold tracking-wider flex items-center gap-1.5 text-white transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Open / Download PDF
                    </a>
                  </div>
                </div>
              ) : (
                <div className="text-center text-gray-500">
                  <ShieldAlert className="w-16 h-16 mx-auto mb-2 text-zinc-700" />
                  <p className="text-sm">Default local static resume active</p>
                  <p className="text-xs text-zinc-600 mt-1">
                    Upload a PDF to host it on Firebase Storage
                  </p>
                </div>
              )}
            </div>

            {resumeLoading && (
              <div className="mb-4 space-y-1.5">
                <div className="flex justify-between text-xs text-purple-300">
                  <span>Uploading PDF to Firebase Storage...</span>
                  <span>{resumeProgress}%</span>
                </div>
                <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-purple-500 to-blue-400 transition-all duration-200"
                    style={{ width: `${resumeProgress}%` }}
                  />
                </div>
              </div>
            )}

            {resumeSuccess && (
              <div className="mb-4 p-3 rounded-xl bg-green-500/10 border border-green-500/25 text-xs text-green-400 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                <span>{resumeSuccess}</span>
              </div>
            )}

            {resumeError && (
              <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/25 text-xs text-red-400 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span>{resumeError}</span>
              </div>
            )}
          </div>

          <div>
            <input
              type="file"
              ref={resumeInputRef}
              onChange={handleResumeUpload}
              accept=".pdf,application/pdf"
              className="hidden"
            />
            <div className="flex gap-3">
              <button
                onClick={() => resumeInputRef.current?.click()}
                disabled={resumeLoading}
                className="flex-1 py-3.5 px-4 rounded-xl font-bold transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer bg-white text-black hover:bg-gray-200 disabled:opacity-50"
              >
                {resumeLoading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>Processing...</span>
                  </>
                ) : hasCustomResume ? (
                  <>
                    <Replace className="w-5 h-5" />
                    <span>Replace Resume PDF</span>
                  </>
                ) : (
                  <>
                    <Upload className="w-5 h-5" />
                    <span>Upload New Resume PDF</span>
                  </>
                )}
              </button>

              {hasCustomResume && (
                <button
                  onClick={handleDeleteResume}
                  disabled={resumeLoading}
                  title="Delete from Firebase Storage"
                  className="px-4 py-3.5 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-red-400 font-semibold flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Trash2 className="w-5 h-5" />
                  <span>Delete</span>
                </button>
              )}
            </div>
            <p className="text-center text-xs text-gray-500 mt-2">
              Accepts .pdf files up to 20MB. Stored in Firebase Storage (`media/resume/`).
            </p>
          </div>
        </motion.div>
      </div>

      {/* Firebase Storage Browser */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        className="p-6 rounded-2xl bg-white/5 border border-white/10 mb-8"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-cyan-500/10 rounded-xl">
              <FolderOpen className="w-6 h-6 text-cyan-400" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">
                Firebase Storage Library ({storageAssets.length})
              </h2>
              <p className="text-sm text-gray-400">
                All files stored in your Firebase Storage bucket — replace, delete, copy URL, or set active on your site
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <input
              type="file"
              ref={generalAssetInputRef}
              onChange={handleGeneralAssetUpload}
              accept="image/*,.pdf,application/pdf"
              className="hidden"
            />
            <input
              type="file"
              ref={replaceItemInputRef}
              onChange={handleReplaceItemFileChange}
              accept="image/*,.pdf,application/pdf"
              className="hidden"
            />

            <button
              onClick={() => generalAssetInputRef.current?.click()}
              disabled={assetUploading}
              className="px-4 py-2.5 rounded-xl bg-white text-black hover:bg-gray-200 text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
            >
              {assetUploading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Uploading {assetUploadProgress}%</span>
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4" />
                  <span>Upload Asset</span>
                </>
              )}
            </button>

            <button
              onClick={fetchStorageAssets}
              disabled={loadingLibrary}
              className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-gray-200 flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw
                className={`w-4 h-4 ${loadingLibrary ? "animate-spin" : ""}`}
              />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap gap-2 mb-6">
          {(
            [
              { id: "all", label: "All Files" },
              { id: "profile", label: "Profile Photos" },
              { id: "resume", label: "Resumes" },
              { id: "projects", label: "Project Icons" },
              { id: "assets", label: "General Assets" },
            ] as const
          ).map((tab) => {
            const count =
              tab.id === "all"
                ? storageAssets.length
                : storageAssets.filter((a) => a.category === tab.id).length;
            return (
              <button
                key={tab.id}
                onClick={() => setCategoryFilter(tab.id)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  categoryFilter === tab.id
                    ? "bg-white text-black"
                    : "bg-white/5 text-gray-400 hover:text-white hover:bg-white/10 border border-white/10"
                }`}
              >
                {tab.label} ({count})
              </button>
            );
          })}
        </div>

        {libraryError && (
          <div className="mb-5 p-4 rounded-xl bg-red-500/10 border border-red-500/25 text-xs text-red-300 flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-red-400" />
            <span>{libraryError}</span>
          </div>
        )}

        {loadingLibrary ? (
          <div className="py-16 flex flex-col items-center justify-center text-gray-400 gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-purple-400" />
            <p className="text-sm">Loading assets from Firebase Storage...</p>
          </div>
        ) : filteredAssets.length === 0 ? (
          <div className="py-14 rounded-xl border border-dashed border-white/10 text-center text-gray-500">
            <Cloud className="w-12 h-12 mx-auto mb-3 text-zinc-700" />
            <p className="text-sm font-medium text-gray-400">
              No files stored in this category yet
            </p>
            <p className="text-xs text-gray-500 mt-1">
              Upload a Profile Photo, Resume PDF, Project Icon, or General Asset above and it will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredAssets.map((item) => {
              const isImage = item.contentType.startsWith("image/");
              const isPdf =
                item.contentType === "application/pdf" ||
                item.name.toLowerCase().endsWith(".pdf");
              const activeLabel = getActiveLabel(item);
              const isBusy = busyPath === item.fullPath;

              return (
                <div
                  key={item.fullPath}
                  className={`rounded-xl bg-zinc-900/90 border overflow-hidden flex flex-col transition-all ${
                    activeLabel
                      ? "border-green-500/40 shadow-lg shadow-green-500/5"
                      : "border-white/10 hover:border-white/20"
                  }`}
                >
                  {/* Preview Area */}
                  <div className="relative h-40 bg-black/50 flex items-center justify-center overflow-hidden">
                    {isImage ? (
                      <img
                        src={item.url}
                        alt={item.name}
                        className="w-full h-full object-contain p-2"
                        loading="lazy"
                      />
                    ) : (
                      <div className="flex flex-col items-center gap-2 text-purple-400">
                        <FileText className="w-12 h-12" />
                        <span className="text-[11px] font-mono uppercase tracking-wider text-purple-300">
                          {isPdf ? "PDF Document" : "File"}
                        </span>
                      </div>
                    )}

                    {/* Top-left Category Badge */}
                    <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-black/75 border border-white/15 text-[10px] font-mono uppercase text-gray-300">
                      {item.category}
                    </span>

                    {/* Top-right Active Badge */}
                    {activeLabel && (
                      <span className="absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-full bg-green-500/20 border border-green-500/40 text-[10px] font-bold text-green-300 flex items-center gap-1 backdrop-blur-sm">
                        <Sparkles className="w-3 h-3" />
                        <span>{activeLabel}</span>
                      </span>
                    )}

                    {isBusy && (
                      <div className="absolute inset-0 bg-black/70 flex items-center justify-center">
                        <Loader2 className="w-6 h-6 text-white animate-spin" />
                      </div>
                    )}
                  </div>

                  {/* Metadata & Actions */}
                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <p
                        className="text-sm font-semibold text-white truncate"
                        title={item.name}
                      >
                        {item.name}
                      </p>
                      <p
                        className="text-[11px] text-gray-500 truncate mt-0.5"
                        title={item.fullPath}
                      >
                        {item.fullPath}
                      </p>
                      <div className="flex items-center justify-between text-[11px] text-gray-400 mt-1.5">
                        <span>{formatFileSize(item.size)}</span>
                        {item.updated && (
                          <span>
                            {new Date(item.updated).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="space-y-2 pt-2 border-t border-white/5">
                      {(isImage || isPdf) && !activeLabel && (
                        <button
                          onClick={() => handleSetAsActive(item)}
                          disabled={isBusy}
                          className="w-full py-2 px-3 rounded-lg bg-purple-500/15 hover:bg-purple-500/25 border border-purple-500/30 text-purple-300 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>
                            {isImage
                              ? "Set as Profile Photo"
                              : "Set as Active Resume"}
                          </span>
                        </button>
                      )}

                      <div className="grid grid-cols-4 gap-1.5">
                        <button
                          onClick={() => handleTriggerReplaceItem(item)}
                          disabled={isBusy}
                          title="Replace file"
                          className="py-2 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-gray-200 text-xs flex items-center justify-center gap-1 transition-colors cursor-pointer disabled:opacity-50"
                        >
                          <Replace className="w-3.5 h-3.5" />
                        </button>

                        <button
                          onClick={() => handleCopyUrl(item)}
                          title="Copy Firebase Storage URL"
                          className="py-2 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-gray-200 text-xs flex items-center justify-center gap-1 transition-colors cursor-pointer"
                        >
                          {copiedPath === item.fullPath ? (
                            <Check className="w-3.5 h-3.5 text-green-400" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>

                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Open in new tab"
                          className="py-2 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-gray-200 text-xs flex items-center justify-center transition-colors"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>

                        <button
                          onClick={() => handleDeleteStorageItem(item)}
                          disabled={isBusy}
                          title="Delete permanently"
                          className="py-2 rounded-lg bg-red-500/10 hover:bg-red-500/25 border border-red-500/25 text-red-400 text-xs flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </motion.div>

      {/* Info Notice Box */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="p-6 rounded-xl bg-zinc-900 border border-green-500/20 flex gap-4 items-start"
      >
        <Cloud className="w-6 h-6 text-green-400 flex-shrink-0 mt-1" />
        <div>
          <h4 className="font-bold text-white mb-1">
            Firebase Cloud Storage Live Sync
          </h4>
          <p className="text-sm text-gray-400 leading-relaxed">
            All profile photos, resume PDFs, project icons, and media assets are uploaded directly to Firebase Cloud Storage (`thedevhamim.firebasestorage.app`). Replacing or deleting any active item automatically cleans up old files and updates your public portfolio in real time.
          </p>
        </div>
      </motion.div>
    </div>
  );
}
