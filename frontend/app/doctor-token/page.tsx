"use client";

import { useEffect } from "react";
import { toast } from "sonner";
import { PublicAdCarousel } from "@/components/display/PublicAdCarousel";
import { TvOfflineState } from "@/components/display/TvOfflineState";
import { useTokenCallNotification } from "@/components/display/useTokenCallNotification";
import { useAppDispatch, useAppSelector } from "@/lib/store/hooks";
import { fetchPublicDoctorTvDisplay } from "@/lib/store/slices/tvDisplaySlice";
import { createClinicWsClient } from "@/lib/wsClient";

export default function DoctorTokenPage() {
  const dispatch = useAppDispatch();
  const { doctor, loadingDoctor } = useAppSelector((state) => state.tvDisplay);
  const rows = doctor?.rows ?? [];
  const { highlightedTokenIds, triggerTokenCall } = useTokenCallNotification({
    rows,
    hasLoaded: Boolean(doctor),
  });

  useEffect(() => {
    void dispatch(fetchPublicDoctorTvDisplay())
      .unwrap()
      .catch((message: string) => {
        toast.error(message);
      });

    const wsClient = createClinicWsClient({
      onMessage: (message) => {
        if (
          (message.event === "token:called" ||
            message.event === "token:recalled") &&
          (message.payload.stage === "Vital Signs" ||
            message.payload.stage === "Consultation")
        ) {
          const assignedLocation = message.payload.assignedTo.trim();
          const location =
            message.payload.stage === "Vital Signs"
              ? assignedLocation
                ? `${assignedLocation}, Vital Counter`
                : "Vital Counter"
              : assignedLocation;
          triggerTokenCall(message.payload.id, {
            tokenNumber: message.payload.tokenNumber,
            location,
          });
        }
        if (
          message.event === "tv:config_updated" ||
          message.event === "ads:updated" ||
          message.event.startsWith("token:")
        ) {
          void dispatch(fetchPublicDoctorTvDisplay());
        }
      },
    });
    wsClient.connect();
    return () => {
      wsClient.disconnect();
    };
  }, [dispatch, triggerTokenCall]);

  useEffect(() => {
    const timer = setInterval(() => {
      void dispatch(fetchPublicDoctorTvDisplay());
    }, 5000);
    return () => clearInterval(timer);
  }, [dispatch]);

  if (doctor && !doctor.displayEnabled) {
    return <TvOfflineState offlineMessage={doctor.offlineMessage} />;
  }

  const ads = doctor?.ads ?? [];
  const bottomTexts = doctor?.bottomTexts ?? [];
  const hasAds = ads.length > 0 || bottomTexts.length > 0;

  return (
    <div className="min-h-screen w-full flex flex-col bg-white">
      <div
        className={`flex-1 grid grid-cols-1 ${hasAds ? "lg:grid-cols-2" : ""}`}
      >
        {/* Left Side: Doctor Token & Room Table */}
        <section
          className={`bg-white flex flex-col ${
            hasAds ? "border-b-2 lg:border-b-0 lg:border-r-2 border-black" : ""
          }`}
        >
          {/* Table Header */}
          <div className="grid grid-cols-2 bg-[#DB2C66] text-white border-b-2 border-black">
            <div className="py-4 px-4 text-center border-r-2 border-black">
              <div className="text-[20px] sm:text-[24px] font-semibold leading-tight">
                الرمز
              </div>
              <div className="text-[20px] sm:text-[24px] font-semibold leading-tight mt-0.5">
                Token
              </div>
            </div>
            <div className="py-4 px-4 text-center">
              <div className="text-[20px] sm:text-[24px] font-semibold leading-tight">
                الغرفة
              </div>
              <div className="text-[20px] sm:text-[24px] font-semibold leading-tight mt-0.5">
                Room
              </div>
            </div>
          </div>

          {/* Table Rows */}
          <div className="flex-1 divide-y-2 divide-black/15">
            {loadingDoctor && !doctor ? null : rows.length === 0 ? null : (
              rows.map((row) => {
                const isCalling = row.status === "In Progress";
                const isHighlighted = highlightedTokenIds.has(row.id);
                return (
                  <div
                    key={row.id}
                    className={`grid grid-cols-2 items-center transition-colors duration-300 ${
                      isHighlighted
                        ? "animate-pulse bg-[#CCFBF1] ring-2 ring-inset ring-[#0F5E59]"
                        : isCalling
                          ? "bg-[#F0FDFA]"
                          : "bg-white"
                    }`}
                  >
                    <div className="py-7 px-4 text-center border-r-2 border-black">
                      <span className="text-[30px] sm:text-[38px] font-bold tracking-wide text-[#0F5E59] tabular-nums">
                        {row.tokenNumber}
                      </span>
                    </div>
                    <div className="py-6 px-4 text-center">
                      <div className="text-[26px] sm:text-[34px] font-bold tracking-wide text-[#0F5E59] uppercase leading-tight">
                        {row.room}
                      </div>
                      {row.doctor && (
                        <div className="text-[16px] sm:text-[20px] font-bold tracking-wide text-[#0F5E59] uppercase mt-1">
                          {row.doctor}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Right Side: Ads Running Full-Screen on Black Background */}
        {hasAds && (
          <aside
            aria-label="Clinic Promotions"
            className="bg-black h-[360px] lg:h-screen lg:sticky lg:top-0 overflow-hidden"
          >
            <PublicAdCarousel ads={ads} bottomTexts={bottomTexts} />
          </aside>
        )}
      </div>
    </div>
  );
}
