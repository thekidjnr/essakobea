// ─────────────────────────────────────────────────────────────────────────────
// SMS via GateKeeperPro. Like sendSafely for email: a failed text is logged
// and never undoes or fails the booking action that triggered it.
// ─────────────────────────────────────────────────────────────────────────────

import { toInternationalDigits } from '@/lib/phone'

const SEND_SMS_URL = 'https://api.gatekeeperpro.live/api/send_sms'
const SENDER_ID = 'Essakobea'

// The business owner's phone for booking alerts. Defaults to the public salon number.
export const ADMIN_NOTIFY_PHONE = process.env.ADMIN_PHONE ?? '+233557205803'

// One non-GSM character (₵, curly quotes, en dashes) makes the whole message
// Unicode, which cuts each credit from 160 characters to 70. Service names
// come from the database, so swap the usual suspects for plain equivalents.
function toGsmFriendly(text: string): string {
  return text
    .replace(/₵/g, 'GHS ')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, '-')
    .replace(/[·•]/g, '-')
    .replace(/…/g, '...')
    .replace(/ /g, ' ')
}

export async function sendSmsSafely(label: string, phone: string | null | undefined, message: string) {
  const apiKey = process.env.GATEKEEPER_API_KEY
  if (!apiKey) {
    console.error(`Skipped ${label}: GATEKEEPER_API_KEY is not set`)
    return
  }
  const phoneNumber = phone ? toInternationalDigits(phone) : ''
  if (phoneNumber.length < 9) {
    console.error(`Skipped ${label}: unusable phone number`, phone)
    return
  }

  try {
    const res = await fetch(SEND_SMS_URL, {
      method: 'POST',
      headers: { 'X-API-Key': apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ phoneNumber, message: toGsmFriendly(message), senderID: SENDER_ID }),
      signal: AbortSignal.timeout(10_000),
    })
    // The docs show a `success` flag, but real responses omit it, so trust the status code.
    if (!res.ok) console.error(`Failed to send ${label}`, res.status, await res.text().catch(() => ''))
  } catch (err) {
    console.error(`Failed to send ${label}`, err)
  }
}

// First name only keeps texts short and personal.
export function firstName(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] ?? ''
}

// "2026-10-02" -> "Fri 2 Oct"
export function shortBookingDate(bookingDate: string): string {
  return new Date(`${bookingDate}T00:00:00Z`).toLocaleDateString('en-GB', {
    weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC',
  }).replace(',', '')
}

type SmsBooking = {
  client_name: string
  client_phone: string
  service_name: string
  booking_date: string
  time_slot: string
}

function when(b: SmsBooking): string {
  return `${shortBookingDate(b.booking_date)} at ${b.time_slot}`
}

// Kept to one SMS credit (160 GSM characters). The reference and link let the
// client find the booking at /reschedule/<ref>, which fills in the ref. Full details are in the email.
const SMS_LIMIT = 160

export function bookingRef(bookingId: string): string {
  return bookingId.slice(0, 8).toUpperCase()
}

export function bookingConfirmedSms(b: SmsBooking & { id: string }): string {
  const head = `Hi ${firstName(b.client_name)}, your Essakobea booking is confirmed for ${when(b)}.\nRef: ${bookingRef(b.id)}\n`
  const full = `${head}Need to change your booking? Visit essakobea.com/reschedule/${bookingRef(b.id)}`
  if (toGsmFriendly(full).length <= SMS_LIMIT) return full
  // A long name: use the shorter link line
  return `${head}Change it at essakobea.com/reschedule/${bookingRef(b.id)}`
}

export function bookingAdminSms(b: SmsBooking & { amount?: number | null; stylist_name?: string | null }): string {
  const paid = Math.round((b.amount ?? 0) / 100)
  const stylist = b.stylist_name ?? 'any available stylist'
  return `New booking: ${b.client_name} (${b.client_phone}), ${b.service_name} with ${stylist}, ${when(b)}. Paid GHS ${paid.toLocaleString()}.`
}

export function bookingCancelledSms(b: SmsBooking, paid: boolean, refundShare: number): string {
  const refund = !paid
    ? ''
    : refundShare >= 1 ? ' You will get a full refund.'
    : refundShare > 0 ? ' You will get a 50% refund.'
    : ' This cancellation is not eligible for a refund.'
  return `Hi ${firstName(b.client_name)}, your Essakobea appointment for ${b.service_name} on ${when(b)} has been cancelled.${refund}`
}

export function clientCancelledAdminSms(b: SmsBooking, reason: string): string {
  return `Cancelled by client: ${b.client_name} (${b.client_phone}), ${b.service_name}, ${when(b)}.${reason ? ` Reason: ${reason}` : ''}`
}

export function bookingRescheduledSms(b: SmsBooking, by: 'client' | 'salon'): string {
  const lead = by === 'salon' ? 'we have moved your Essakobea appointment' : 'your Essakobea appointment has been moved'
  return `Hi ${firstName(b.client_name)}, ${lead}. ${b.service_name} is now on ${when(b)}.`
}

export function clientRescheduledAdminSms(b: SmsBooking, previous: { booking_date: string; time_slot: string }): string {
  return `Rescheduled by client: ${b.client_name} (${b.client_phone}), ${b.service_name}, moved from ${when(previous as SmsBooking)} to ${when(b)}.`
}

export function clientUpdatedAdminSms(b: SmsBooking, changed: string[]): string {
  return `Booking updated by client: ${b.client_name}, ${b.service_name}, ${when(b)}. Changed: ${changed.join(', ')}.`
}
