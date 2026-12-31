"use client";

import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import { HeartbeatLoader } from "@/components/ui/HeartbeatLoader";
import { StatusPill } from "@/components/ui/StatusPill";
import { useAppDispatch, useAppSelector } from "@/lib/store/hooks";
import {
  cancelAppointment,
  clearDoctorSlots,
  createAppointment,
  fetchAppointments,
  fetchDoctorSlots,
} from "@/lib/store/slices/appointmentSlice";
import { formatDoctorName, type AppointmentStatus, type DoctorProfile } from "@/lib/types";

const UAE_MOBILE_REGEX = /^\+9715\d{8}$/;

interface ReceptionAppointmentsPanelProps {
  doctors: DoctorProfile[];
}

function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function ReceptionAppointmentsPanel({
  doctors,
}: ReceptionAppointmentsPanelProps) {
  const dispatch = useAppDispatch();
  const { items, slots, loading, slotsLoading, submitting, cancellingId } =
    useAppSelector((state) => state.appointments);
  const appointmentsVersion = useAppSelector(
    (state) => state.realtime.appointmentsVersion,
  );

  const appointmentDoctors = doctors.filter((doc) => doc.appointmentEnabled);

  const [selectedDate, setSelectedDate] = useState<string>(getTodayDateString);
  const [selectedDoctorId, setSelectedDoctorId] = useState<string>("");
  const [selectedSlotTime, setSelectedSlotTime] = useState<string>("");
  const [patientName, setPatientName] = useState<string>("");
  const [mobileDigits, setMobileDigits] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<AppointmentStatus | "All">("All");
  const [doctorFilter, setDoctorFilter] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState<string>("");

  useEffect(() => {
    void dispatch(fetchAppointments({ slotDate: selectedDate }))
      .unwrap()
      .catch((message: string) => {
        toast.error(message);
      });
  }, [dispatch, selectedDate, appointmentsVersion]);

  useEffect(() => {
    if (!selectedDoctorId) {
      dispatch(clearDoctorSlots());
      return;
    }
    void dispatch(
      fetchDoctorSlots({ doctorId: selectedDoctorId, slotDate: selectedDate }),
    )
      .unwrap()
      .catch((message: string) => {
        toast.error(message);
      });
  }, [dispatch, selectedDoctorId, selectedDate, appointmentsVersion]);

  async function handleBookAppointment(event: React.FormEvent) {
    event.preventDefault();
    if (!selectedDoctorId) {
      toast.error("Please select a doctor.");
      return;
    }
    if (!selectedSlotTime) {
      toast.error("Please select an available time slot.");
      return;
    }
    if (!patientName.trim()) {
      toast.error("Please enter the patient's full name.");
      return;
    }

    const fullMobile = `+971${mobileDigits.trim()}`;
    if (!UAE_MOBILE_REGEX.test(fullMobile)) {
      toast.error(
        "Please enter a valid 9-digit UAE mobile number starting with 5.",
      );
      return;
    }

    const promise = dispatch(
      createAppointment({
        doctorId: selectedDoctorId,
        patientName: patientName.trim(),
        mobile: fullMobile,
        slotDate: selectedDate,
        slotTime: selectedSlotTime,
      }),
    ).unwrap();

    toast.promise(promise, {
      loading: "Booking appointment...",
      success: (created) =>
        `Appointment booked for ${created.patientName} at ${created.slotTime}`,
      error: (err: string) => err,
    });

    const result = await promise.catch(() => null);
    if (result) {
      setSelectedSlotTime("");
      setPatientName("");
      setMobileDigits("");
      void dispatch(
        fetchDoctorSlots({ doctorId: selectedDoctorId, slotDate: selectedDate }),
      );
    }
  }

  async function handleCancelAppointment(id: string) {
    const promise = dispatch(cancelAppointment(id)).unwrap();
    toast.promise(promise, {
      loading: "Cancelling appointment...",
      success: "Appointment cancelled",
      error: (err: string) => err,
    });
    const cancelled = await promise.catch(() => null);
    if (cancelled && selectedDoctorId) {
      void dispatch(
        fetchDoctorSlots({ doctorId: selectedDoctorId, slotDate: selectedDate }),
      );
    }
  }

  const filteredItems = items.filter((appt) => {
    if (statusFilter !== "All" && appt.status !== statusFilter) {
      return false;
    }
    if (doctorFilter && appt.doctorId !== doctorFilter) {
      return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      const matchesName = appt.patientName.toLowerCase().includes(q);
      const matchesPhone = appt.phone.toLowerCase().includes(q);
      if (!matchesName && !matchesPhone) {
        return false;
      }
    }
    return true;
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* Left: Book Appointment Form */}
      <section className="lg:col-span-5 bg-white rounded-2xl p-6">
        <h2 className="text-[16px] font-medium text-[#141418]">
          Book Appointment
        </h2>
        <p className="text-[12px] text-[#71717A] mt-0.5 mb-4">
          Reserve a doctor slot for a patient (token is generated when they verify at Kiosk)
        </p>

        {appointmentDoctors.length === 0 ? (
          <div className="px-4 py-3 rounded-xl bg-[#FDF2F6] text-[#BE1F54] text-[13px] font-medium">
            No doctors currently have appointments enabled. Enable appointments in Admin → Doctors.
          </div>
        ) : (
          <form onSubmit={handleBookAppointment} className="flex flex-col gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[12px] font-medium text-[#52525B] mb-1.5">
                  Doctor
                </label>
                <select
                  value={selectedDoctorId}
                  onChange={(e) => {
                    setSelectedDoctorId(e.target.value);
                    setSelectedSlotTime("");
                  }}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-[14px] text-[#141418] bg-white focus:outline-none focus:border-[#DB2C66]"
                >
                  <option value="">Select doctor</option>
                  {appointmentDoctors.map((doc) => (
                    <option key={doc.id} value={doc.id}>
                      {formatDoctorName(doc)} ({doc.specialty})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[12px] font-medium text-[#52525B] mb-1.5">
                  Appointment Date
                </label>
                <input
                  type="date"
                  min={getTodayDateString()}
                  value={selectedDate}
                  onChange={(e) => {
                    setSelectedDate(e.target.value);
                    setSelectedSlotTime("");
                  }}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-[14px] text-[#141418] tabular-nums focus:outline-none focus:border-[#DB2C66]"
                />
              </div>
            </div>

            {selectedDoctorId && (
              <div>
                <label className="block text-[12px] font-medium text-[#52525B] mb-1.5">
                  Select Available Time Slot
                </label>
                {slotsLoading ? (
                  <div className="py-4 flex justify-center">
                    <HeartbeatLoader color="#ec4899" />
                  </div>
                ) : slots.length === 0 ? (
                  <div className="text-[13px] text-[#71717A] py-2">
                    No slots configured for this doctor.
                  </div>
                ) : (
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-48 overflow-y-auto pr-1">
                    {slots.map((slot) => {
                      const isSelected = selectedSlotTime === slot.slotTime;
                      const filteredItems = items.filter((appt) => {
                        if (statusFilter !== "All" && appt.status !== statusFilter) {
                          return false;
                        }
                        if (doctorFilter && appt.doctorId !== doctorFilter) {
                          return false;
                        }
                        if (searchQuery.trim()) {
                          const q = searchQuery.trim().toLowerCase();
                          const matchesName = appt.patientName.toLowerCase().includes(q);
                          const matchesPhone = appt.phone.toLowerCase().includes(q);
                          if (!matchesName && !matchesPhone) {
                            return false;
                          }
                        }
                        return true;
                      });

                      return (
                        <button
                          key={slot.slotTime}
                          type="button"
                          disabled={slot.isBooked}
                          onClick={() => setSelectedSlotTime(slot.slotTime)}
                          className={`py-2 px-2 rounded-lg text-[12px] font-medium tabular-nums border transition-colors ${slot.isBooked
                              ? "bg-[#F4F4F5] text-[#A1A1AA] border-[#E4E4E7] cursor-not-allowed line-through"
                              : isSelected
                                ? "bg-[#0D9488] text-white border-[#0D9488]"
                                : "bg-white text-[#141418] border-[#E4E4E7] hover:border-[#0D9488]"
                            }`}
                        >
                          {slot.slotTime}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            <div>
              <label className="block text-[12px] font-medium text-[#52525B] mb-1.5">
                Patient Name
              </label>
              <input
                type="text"
                value={patientName}
                onChange={(e) => setPatientName(e.target.value)}
                placeholder="Enter patient full name"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-[14px] text-[#141418] focus:outline-none focus:border-[#DB2C66]"
              />
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[#52525B] mb-1.5">
                Mobile No
              </label>
              <div className="flex items-center w-full rounded-lg border border-[#E4E4E7] focus-within:border-[#DB2C66] overflow-hidden bg-white">
                <span className="px-3 py-2.5 bg-[#F7F7F8] border-r border-[#E4E4E7] text-[14px] font-medium text-[#52525B] select-none tabular-nums">
                  +971
                </span>
                <input
                  type="tel"
                  inputMode="numeric"
                  value={mobileDigits}
                  onChange={(e) => {
                    const digits = e.target.value
                      .replace(/^\+?971/, "")
                      .replace(/\D/g, "")
                      .slice(0, 9);
                    setMobileDigits(digits);
                  }}
                  placeholder="Enter mobile number"
                  className="w-full px-3.5 py-2.5 text-[14px] text-[#141418] tabular-nums focus:outline-none bg-transparent"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || !selectedDoctorId || !selectedSlotTime}
              className="w-full py-2.5 px-4 rounded-lg bg-[#0D9488] hover:bg-[#0F766E] disabled:opacity-50 text-white text-[14px] font-medium tactile-press"
            >
              {submitting ? "Booking..." : "Book Appointment"}
            </button>
          </form>
        )}
      </section>

      {/* Right: Booked Appointments List */}
      <section className="lg:col-span-7 bg-white rounded-2xl p-6">
        <div className="flex flex-col gap-3 mb-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h2 className="text-[16px] font-medium text-[#141418]">
                Booked Appointments ({filteredItems.length})
              </h2>
              <p className="text-[12px] text-[#71717A] mt-0.5">
                Showing appointments for {selectedDate}
              </p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <select
                value={doctorFilter}
                onChange={(e) => setDoctorFilter(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-[#E4E4E7] text-[12px] text-[#141418] bg-white focus:outline-none focus:border-[#0D9488]"
              >
                <option value="">All Doctors</option>
                {appointmentDoctors.map((doc) => (
                  <option key={doc.id} value={doc.id}>
                    {formatDoctorName(doc)}
                  </option>
                ))}
              </select>
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search patient or mobile..."
                className="px-3 py-1.5 rounded-lg border border-[#E4E4E7] text-[12px] text-[#141418] w-44 focus:outline-none focus:border-[#0D9488]"
              />
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {(["All", "Booked", "Checked-In", "Cancelled"] as const).map(
              (status) => {
                const count =
                  status === "All"
                    ? items.length
                    : items.filter((a) => a.status === status).length;
                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setStatusFilter(status)}
                    className={`px-3 py-1.5 rounded-lg text-[12px] font-medium tactile-press ${statusFilter === status
                        ? "bg-[#141418] text-white"
                        : "bg-[#F1F1F4] text-[#52525B] hover:text-[#141418]"
                      }`}
                  >
                    {status} ({count})
                  </button>
                );
              },
            )}
          </div>
        </div>

        {loading && items.length === 0 ? (
          <div className="py-10 flex justify-center">
            <HeartbeatLoader color="#ec4899" />
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="py-10 text-center text-[13px] text-[#71717A]">
            {items.length === 0
              ? `No appointments booked for ${selectedDate}.`
              : "No appointments match the selected filters."}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[580px]">
              <thead>
                <tr className="text-[12px] font-medium text-[#71717A] border-b border-[#E4E4E7]">
                  <th className="pb-2.5 font-medium">Time</th>
                  <th className="pb-2.5 font-medium">Patient</th>
                  <th className="pb-2.5 font-medium">Doctor</th>
                  <th className="pb-2.5 font-medium">Status</th>
                  <th className="pb-2.5 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredItems.map((appt) => (
                  <tr key={appt.id} className="border-b border-[#F4F4F5]">
                    <td className="py-3 pr-3 text-[13px] font-medium text-[#141418] tabular-nums">
                      {appt.slotTime}
                    </td>
                    <td className="py-3 pr-3">
                      <div className="text-[13px] font-medium text-[#141418]">
                        {appt.patientName}
                      </div>
                      <div className="text-[12px] text-[#71717A] tabular-nums">
                        {appt.phone}
                      </div>
                    </td>
                    <td className="py-3 pr-3">
                      <div className="text-[13px] text-[#141418]">
                        {appt.doctorName}
                      </div>
                      <div className="text-[11px] text-[#71717A]">
                        {appt.doctorSpecialty} • {appt.doctorRoom}
                      </div>
                    </td>
                    <td className="py-3 pr-3">
                      <StatusPill
                        label={appt.status}
                        tone={
                          appt.status === "Checked-In"
                            ? "positive"
                            : appt.status === "Booked"
                              ? "info"
                              : "neutral"
                        }
                      />
                    </td>
                    <td className="py-3 text-right">
                      {appt.status === "Booked" ? (
                        <button
                          type="button"
                          disabled={cancellingId === appt.id}
                          onClick={() => handleCancelAppointment(appt.id)}
                          className="px-3 py-1.5 rounded-lg bg-[#FDF2F6] hover:bg-[#FCE7F3] text-[#BE1F54] text-[12px] font-medium disabled:opacity-50 tactile-press"
                        >
                          {cancellingId === appt.id ? "Cancelling..." : "Cancel"}
                        </button>
                      ) : (
                        <span className="text-[12px] text-[#A1A1AA]">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
