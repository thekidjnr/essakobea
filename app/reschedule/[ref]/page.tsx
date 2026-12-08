import type { Metadata } from "next";
import Nav from "@/components/layout/Nav";
import FindBooking from "../FindBooking";

// The link in the confirmation SMS: /reschedule/A1B2C3D4. Fills in the
// reference; the client still confirms with their phone number.

export const metadata: Metadata = {
  title: "Manage Your Booking | Essakobea",
  description: "Find your Essakobea booking to change the date or time.",
  robots: { index: false },
};

export default async function RescheduleWithRefPage({ params }: { params: Promise<{ ref: string }> }) {
  const { ref } = await params;
  const clean = ref.replace(/[^a-z0-9]/gi, "").slice(0, 12).toUpperCase();
  return (
    <div className="theme-gray">
      <Nav />
      <FindBooking initialRef={clean} />
    </div>
  );
}
