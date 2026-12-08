"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

// Finds a booking from its reference and phone number, then opens its manage
// page (/manage/<token>), where the client moves or cancels it.

const SALON_WHATSAPP = "https://wa.me/233557205803";

const fieldLabel = "block font-sans text-[11px] tracking-widest2 uppercase text-ink/75 mb-2";
const input =
  "w-full bg-transparent border border-ink/20 focus:border-ink outline-none px-4 py-3.5 font-sans text-[15px] text-ink placeholder:text-ink/35 transition-colors";

export default function FindBooking({ initialRef = "" }: { initialRef?: string }) {
  const router = useRouter();
  const [ref, setRef] = useState(initialRef);
  const phoneInput = useRef<HTMLInputElement>(null);

  // Opened from the SMS link with the reference filled in: go straight to phone.
  useEffect(() => {
    if (initialRef) phoneInput.current?.focus();
  }, [initialRef]);
  const [phone, setPhone] = useState("");
  const [refError, setRefError] = useState("");
  const [phoneError, setPhoneError] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const r = ref.trim();
    const p = phone.trim();
    setRefError(r ? "" : "Please enter your booking reference.");
    setPhoneError(p ? "" : "Please enter the phone number you used to make the booking.");
    if (!r || !p) return;

    setSubmitting(true);
    try {
      const res = await fetch("/api/booking-lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ref: r, phone: p }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.token) {
        setError(data.error ?? "Something went wrong. Please try again, or contact us on WhatsApp.");
        setSubmitting(false);
        return;
      }
      router.push(`/manage/${data.token}`);
    } catch {
      setError("Something went wrong. Please try again, or contact us on WhatsApp.");
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-paper pt-[72px]">
      <div className="max-w-[640px] mx-auto px-6 py-16 md:py-24">
        <p className="font-sans text-[11px] tracking-widest2 uppercase text-ink/75 mb-4">
          Manage your booking
        </p>
        <h1 className="font-serif text-[clamp(2rem,5vw,3.5rem)] font-light text-ink leading-none mb-4">
          Need to change your <span>appointment?</span>
        </h1>
        <p className="font-sans text-[15px] text-ink/75 leading-relaxed mb-10 max-w-md">
          Enter your booking reference and the phone number you used when making the booking.
        </p>

        <form onSubmit={submit} noValidate>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-6">
            <div>
              <label htmlFor="ref" className={fieldLabel}>Booking Reference</label>
              <input
                id="ref"
                value={ref}
                onChange={(e) => { setRef(e.target.value.toUpperCase()); setRefError(""); setError(""); }}
                placeholder="A1B2C3D4"
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                maxLength={12}
                aria-invalid={!!refError}
                className={`${input} tracking-wider`}
              />
              {refError && <p className="font-sans text-[13px] text-red-400 mt-2" role="alert">{refError}</p>}
            </div>
            <div>
              <label htmlFor="phone" className={fieldLabel}>Phone Number</label>
              <input
                id="phone"
                ref={phoneInput}
                type="tel"
                inputMode="tel"
                value={phone}
                onChange={(e) => { setPhone(e.target.value); setPhoneError(""); setError(""); }}
                placeholder="024 123 4567"
                autoComplete="tel"
                aria-invalid={!!phoneError}
                className={input}
              />
              {phoneError && <p className="font-sans text-[13px] text-red-400 mt-2" role="alert">{phoneError}</p>}
            </div>
          </div>

          {error && (
            <p className="font-sans text-[14px] text-red-400 leading-relaxed mb-6" role="alert">{error}</p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-ink text-paper font-sans text-[11px] font-medium tracking-widest uppercase py-4 hover:bg-ink/85 transition-colors disabled:opacity-60"
          >
            {submitting ? "Finding your booking…" : "Find My Booking"}
          </button>
        </form>

        <p className="font-sans text-[13px] text-ink/70 leading-relaxed mt-6">
          You can reschedule your booking once, up to 24 hours before your appointment. Need help?{" "}
          <a
            href={SALON_WHATSAPP}
            target="_blank"
            rel="noopener noreferrer"
            className="text-ink border-b border-ink/40 hover:border-ink transition-colors"
          >
            Contact us on WhatsApp.
          </a>
        </p>
      </div>
    </main>
  );
}
