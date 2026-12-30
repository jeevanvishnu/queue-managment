"use client";

import { useEffect } from "react";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { PublicAdCarousel } from "@/components/display/PublicAdCarousel";
import { TvOfflineState } from "@/components/display/TvOfflineState";
import { useAppDispatch, useAppSelector } from "@/lib/store/hooks";
import { fetchPublicFloorDisplay } from "@/lib/store/slices/tvDisplaySlice";
import { createClinicWsClient } from "@/lib/wsClient";

export function FloorDisplayClient() {
  const params = useParams<{ floor: string }>();
  const floorSlug = params?.floor ?? "";
  const dispatch = useAppDispatch();
  const { floorDisplay, loadingFloorDisplay } = useAppSelector(
    (state) => state.tvDisplay,
  );

  useEffect(() => {
    if (!floorSlug) return;

    void dispatch(fetchPublicFloorDisplay(floorSlug))
      .unwrap()
      .catch((message: string) => {
        toast.error(message);
      });

    const wsClient = createClinicWsClient({
      onMessage: (message) => {
        if (
          message.event === "floors:updated" ||
          message.event === "tv:config_updated" ||
          message.event === "ads:updated"
        ) {
          void dispatch(fetchPublicFloorDisplay(floorSlug));
        }
      },
    });
    wsClient.connect();
    return () => {
      wsClient.disconnect();
    };
  }, [dispatch, floorSlug]);

  useEffect(() => {
    if (!floorSlug) return;
    const timer = setInterval(() => {
      void dispatch(fetchPublicFloorDisplay(floorSlug));
    }, 10000);
    return () => clearInterval(timer);
  }, [dispatch, floorSlug]);

  if (floorDisplay && !floorDisplay.displayEnabled) {
    return <TvOfflineState offlineMessage={floorDisplay.offlineMessage} />;
  }

  const floorTitle =
    floorDisplay?.floor ||
    decodeURIComponent(floorSlug)
      .replace(/[-_]+/g, " ")
      .replace(/\b\w/g, (char) => char.toUpperCase());
  const rows = floorDisplay?.rows ?? [];
  const ads = floorDisplay?.ads ?? [];
  const bottomTexts = floorDisplay?.bottomTexts ?? [];
  const hasAds = ads.length > 0 || bottomTexts.length > 0;

  return (
    <div className="min-h-screen w-full flex flex-col bg-white">
      <div
        className={`flex-1 grid grid-cols-1 ${hasAds ? "lg:grid-cols-2" : ""}`}
      >
        {/* Left Side: Doctor & Room Table */}
        <section
          className={`bg-white flex flex-col ${
            hasAds ? "border-b-2 lg:border-b-0 lg:border-r-2 border-black" : ""
          }`}
        >
          {/* Floor Title */}
          <div className="py-3 px-4 bg-black border-b-2 border-black text-center">
            <h1 className="text-[22px] sm:text-[26px] font-bold tracking-wide text-white uppercase">
              {floorTitle}
            </h1>
          </div>

          {/* Table Header */}
          <div className="grid grid-cols-2 bg-[#DB2C66] text-white border-b-2 border-black">
            <div className="py-4 px-4 text-center border-r-2 border-black">
              <div className="text-[20px] sm:text-[24px] font-semibold leading-tight">
                الطبيب
              </div>
              <div className="text-[20px] sm:text-[24px] font-semibold leading-tight mt-0.5">
                Doctor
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
            {loadingFloorDisplay && !floorDisplay ? null : rows.length === 0 ? (
              <div className="py-16 px-6 text-center text-[18px] text-[#71717A]">
                No active doctors assigned to {floorTitle}.
              </div>
            ) : (
              rows.map((row) => (
                <div
                  key={row.id}
                  className="grid grid-cols-2 items-center bg-white"
                >
                  <div className="py-6 px-4 text-center border-r-2 border-black">
                    <div className="text-[26px] sm:text-[32px] font-bold tracking-wide text-[#0F5E59] uppercase leading-tight">
                      {row.doctorName}
                    </div>
                    <div className="text-[16px] sm:text-[18px] font-bold tracking-wide text-[#0F5E59] uppercase mt-1">
                      {row.specialist}
                    </div>
                  </div>
                  <div className="py-7 px-4 text-center">
                    <span className="text-[26px] sm:text-[34px] font-bold tracking-wide text-[#0F5E59] tabular-nums uppercase">
                      {row.roomNo || "—"}
                    </span>
                  </div>
                </div>
              ))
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
