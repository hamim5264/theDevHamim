import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Plus, Edit, Trash2, Calendar, X, Check, Pin, ArrowUp, ArrowDown } from "lucide-react";
import { usePortfolio, TimelineEvent, calculateDuration, isTimelineEventPresent } from "../../context/PortfolioContext";

export function AdminTimeline() {
  const { timelineEvents, addTimelineEvent, updateTimelineEvent, deleteTimelineEvent, reorderTimelineEvents } = usePortfolio();

  // Modal States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"add" | "edit">("add");
  const [editingEventId, setEditingEventId] = useState<string | number>("");

  // Form States
  const [formStartYear, setFormStartYear] = useState("");
  const [formStartMonth, setFormStartMonth] = useState("");
  const [formStartDay, setFormStartDay] = useState("");
  const [formEndYear, setFormEndYear] = useState("");
  const [formEndMonth, setFormEndMonth] = useState("");
  const [formEndDay, setFormEndDay] = useState("");
  const [formIsPresent, setFormIsPresent] = useState(false);
  const [formPresentPosition, setFormPresentPosition] = useState<number>(1);
  const [formTitle, setFormTitle] = useState("");
  const [formSubtitle, setFormSubtitle] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formTech, setFormTech] = useState("");
  const [formType, setFormType] = useState<"milestone" | "achievement" | "career" | "learning" | "work" | "family_business" | "edu" | "cert" | "hobby">("work");

  const monthsList = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  const presentEvents = timelineEvents.filter((ev) => isTimelineEventPresent(ev));

  const openAddModal = () => {
    setModalMode("add");
    setFormStartYear(new Date().getFullYear().toString());
    setFormStartMonth("");
    setFormStartDay("");
    setFormEndYear("");
    setFormEndMonth("");
    setFormEndDay("");
    setFormIsPresent(false);
    setFormPresentPosition(1);
    setFormTitle("");
    setFormSubtitle("");
    setFormDescription("");
    setFormTech("");
    setFormType("work");
    setIsModalOpen(true);
  };

  const openEditModal = (event: TimelineEvent) => {
    setModalMode("edit");
    setEditingEventId(event.id);

    let sYear = event.startYear || "";
    let sMonth = event.startMonth || "";
    let sDay = event.startDay || "";
    let eYear = event.endYear || "";
    let eMonth = event.endMonth || "";
    let eDay = event.endDay || "";
    let isPres = isTimelineEventPresent(event);

    if (!sYear && event.year) {
      if (event.year.toLowerCase().includes("present")) {
        isPres = true;
      }
      const matches = event.year.match(/\d{4}/g);
      if (matches && matches.length >= 1) {
        sYear = matches[0];
        if (matches.length >= 2 && !isPres) {
          eYear = matches[matches.length - 1];
        }
      }
    }

    const existingPresentIndex = presentEvents.findIndex((ev) => ev.id === event.id);

    setFormStartYear(sYear || new Date().getFullYear().toString());
    setFormStartMonth(sMonth);
    setFormStartDay(sDay);
    setFormEndYear(eYear);
    setFormEndMonth(eMonth);
    setFormEndDay(eDay);
    setFormIsPresent(isPres);
    setFormPresentPosition(existingPresentIndex >= 0 ? existingPresentIndex + 1 : 1);
    setFormTitle(event.title);
    setFormSubtitle(event.subtitle || "");
    setFormDescription(event.description);
    setFormTech(event.tech);
    setFormType(event.type);
    setIsModalOpen(true);
  };

  const applyPresentOrder = (targetId: string | number, targetIndex: number, baseEvents: TimelineEvent[]) => {
    const currentPresent = baseEvents.filter((ev) => isTimelineEventPresent(ev));
    const withoutTarget = currentPresent.filter((ev) => ev.id !== targetId);
    const targetEvent = currentPresent.find((ev) => ev.id === targetId);
    if (!targetEvent) return baseEvents;

    const clampedIndex = Math.max(0, Math.min(targetIndex, withoutTarget.length));
    const orderedPresent = [...withoutTarget];
    orderedPresent.splice(clampedIndex, 0, targetEvent);

    const priorityMap = new Map<string | number, number>();
    orderedPresent.forEach((ev, idx) => priorityMap.set(ev.id, idx + 1));

    return baseEvents.map((ev) =>
      priorityMap.has(ev.id)
        ? { ...ev, isPresent: true, presentPriority: priorityMap.get(ev.id) }
        : { ...ev, presentPriority: undefined }
    );
  };

  const handleSetPresentFirst = (eventId: string | number) => {
    const reordered = applyPresentOrder(eventId, 0, timelineEvents);
    reorderTimelineEvents(reordered);
  };

  const handleMovePresent = (eventId: string | number, direction: "up" | "down") => {
    const currentIdx = presentEvents.findIndex((ev) => ev.id === eventId);
    if (currentIdx === -1) return;
    const nextIdx = direction === "up" ? currentIdx - 1 : currentIdx + 1;
    if (nextIdx < 0 || nextIdx >= presentEvents.length) return;
    const reordered = applyPresentOrder(eventId, nextIdx, timelineEvents);
    reorderTimelineEvents(reordered);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formStartYear.trim() || (!formIsPresent && !formEndYear.trim()) || !formTitle.trim() || !formDescription.trim()) return;

    const startStr = [
      formStartMonth ? formStartMonth.slice(0, 3) : "",
      formStartDay ? (formStartMonth ? `${formStartDay},` : formStartDay) : "",
      formStartYear
    ].filter(Boolean).join(" ");

    const endStr = formIsPresent
      ? "Present"
      : [
          formEndMonth ? formEndMonth.slice(0, 3) : "",
          formEndDay ? (formEndMonth ? `${formEndDay},` : formEndDay) : "",
          formEndYear
        ].filter(Boolean).join(" ");

    const displayYear = (startStr === endStr || !endStr) ? startStr : `${startStr} - ${endStr}`;
    const eventId = modalMode === "add" ? Date.now().toString() : editingEventId;

    const eventData: TimelineEvent = {
      id: eventId,
      year: displayYear,
      startYear: formStartYear.trim(),
      startMonth: formStartMonth || "",
      startDay: formStartDay || "",
      endYear: formIsPresent ? "" : formEndYear.trim(),
      endMonth: formIsPresent ? "" : (formEndMonth || ""),
      endDay: formIsPresent ? "" : (formEndDay || ""),
      isPresent: formIsPresent,
      presentPriority: formIsPresent ? formPresentPosition : undefined,
      title: formTitle.trim(),
      subtitle: formSubtitle.trim() || "",
      description: formDescription.trim(),
      tech: formTech.trim(),
      type: formType,
    };

    if (formIsPresent) {
      const nextList =
        modalMode === "add"
          ? [eventData, ...timelineEvents]
          : timelineEvents.map((ev) => (ev.id === editingEventId ? { ...ev, ...eventData } : ev));
      const reordered = applyPresentOrder(eventId, Math.max(0, formPresentPosition - 1), nextList);
      reorderTimelineEvents(reordered);
    } else if (modalMode === "add") {
      addTimelineEvent(eventData);
    } else {
      updateTimelineEvent(editingEventId, eventData);
    }

    setIsModalOpen(false);
  };

  const handleDelete = (id: string | number, title: string) => {
    if (confirm(`Are you sure you want to delete event "${title}"?`)) {
      deleteTimelineEvent(id);
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'work': return 'blue';
      case 'family_business': return 'amber';
      case 'edu': return 'green';
      case 'cert': return 'orange';
      case 'hobby': return 'pink';
      case 'milestone': return 'purple';
      case 'achievement': return 'emerald';
      case 'career': return 'cyan';
      case 'learning': return 'indigo';
      default: return 'gray';
    }
  };

  return (
    <div className="p-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8 flex items-center justify-between"
      >
        <div>
          <h1 className="text-3xl font-bold mb-2">Life Journey Timeline</h1>
          <p className="text-gray-400">Manage your career and life milestones</p>
        </div>
        <button 
          onClick={openAddModal}
          className="px-6 py-3 bg-white text-black rounded-lg hover:bg-gray-200 transition-colors flex items-center gap-2 font-medium active:scale-95"
        >
          <Plus className="w-5 h-5" />
          Add Event
        </button>
      </motion.div>

      {/* Timeline */}
      <div className="max-w-4xl">
        <AnimatePresence mode="popLayout">
          {timelineEvents.map((event) => {
            const isPres = isTimelineEventPresent(event);
            const presentRank = isPres
              ? presentEvents.findIndex((ev) => ev.id === event.id) + 1
              : 0;

            return (
            <motion.div
              key={event.id}
              layout
              initial={{ opacity: 0, x: -50 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.3 }}
              className="relative pl-12 pb-12 border-l-2 border-white/20 last:pb-0"
            >
              {/* Timeline Dot */}
              <div className={`absolute left-0 top-0 w-6 h-6 -translate-x-[13px] rounded-full bg-${getTypeColor(event.type)}-500 ring-4 ring-black flex items-center justify-center`}>
                <Calendar className="w-3 h-3 text-white" />
              </div>

              {/* Event Card */}
              <div className={`p-6 rounded-xl bg-white/5 hover:bg-white/10 transition-all duration-300 group border ${
                isPres && presentRank === 1 ? "border-amber-500/35" : "border-white/10"
              }`}>
                <div className="flex items-start justify-between gap-4 mb-4">
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-2.5 mb-2">
                      <span className="text-sm font-mono text-blue-400 font-semibold">{event.year}</span>
                      
                      {/* Duration Count Chip */}
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-500/20 text-purple-300 border border-purple-500/30">
                        {calculateDuration(event)}
                      </span>

                      {isPres && (
                        <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-green-500/20 text-green-400 border border-green-500/30">
                          Present
                        </span>
                      )}

                      {isPres && presentEvents.length > 1 && (
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                          presentRank === 1
                            ? "bg-amber-500/20 text-amber-300 border-amber-500/35"
                            : "bg-white/5 text-gray-300 border-white/15"
                        }`}>
                          {presentRank === 1 && <Pin className="w-3 h-3 fill-amber-400/30" />}
                          {presentRank === 1 ? "#1 Shown First" : `Present #${presentRank}`}
                        </span>
                      )}
                      
                      <span className={`px-3 py-0.5 rounded-full text-xs bg-${getTypeColor(event.type)}-500/20 text-${getTypeColor(event.type)}-400 border border-${getTypeColor(event.type)}-500/30 capitalize`}>
                        {event.type.replace('_', ' ')}
                      </span>
                    </div>
                    <h3 className="text-2xl font-bold mb-1 text-white">{event.title}</h3>
                    {event.subtitle && (
                      <h4 className="text-sm font-medium mb-3 text-gray-400">{event.subtitle}</h4>
                    )}
                    <p className="text-gray-400 mb-4 leading-relaxed">{event.description}</p>
                    {event.tech && (
                      <span className="inline-block px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs text-gray-300">
                        {event.tech}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1 flex-shrink-0">
                    {isPres && presentEvents.length > 1 && (
                      <div className="flex items-center gap-1 mr-1">
                        {presentRank > 1 && (
                          <button
                            onClick={() => handleSetPresentFirst(event.id)}
                            className="px-2.5 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                            title="Show this Present event first in public timeline"
                          >
                            <Pin className="w-3 h-3" />
                            <span>Show First</span>
                          </button>
                        )}
                        <button
                          onClick={() => handleMovePresent(event.id, "up")}
                          disabled={presentRank <= 1}
                          className="p-1.5 rounded-lg hover:bg-white/10 disabled:opacity-25 transition-colors cursor-pointer disabled:cursor-not-allowed"
                          title="Move up"
                        >
                          <ArrowUp className="w-4 h-4 text-amber-300" />
                        </button>
                        <button
                          onClick={() => handleMovePresent(event.id, "down")}
                          disabled={presentRank >= presentEvents.length}
                          className="p-1.5 rounded-lg hover:bg-white/10 disabled:opacity-25 transition-colors cursor-pointer disabled:cursor-not-allowed"
                          title="Move down"
                        >
                          <ArrowDown className="w-4 h-4 text-amber-300" />
                        </button>
                      </div>
                    )}
                    <button 
                      onClick={() => openEditModal(event)}
                      className="p-2 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
                      title="Edit Event"
                    >
                      <Edit className="w-4 h-4 text-gray-400 hover:text-white" />
                    </button>
                    <button 
                      onClick={() => handleDelete(event.id, event.title)}
                      className="p-2 rounded-lg hover:bg-red-500/10 transition-colors cursor-pointer"
                      title="Delete Event"
                    >
                      <Trash2 className="w-4 h-4 text-gray-400 hover:text-red-400" />
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Stats Summary */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-6"
      >
        <div className="p-6 rounded-xl bg-white/5 border border-white/10">
          <p className="text-gray-400 text-sm mb-1">Total Events</p>
          <p className="text-3xl font-bold">{timelineEvents.length}</p>
        </div>
        <div className="p-6 rounded-xl bg-white/5 border border-white/10">
          <p className="text-gray-400 text-sm mb-1">Professional Experience</p>
          <p className="text-3xl font-bold text-blue-400">
            {timelineEvents.filter(e => e.type === 'work').length} Cards
          </p>
        </div>
        <div className="p-6 rounded-xl bg-white/5 border border-white/10">
          <p className="text-gray-400 text-sm mb-1">Certifications & Edu</p>
          <p className="text-3xl font-bold text-green-400">
            {timelineEvents.filter(e => e.type === 'edu' || e.type === 'cert').length}
          </p>
        </div>
        <div className="p-6 rounded-xl bg-white/5 border border-white/10">
          <p className="text-gray-400 text-sm mb-1">Creative hobbies</p>
          <p className="text-3xl font-bold text-pink-400">
            {timelineEvents.filter(e => e.type === 'hobby').length}
          </p>
        </div>
      </motion.div>

      {/* Add/Edit Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-2xl max-h-[85vh] flex flex-col bg-zinc-900 border border-white/10 rounded-2xl shadow-2xl overflow-hidden"
            >
              {/* Header */}
              <div className="flex items-center justify-between p-6 border-b border-white/10 shrink-0">
                <h3 className="text-xl font-bold text-white">
                  {modalMode === "add" ? "Add New Event" : "Edit Event"}
                </h3>
                <button 
                  onClick={() => setIsModalOpen(false)}
                  className="p-2 rounded-lg hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Form */}
              <form onSubmit={handleSave} className="p-6 space-y-5 overflow-y-auto custom-scrollbar">
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-2">Event Type</label>
                  <select
                    value={formType}
                    onChange={(e) => setFormType(e.target.value as any)}
                    className="w-full px-4 py-3 rounded-lg bg-zinc-800 border border-white/10 text-white focus:outline-none focus:border-white/30 transition-colors"
                  >
                    <option value="work">Work Experience</option>
                    <option value="family_business">Family Business</option>
                    <option value="edu">Education</option>
                    <option value="cert">Certification</option>
                    <option value="hobby">Hobby / Passion</option>
                    <option value="milestone">Milestone</option>
                    <option value="achievement">Achievement</option>
                    <option value="career">Career Change</option>
                    <option value="learning">Learning Path</option>
                  </select>
                </div>

                {/* Time Period Section - Landscape Container Box */}
                <div className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-semibold text-gray-200">Time Period</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        id="presentCheckbox"
                        checked={formIsPresent}
                        onChange={(e) => {
                          setFormIsPresent(e.target.checked);
                          if (e.target.checked) {
                            setFormEndYear("");
                            setFormEndMonth("");
                            setFormEndDay("");
                          }
                        }}
                        className="w-4 h-4 rounded border-white/20 bg-white/5 text-blue-500 focus:ring-0 focus:ring-offset-0 cursor-pointer"
                      />
                      <label htmlFor="presentCheckbox" className="text-sm font-medium text-gray-300 cursor-pointer">
                        I currently work here
                      </label>
                    </div>
                  </div>
                  
                  <div className="grid md:grid-cols-2 gap-4 items-center pt-1">
                    {/* Start Date */}
                    <div>
                      <span className="block text-xs text-gray-400 mb-1.5 font-medium">Start Date</span>
                      <div className="grid grid-cols-3 gap-2">
                        {/* Start Year */}
                        <select
                          required
                          size={1}
                          value={formStartYear}
                          onChange={(e) => setFormStartYear(e.target.value)}
                          className="select-compact px-2.5 py-2 text-sm rounded-lg bg-zinc-800 border border-white/10 text-white focus:outline-none focus:border-white/30 transition-colors"
                        >
                          <option value="">Year</option>
                          {Array.from({ length: new Date().getFullYear() - 1990 + 1 }, (_, i) => new Date().getFullYear() - i).map((y) => (
                            <option key={y} value={y.toString()}>{y}</option>
                          ))}
                        </select>

                        {/* Start Month */}
                        <select
                          value={formStartMonth}
                          onChange={(e) => setFormStartMonth(e.target.value)}
                          className="select-compact px-2.5 py-2 text-sm rounded-lg bg-zinc-800 border border-white/10 text-white focus:outline-none focus:border-white/30 transition-colors"
                        >
                          <option value="">Month</option>
                          {monthsList.map((m) => (
                            <option key={m} value={m}>{m.slice(0, 3)}</option>
                          ))}
                        </select>

                        {/* Start Day */}
                        <select
                          value={formStartDay}
                          onChange={(e) => setFormStartDay(e.target.value)}
                          className="select-compact px-2.5 py-2 text-sm rounded-lg bg-zinc-800 border border-white/10 text-white focus:outline-none focus:border-white/30 transition-colors"
                        >
                          <option value="">Day</option>
                          {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
                            <option key={d} value={d.toString()}>{d}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* End Date */}
                    <div>
                      <span className="block text-xs text-gray-400 mb-1.5 font-medium">End Date</span>
                      {!formIsPresent ? (
                        <div className="grid grid-cols-3 gap-2">
                          {/* End Year */}
                          <select
                            required={!formIsPresent}
                            value={formEndYear}
                            onChange={(e) => setFormEndYear(e.target.value)}
                            className="select-compact px-2.5 py-2 text-sm rounded-lg bg-zinc-800 border border-white/10 text-white focus:outline-none focus:border-white/30 transition-colors"
                          >
                            <option value="">Year</option>
                            {Array.from({ length: new Date().getFullYear() - 1990 + 1 }, (_, i) => new Date().getFullYear() - i).map((y) => (
                              <option key={y} value={y.toString()}>{y}</option>
                            ))}
                          </select>

                          {/* End Month */}
                          <select
                            value={formEndMonth}
                            onChange={(e) => setFormEndMonth(e.target.value)}
                            className="select-compact px-2.5 py-2 text-sm rounded-lg bg-zinc-800 border border-white/10 text-white focus:outline-none focus:border-white/30 transition-colors"
                          >
                            <option value="">Month</option>
                            {monthsList.map((m) => (
                              <option key={m} value={m}>{m.slice(0, 3)}</option>
                            ))}
                          </select>

                          {/* End Day */}
                          <select
                            value={formEndDay}
                            onChange={(e) => setFormEndDay(e.target.value)}
                            className="select-compact px-2.5 py-2 text-sm rounded-lg bg-zinc-800 border border-white/10 text-white focus:outline-none focus:border-white/30 transition-colors"
                          >
                            <option value="">Day</option>
                            {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
                              <option key={d} value={d.toString()}>{d}</option>
                            ))}
                          </select>
                        </div>
                      ) : (
                        <div className="h-[38px] flex items-center justify-center px-4 rounded-lg bg-blue-500/20 text-blue-400 font-semibold border border-blue-500/30 text-sm">
                          Present (Ongoing)
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Present Display Order Selector */}
                  {formIsPresent && (
                    <div className="pt-3 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <span className="text-xs font-semibold text-amber-300 flex items-center gap-1.5">
                          <Pin className="w-3.5 h-3.5" />
                          Present Display Order (Public Timeline)
                        </span>
                        <p className="text-[11px] text-gray-400 mt-0.5">
                          Choose which Present event shows first when you have multiple ongoing roles.
                        </p>
                      </div>
                      <select
                        value={formPresentPosition}
                        onChange={(e) => setFormPresentPosition(Number(e.target.value))}
                        className="px-3.5 py-2 text-sm rounded-lg bg-zinc-800 border border-amber-500/35 text-white focus:outline-none focus:border-amber-400 transition-colors sm:w-48"
                      >
                        {Array.from(
                          {
                            length: Math.max(
                              1,
                              presentEvents.filter((ev) => ev.id !== editingEventId).length + 1
                            ),
                          },
                          (_, idx) => idx + 1
                        ).map((pos) => (
                          <option key={pos} value={pos}>
                            {pos === 1 ? "#1 — Show First" : `#${pos} — Position ${pos}`}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-2">Event Title</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Junior Flutter Developer"
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white placeholder-gray-500 focus:outline-none focus:border-white/30 transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-2">Subtitle / Org Name (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. Beup Tech Agency"
                    value={formSubtitle}
                    onChange={(e) => setFormSubtitle(e.target.value)}
                    className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white placeholder-gray-500 focus:outline-none focus:border-white/30 transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-2">Description</label>
                  <textarea
                    required
                    rows={3}
                    placeholder="Describe your role, responsibilities, or what you learned..."
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white placeholder-gray-500 focus:outline-none focus:border-white/30 transition-colors resize-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-2">Technologies Used (e.g. Flutter, Dart, Firebase)</label>
                  <input
                    type="text"
                    placeholder="e.g. Flutter, Dart, Firebase, REST APIs"
                    value={formTech}
                    onChange={(e) => setFormTech(e.target.value)}
                    className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white placeholder-gray-500 focus:outline-none focus:border-white/30 transition-colors"
                  />
                </div>

                {/* Footer Buttons */}
                <div className="flex gap-3 pt-4 border-t border-white/10 shrink-0">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="flex-1 px-4 py-3 bg-white/5 hover:bg-white/10 text-white border border-white/10 rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 px-4 py-3 bg-white text-black hover:bg-gray-200 rounded-lg font-semibold transition-colors flex items-center justify-center gap-2"
                  >
                    <Check className="w-5 h-5" />
                    Save Event
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
