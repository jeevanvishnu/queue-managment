"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { HeartbeatLoader } from "@/components/ui/HeartbeatLoader";
import { StatusPill } from "@/components/ui/StatusPill";
import { useAppDispatch, useAppSelector } from "@/lib/store/hooks";
import { fetchDoctors } from "@/lib/store/slices/doctorsSlice";
import {
  createAdminFloor,
  deleteAdminFloor,
  fetchAdminFloors,
  toggleAdminFloorStatus,
  updateAdminFloor,
} from "@/lib/store/slices/kioskAdminSlice";
import { formatDoctorName, type FloorAssignmentItem } from "@/lib/types";

const DEFAULT_FLOOR_OPTIONS = [
  "Ground Floor",
  "1st Floor",
  "2nd Floor",
  "3rd Floor",
  "4th Floor",
  "5th Floor",
] as const;

const CUSTOM_FLOOR_OPTION = "__custom__";
const FLOOR_TV_VIRTUAL_WIDTH = 1280;
const FLOOR_TV_VIRTUAL_HEIGHT = 720;

function toFloorSlug(floor: string): string {
  return floor
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function FloorToggleButton({
  checked,
  onToggle,
  ariaLabel,
  disabled,
}: {
  checked: boolean;
  onToggle: () => void;
  ariaLabel: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onToggle}
      aria-label={ariaLabel}
      aria-pressed={checked}
      className={`w-10 h-6 rounded-full p-0.5 transition-colors inline-flex items-center disabled:opacity-50 ${
        checked ? "bg-[#0D9488]" : "bg-[#E4E4E7]"
      }`}
    >
      <span
        className={`w-5 h-5 rounded-full bg-white transition-transform ${
          checked ? "translate-x-4" : "translate-x-0"
        }`}
      />
    </button>
  );
}

export function FloorManagementSection() {
  const dispatch = useAppDispatch();
  const { floors, loadingFloors, savingFloor, mutatingFloorIds } =
    useAppSelector((state) => state.kioskAdmin);
  const doctors = useAppSelector((state) => state.doctors.items);
  const { floorsVersion, doctorVersion } = useAppSelector(
    (state) => state.realtime,
  );

  const [editingId, setEditingId] = useState<string | null>(null);
  const [floorSelection, setFloorSelection] = useState<string>("Ground Floor");
  const [customFloorInput, setCustomFloorInput] = useState("");
  const [roomNoInput, setRoomNoInput] = useState("");
  const [selectedDoctorId, setSelectedDoctorId] = useState<string>("");
  const [specialistInput, setSpecialistInput] = useState("");
  const [doctorInput, setDoctorInput] = useState("");
  const [activeInput, setActiveInput] = useState(true);

  const [filterFloor, setFilterFloor] = useState<string>("all");
  const [previewFloor, setPreviewFloor] = useState<string>("");
  const [reloadKey, setReloadKey] = useState(0);
  const [previewScale, setPreviewScale] = useState(0.36);
  const viewportRef = useRef<HTMLDivElement>(null);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    void dispatch(fetchAdminFloors())
      .unwrap()
      .catch((message: string) => {
        toast.error(message);
      });
    void dispatch(fetchDoctors())
      .unwrap()
      .catch(() => {
        // Doctors list is optional here if user lacks perm-5; manual entry remains available
      });
  }, [dispatch]);

  useEffect(() => {
    if (floorsVersion === 0) return;
    void dispatch(fetchAdminFloors())
      .unwrap()
      .catch((message: string) => {
        toast.error(message);
      });
  }, [dispatch, floorsVersion]);

  useEffect(() => {
    if (doctorVersion === 0) return;
    void dispatch(fetchDoctors())
      .unwrap()
      .catch(() => undefined);
  }, [dispatch, doctorVersion]);

  const floorOptions = useMemo(() => {
    const merged = new Set<string>(DEFAULT_FLOOR_OPTIONS);
    for (const entry of floors) {
      if (entry.floor.trim()) {
        merged.add(entry.floor.trim());
      }
    }
    return Array.from(merged);
  }, [floors]);

  const availableFloorFilters = useMemo(() => {
    const unique = new Set<string>();
    for (const entry of floors) {
      if (entry.floor.trim()) {
        unique.add(entry.floor.trim());
      }
    }
    return Array.from(unique);
  }, [floors]);

  const filteredEntries = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return floors.filter((entry) => {
      const matchesFloor =
        filterFloor === "all" || entry.floor === filterFloor;
      const matchesSearch =
        !query ||
        entry.specialist.toLowerCase().includes(query) ||
        entry.doctorName.toLowerCase().includes(query) ||
        entry.floor.toLowerCase().includes(query) ||
        entry.roomNo.toLowerCase().includes(query);
      return matchesFloor && matchesSearch;
    });
  }, [floors, filterFloor, searchQuery]);

  const selectedPreviewFloor = useMemo(() => {
    if (previewFloor && availableFloorFilters.includes(previewFloor)) {
      return previewFloor;
    }
    return availableFloorFilters[0] ?? "";
  }, [previewFloor, availableFloorFilters]);

  const selectedPreviewSlug = selectedPreviewFloor
    ? toFloorSlug(selectedPreviewFloor)
    : "";
  const selectedPreviewPath = selectedPreviewSlug
    ? `/floor-display/${selectedPreviewSlug}`
    : "";

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    const updateScale = () => {
      const width = el.clientWidth;
      if (width > 0) {
        setPreviewScale(width / FLOOR_TV_VIRTUAL_WIDTH);
      }
    };

    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(el);
    return () => observer.disconnect();
  }, [selectedPreviewPath]);

  async function handleCopyFloorLink(floorPath: string) {
    if (!floorPath) return;
    const fullUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}${floorPath}`
        : floorPath;
    try {
      await navigator.clipboard.writeText(fullUrl);
      toast.success("Floor display link copied");
    } catch {
      toast.error("Could not copy link. Please copy it manually.");
    }
  }

  const summaryStats = useMemo(() => {
    const activeEntries = floors.filter((entry) => entry.active);
    const activeFloorCount = new Set(
      activeEntries.map((entry) => entry.floor),
    ).size;
    return {
      totalEntries: floors.length,
      activeEntries: activeEntries.length,
      activeFloorCount,
    };
  }, [floors]);

  function resetFloorForm() {
    setEditingId(null);
    setFloorSelection("Ground Floor");
    setCustomFloorInput("");
    setRoomNoInput("");
    setSelectedDoctorId("");
    setSpecialistInput("");
    setDoctorInput("");
    setActiveInput(true);
  }

  function populateFloorForEdit(entry: FloorAssignmentItem) {
    setEditingId(entry.id);
    if (floorOptions.includes(entry.floor)) {
      setFloorSelection(entry.floor);
      setCustomFloorInput("");
    } else {
      setFloorSelection(CUSTOM_FLOOR_OPTION);
      setCustomFloorInput(entry.floor);
    }
    setRoomNoInput(entry.roomNo ?? "");
    setSelectedDoctorId(entry.doctorId ?? "");
    setSpecialistInput(entry.specialist);
    setDoctorInput(entry.doctorName);
    setActiveInput(entry.active);
  }

  function handleSelectDoctorFromList(doctorId: string) {
    setSelectedDoctorId(doctorId);
    if (!doctorId) return;
    const matched = doctors.find((doc) => doc.id === doctorId);
    if (matched) {
      setDoctorInput(formatDoctorName(matched));
      setSpecialistInput(matched.specialty);
      if (matched.room) {
        setRoomNoInput(matched.room);
      }
    }
  }

  async function handleSubmitFloorEntry(e: FormEvent) {
    e.preventDefault();
    const trimmedFloor =
      floorSelection === CUSTOM_FLOOR_OPTION
        ? customFloorInput.trim()
        : floorSelection.trim();
    const trimmedRoomNo = roomNoInput.trim();
    const trimmedSpecialist = specialistInput.trim();
    const trimmedDoctor = doctorInput.trim();

    if (!trimmedFloor) {
      toast.error("Please enter a floor name or number.");
      return;
    }
    if (!trimmedSpecialist) {
      toast.error("Please enter a specialist or department.");
      return;
    }
    if (!trimmedDoctor) {
      toast.error("Please enter a doctor name.");
      return;
    }

    if (editingId) {
      const promise = dispatch(
        updateAdminFloor({
          id: editingId,
          payload: {
            floor: trimmedFloor,
            roomNo: trimmedRoomNo,
            specialist: trimmedSpecialist,
            doctorId: selectedDoctorId || null,
            doctorName: trimmedDoctor,
            active: activeInput,
          },
        }),
      ).unwrap();

      toast.promise(promise, {
        loading: "Updating floor assignment...",
        success: "Floor assignment updated",
        error: (err: string) => err,
      });

      try {
        await promise;
        resetFloorForm();
      } catch {
        // Error toast handled by toast.promise
      }
      return;
    }

    const promise = dispatch(
      createAdminFloor({
        floor: trimmedFloor,
        roomNo: trimmedRoomNo,
        specialist: trimmedSpecialist,
        doctorId: selectedDoctorId || null,
        doctorName: trimmedDoctor,
        active: activeInput,
      }),
    ).unwrap();

    toast.promise(promise, {
      loading: "Adding floor assignment...",
      success: "Floor assignment added",
      error: (err: string) => err,
    });

    try {
      await promise;
      resetFloorForm();
    } catch {
      // Error toast handled by toast.promise
    }
  }

  async function handleToggleFloorEntry(entry: FloorAssignmentItem) {
    const promise = dispatch(
      toggleAdminFloorStatus({ id: entry.id, active: !entry.active }),
    ).unwrap();
    toast.promise(promise, {
      loading: "Updating floor status...",
      success: entry.active
        ? "Floor assignment paused"
        : "Floor assignment activated",
      error: (err: string) => err,
    });
    await promise.catch(() => undefined);
  }

  async function handleDeleteFloorEntry(entry: FloorAssignmentItem) {
    const promise = dispatch(deleteAdminFloor(entry.id)).unwrap();
    toast.promise(promise, {
      loading: "Deleting floor assignment...",
      success: "Floor assignment deleted",
      error: (err: string) => err,
    });

    try {
      await promise;
      if (editingId === entry.id) {
        resetFloorForm();
      }
    } catch {
      // Error toast handled by toast.promise
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
      {/* Left Column: Add/Edit Floor Assignment & Directory */}
      <div className="lg:col-span-7 flex flex-col gap-4">
        <section className="bg-white rounded-2xl p-6">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-[18px] font-medium text-[#141418]">
                {editingId ? "Update Floor Assignment" : "Add Floor Assignment"}
              </h2>
              <p className="text-[12px] text-[#71717A]">
                Enter the floor and select or enter the specialist and doctor for display boards
              </p>
            </div>
            {editingId && (
              <button
                type="button"
                onClick={resetFloorForm}
                className="px-3 py-1.5 rounded-lg bg-[#F7F7F8] hover:bg-[#E4E4E7] text-[12px] font-medium text-[#52525B] tactile-press"
              >
                Cancel Edit
              </button>
            )}
          </div>

          <form onSubmit={handleSubmitFloorEntry} className="flex flex-col gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[12px] font-medium text-[#52525B] mb-1.5">
                  Floor
                </label>
                <select
                  value={floorSelection}
                  onChange={(e) => setFloorSelection(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-[14px] text-[#141418] bg-white focus:outline-none focus:border-[#DB2C66]"
                >
                  {floorOptions.map((floor) => (
                    <option key={floor} value={floor}>
                      {floor}
                    </option>
                  ))}
                  <option value={CUSTOM_FLOOR_OPTION}>Other</option>
                </select>
                {floorSelection === CUSTOM_FLOOR_OPTION && (
                  <input
                    type="text"
                    required
                    placeholder="Enter floor name or number"
                    value={customFloorInput}
                    onChange={(e) => setCustomFloorInput(e.target.value)}
                    className="mt-2 w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-[14px] text-[#141418] focus:outline-none focus:border-[#DB2C66]"
                  />
                )}
              </div>

              <div>
                <label className="block text-[12px] font-medium text-[#52525B] mb-1.5">
                  Select Doctor from List
                </label>
                <select
                  value={selectedDoctorId}
                  onChange={(e) => handleSelectDoctorFromList(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-[14px] text-[#141418] bg-white focus:outline-none focus:border-[#DB2C66]"
                >
                  <option value="">Choose a doctor to auto-fill</option>
                  {doctors.map((doc) => (
                    <option key={doc.id} value={doc.id}>
                      {formatDoctorName(doc)} — {doc.specialty}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[12px] font-medium text-[#52525B] mb-1.5">
                  Room No
                </label>
                <input
                  type="text"
                  placeholder="Enter room number"
                  value={roomNoInput}
                  onChange={(e) => setRoomNoInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-[14px] text-[#141418] focus:outline-none focus:border-[#DB2C66]"
                />
              </div>

              <div>
                <label className="block text-[12px] font-medium text-[#52525B] mb-1.5">
                  Specialist
                </label>
                <input
                  type="text"
                  required
                  placeholder="Enter specialist or department"
                  value={specialistInput}
                  onChange={(e) => setSpecialistInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-[14px] text-[#141418] focus:outline-none focus:border-[#DB2C66]"
                />
              </div>

              <div>
                <label className="block text-[12px] font-medium text-[#52525B] mb-1.5">
                  Doctor Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="Enter doctor name"
                  value={doctorInput}
                  onChange={(e) => {
                    setDoctorInput(e.target.value);
                    if (selectedDoctorId) {
                      setSelectedDoctorId("");
                    }
                  }}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-[14px] text-[#141418] focus:outline-none focus:border-[#DB2C66]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <label className="inline-flex items-center gap-2 text-[13px] text-[#52525B] cursor-pointer">
                <input
                  type="checkbox"
                  checked={activeInput}
                  onChange={(e) => setActiveInput(e.target.checked)}
                  className="rounded border-[#E4E4E7] accent-[#0D9488]"
                />
                Show on floor display immediately
              </label>

              <button
                type="submit"
                disabled={savingFloor}
                className="px-4 py-2 rounded-lg bg-[#DB2C66] hover:bg-[#BE1F54] disabled:opacity-50 text-white text-[13px] font-medium tactile-press"
              >
                {savingFloor
                  ? editingId
                    ? "Updating..."
                    : "Adding..."
                  : editingId
                    ? "Update Floor"
                    : "Add to Floor"}
              </button>
            </div>
          </form>
        </section>

        {/* Floor Directory List */}
        <section className="bg-white rounded-2xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2.5">
              <h2 className="text-[18px] font-medium text-[#141418]">
                Floor Directory
              </h2>
              <span className="px-2 py-0.5 rounded-md bg-[#F1F1F4] text-[12px] font-medium text-[#52525B] tabular-nums">
                {filteredEntries.length}
              </span>
            </div>

            <input
              type="text"
              placeholder="Search specialist or doctor"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full sm:w-56 px-3 py-1.5 rounded-lg border border-[#E4E4E7] text-[13px] text-[#141418] focus:outline-none focus:border-[#DB2C66]"
            />
          </div>

          {/* Floor Filter Pills */}
          <div className="flex flex-wrap gap-1.5 mb-4">
            <button
              type="button"
              onClick={() => setFilterFloor("all")}
              className={`px-3 py-1.5 rounded-lg text-[12px] font-medium tactile-press ${
                filterFloor === "all"
                  ? "bg-[#141418] text-white"
                  : "bg-[#F7F7F8] text-[#52525B] hover:text-[#141418]"
              }`}
            >
              All Floors
            </button>
            {availableFloorFilters.map((floor) => (
              <button
                key={floor}
                type="button"
                onClick={() => setFilterFloor(floor)}
                className={`px-3 py-1.5 rounded-lg text-[12px] font-medium tactile-press ${
                  filterFloor === floor
                    ? "bg-[#141418] text-white"
                    : "bg-[#F7F7F8] text-[#52525B] hover:text-[#141418]"
                }`}
              >
                {floor}
              </button>
            ))}
          </div>

          {loadingFloors && floors.length === 0 ? (
            <div className="p-6 rounded-xl bg-[#F7F7F8] flex justify-center">
              <HeartbeatLoader color="#ec4899" />
            </div>
          ) : filteredEntries.length === 0 ? (
            <div className="p-6 rounded-xl bg-[#F7F7F8] text-center text-[13px] text-[#71717A]">
              No floor assignments added yet.
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {filteredEntries.map((entry) => {
                const isMutating = mutatingFloorIds.includes(entry.id);
                return (
                  <div
                    key={entry.id}
                    className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 p-3.5 rounded-xl bg-[#F7F7F8]"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="px-2.5 py-2 rounded-lg bg-[#FDF2F6] text-[#BE1F54] text-[12px] font-medium shrink-0 tabular-nums">
                        {entry.floor}
                      </div>
                      <div className="min-w-0">
                        <div className="text-[14px] font-medium text-[#141418] truncate">
                          {entry.specialist}
                          {entry.roomNo ? (
                            <span className="ml-2 text-[12px] font-normal text-[#71717A] tabular-nums">
                              · {entry.roomNo}
                            </span>
                          ) : null}
                        </div>
                        <div className="text-[12px] text-[#52525B] truncate">
                          {entry.doctorName}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0 ml-auto">
                      <StatusPill
                        label={entry.active ? "Active" : "Paused"}
                        tone={entry.active ? "positive" : "neutral"}
                      />
                      <FloorToggleButton
                        checked={entry.active}
                        disabled={isMutating}
                        ariaLabel={`Toggle ${entry.specialist} on ${entry.floor}`}
                        onToggle={() => handleToggleFloorEntry(entry)}
                      />
                      <button
                        type="button"
                        disabled={isMutating}
                        onClick={() => populateFloorForEdit(entry)}
                        className="px-2.5 py-1.5 rounded-lg bg-white border border-[#E4E4E7] hover:border-[#141418] disabled:opacity-50 text-[12px] font-medium text-[#141418] tactile-press"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={isMutating}
                        onClick={() => handleDeleteFloorEntry(entry)}
                        className="px-2.5 py-1.5 rounded-lg bg-white border border-[#E4E4E7] hover:border-[#DC2626] disabled:opacity-50 text-[12px] font-medium text-[#DC2626] tactile-press"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Right Column: Live Floor Display Preview */}
      <div className="lg:col-span-5 flex flex-col gap-4">
        <div className="bg-white rounded-2xl p-6 flex flex-col gap-4">
          {/* Header */}
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-[15px] font-medium text-[#141418]">
                  Floor Display Preview
                </h3>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#ECFDF5] text-[#059669] text-[11px] font-medium">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] animate-pulse" />
                  Live 16:9
                </span>
              </div>
              <p className="text-[12px] text-[#71717A] mt-0.5">
                {selectedPreviewPath ? (
                  <span className="font-mono text-[#52525B]">
                    {selectedPreviewPath}
                  </span>
                ) : (
                  "Add a floor to generate its live display link"
                )}
              </p>
            </div>

            {selectedPreviewPath && (
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => handleCopyFloorLink(selectedPreviewPath)}
                  className="px-2.5 py-1 rounded-md bg-[#F4F4F5] hover:bg-[#E4E4E7] text-[#3F3F46] text-[12px] font-medium transition-colors"
                  title="Copy floor display link"
                >
                  Copy
                </button>
                <button
                  type="button"
                  onClick={() => setReloadKey((k) => k + 1)}
                  className="px-2.5 py-1 rounded-md bg-[#F4F4F5] hover:bg-[#E4E4E7] text-[#3F3F46] text-[12px] font-medium transition-colors"
                  title="Reload live floor display"
                >
                  Reload
                </button>
                <a
                  href={selectedPreviewPath}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1 rounded-md bg-[#DB2C66] hover:bg-[#BE1F54] text-white text-[12px] font-medium transition-colors"
                  title="Open live floor display in new tab"
                >
                  Open ↗
                </a>
              </div>
            )}
          </div>

          {/* Summary Strip */}
          <div className="grid grid-cols-3 gap-2">
            <div className="p-3 rounded-xl bg-[#F7F7F8]">
              <div className="text-[11px] font-medium text-[#71717A]">
                Active Floors
              </div>
              <div className="text-[20px] font-medium text-[#141418] tabular-nums mt-0.5">
                {summaryStats.activeFloorCount}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[#F7F7F8]">
              <div className="text-[11px] font-medium text-[#71717A]">
                Active Specialists
              </div>
              <div className="text-[20px] font-medium text-[#0F766E] tabular-nums mt-0.5">
                {summaryStats.activeEntries}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[#F7F7F8]">
              <div className="text-[11px] font-medium text-[#71717A]">
                Total Entries
              </div>
              <div className="text-[20px] font-medium text-[#141418] tabular-nums mt-0.5">
                {summaryStats.totalEntries}
              </div>
            </div>
          </div>

          {availableFloorFilters.length === 0 ? (
            <div className="rounded-2xl bg-[#F7F7F8] p-8 text-center text-[13px] text-[#71717A]">
              Add a floor assignment to preview its live display screen
            </div>
          ) : (
            <>
              {/* Floor Selector */}
              <div className="flex flex-wrap gap-1.5 p-1 bg-[#F4F4F5] rounded-xl">
                {availableFloorFilters.map((floor) => (
                  <button
                    key={floor}
                    type="button"
                    onClick={() => setPreviewFloor(floor)}
                    className={`px-3 py-1.5 rounded-lg text-[12px] font-medium transition-all ${
                      selectedPreviewFloor === floor
                        ? "bg-[#141418] text-white shadow-sm"
                        : "text-[#52525B] hover:text-[#141418]"
                    }`}
                  >
                    {floor}
                  </button>
                ))}
              </div>

              {/* Widescreen TV Hardware Frame */}
              <div className="flex flex-col items-center">
                <div className="w-full rounded-[22px] bg-[#18181B] p-3 shadow-[0_20px_45px_-15px_rgba(20,20,24,0.4)] border border-[#27272A]">
                  {/* Top Bezel Sensor Bar */}
                  <div className="flex items-center justify-center gap-2 pb-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#3F3F46]" />
                    <span className="w-2.5 h-2.5 rounded-full bg-[#27272A] ring-1 ring-[#3F3F46] flex items-center justify-center">
                      <span className="w-1 h-1 rounded-full bg-[#52525B]" />
                    </span>
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-[#10B981]"
                      title="Floor Display Online"
                    />
                  </div>

                  {/* Scaled 16:9 Live Floor TV Viewport */}
                  <div
                    ref={viewportRef}
                    className="w-full aspect-video rounded-[12px] overflow-hidden bg-white border border-[#27272A] relative"
                  >
                    <div
                      className="origin-top-left"
                      style={{
                        width: FLOOR_TV_VIRTUAL_WIDTH,
                        height: FLOOR_TV_VIRTUAL_HEIGHT,
                        transform: `scale(${previewScale})`,
                      }}
                    >
                      <iframe
                        key={`${selectedPreviewPath}-${floorsVersion}-${reloadKey}`}
                        src={selectedPreviewPath}
                        title={`Live ${selectedPreviewFloor} Display Screen`}
                        scrolling="no"
                        className="w-[1280px] h-[720px] border-0 bg-white overflow-hidden"
                      />
                    </div>
                  </div>

                  {/* Bottom Bezel Bar */}
                  <div className="flex items-center justify-center gap-2 pt-2">
                    <span className="w-12 h-1 rounded-full bg-[#3F3F46]" />
                  </div>
                </div>

                {/* TV Stand Neck & Base */}
                <div className="w-24 h-4 bg-gradient-to-b from-[#27272A] to-[#18181B] border-x border-[#3F3F46]" />
                <div className="w-44 h-2.5 rounded-full bg-[#18181B] shadow-md" />
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
