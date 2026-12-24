"use client";

interface TvOfflineStateProps {
  offlineMessage: string;
}

export function TvOfflineState({ offlineMessage }: TvOfflineStateProps) {
  return (
    <div className="min-h-screen w-full bg-[#F7F7F8] text-[#141418] flex items-center justify-center p-6 sm:p-8">
      <div className="max-w-[540px] w-full rounded-2xl bg-white border border-[#141418]/[0.06] p-8 sm:p-10 text-center">
        <h1 className="text-[24px] sm:text-[26px] font-semibold tracking-[-0.02em] text-[#141418]">
          Metro Starcare
        </h1>
        <p className="mt-3 text-[15px] text-[#52525B] leading-relaxed">
          {offlineMessage}
        </p>
      </div>
    </div>
  );
}
