import type { Metadata } from "next";
import Nav from "@/components/layout/Nav";
import FindBooking from "./FindBooking";

export const metadata: Metadata = {
  title: "Manage Your Booking | Essakobea",
  description: "Find your Essakobea booking to change the date or time.",
};

export default function ReschedulePage() {
  return (
    <div className="theme-gray">
      <Nav />
      <FindBooking />
    </div>
  );
}
