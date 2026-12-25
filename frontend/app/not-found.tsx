import Link from "next/link";

/**
 * Custom 404 page rendered for unmatched routes.
 */
export default function NotFound() {
  return (
    <main className="min-h-screen bg-[#F7F7F8] flex items-center justify-center p-4 sm:p-6">
      <section className="w-full max-w-md bg-white rounded-2xl p-6 sm:p-8 text-center">
        <h1 className="text-[36px] font-medium leading-[1.1] tracking-[-0.03em] text-[#141418] tabular-nums">
          404
        </h1>

        <h2 className="text-[18px] font-medium leading-[1.3] tracking-[-0.015em] text-[#141418] mt-3">
          Page not found
        </h2>

        <p className="text-[13px] leading-[1.5] text-[#52525B] mt-2">
          The page you are looking for does not exist or may have been moved.
        </p>

        <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-2.5">
          <Link
            href="/"
            className="w-full sm:w-auto px-4 py-2.5 rounded-lg bg-[#DB2C66] hover:bg-[#BE1F54] text-white text-[13px] font-medium tactile-press"
          >
            Go to Kiosk
          </Link>
          <Link
            href="/login"
            className="w-full sm:w-auto px-4 py-2.5 rounded-lg bg-[#F1F1F4] hover:bg-[#E4E4E7] text-[#141418] text-[13px] font-medium tactile-press"
          >
            Staff Sign In
          </Link>
        </div>
      </section>
    </main>
  );
}
