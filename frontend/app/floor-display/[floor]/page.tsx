import { Suspense } from "react";
import { FloorDisplayClient } from "@/components/display/FloorDisplayClient";

export default function FloorDisplayPage() {
  return (
    <Suspense fallback={<div className="min-h-screen w-full bg-white" />}>
      <FloorDisplayClient />
    </Suspense>
  );
}
