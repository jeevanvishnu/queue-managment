"use client";

interface DoctorTokenRow {
  token: string;
  room: string;
  doctor: string;
}

const DOCTOR_TOKENS: DoctorTokenRow[] = [
  { token: "RA-test", room: "ROOM 2", doctor: "DR. RANJANI" },
  { token: "RA-114", room: "ROOM 12", doctor: "DR. AYESHA" },
  { token: "RA-115", room: "ROOM 5", doctor: "DR. TARIQ" },
];

// Replace with your ad image path(s) in /public when ready
const MOCK_AD_IMAGE = "/logo.webp";

export default function DoctorTokenPage() {
  return (
    <div className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-2 bg-white">
      {/* Left Side: Doctor Token & Room Table */}
      <section className="bg-white border-b-2 lg:border-b-0 lg:border-r-2 border-black flex flex-col">
        {/* Table Header */}
        <div className="grid grid-cols-2 bg-[#0077C8] text-white border-b-2 border-black">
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
          {DOCTOR_TOKENS.map((row) => (
            <div key={row.token} className="grid grid-cols-2 items-center">
              <div className="py-7 px-4 text-center border-r-2 border-black">
                <span className="text-[30px] sm:text-[38px] font-bold tracking-wide text-[#0F5E59] tabular-nums">
                  {row.token}
                </span>
              </div>
              <div className="py-6 px-4 text-center">
                <div className="text-[26px] sm:text-[34px] font-bold tracking-wide text-[#0F5E59] uppercase leading-tight">
                  {row.room}
                </div>
                <div className="text-[16px] sm:text-[20px] font-bold tracking-wide text-[#0F5E59] uppercase mt-1">
                  {row.doctor}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Right Side: Ads Running on Black Background */}
      <aside className="bg-black min-h-[360px] lg:min-h-screen flex items-center justify-center p-6">
        <div className="w-full max-w-[640px] bg-white rounded-xl overflow-hidden shadow-2xl flex flex-col items-center justify-center p-8 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={MOCK_AD_IMAGE}
            alt="Clinic Advertisement"
            className="w-full max-h-[420px] object-contain"
          />
          <p className="mt-4 text-[13px] font-medium text-[#52525B] tracking-wide uppercase">
            Clinic Promotion &amp; Health Awareness Display
          </p>
        </div>
      </aside>
    </div>
  );
}
