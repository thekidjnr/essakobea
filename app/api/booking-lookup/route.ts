import { NextResponse } from 'next/server'
import { adminDb } from '@/lib/supabase/admin'
import { allowRequest, clientIp } from '@/lib/rate-limit'

// The /reschedule page: a client gives their booking reference (the first 8
// characters of the booking id, as shown in the confirmation SMS and email)
// and the phone number they booked with. On a match we hand back the booking's
// private manage token, and the page sends them to /manage/<token>. Both must
// match, so a reference alone (screenshots get shared) can't open a booking.

const NO_MATCH = "We couldn't find your booking. Please check your booking reference and phone number, then try again."

// Last 9 digits, so "024 123 4567", "+233 24 123 4567" and "233241234567" all match
const phoneTail = (phone: string) => phone.replace(/\D/g, '').slice(-9)

export async function POST(req: Request) {
  if (!allowRequest(`booking-lookup:${clientIp(req)}`, 10, 15 * 60_000)) {
    return NextResponse.json(
      { error: "You've tried too many times. Please wait a few minutes and try again, or contact us on WhatsApp." },
      { status: 429 },
    )
  }

  const body = await req.json().catch(() => ({}))
  const ref = String(body.ref ?? '').replace(/[\s#-]/g, '').toLowerCase()
  const phone = phoneTail(String(body.phone ?? ''))

  if (ref.length !== 8) {
    return NextResponse.json(
      { error: 'Your booking reference should be 8 letters and numbers, as shown in your confirmation message. Example: A1B2C3D4.' },
      { status: 400 },
    )
  }
  if (phone.length < 7) {
    return NextResponse.json({ error: 'Please enter the phone number you used to make the booking.' }, { status: 400 })
  }
  // Booking ids are UUIDs, so a real reference is hex only
  if (!/^[0-9a-f]{8}$/.test(ref)) return NextResponse.json({ error: NO_MATCH }, { status: 404 })

  const { data, error } = await adminDb
    .from('bookings')
    .select('client_phone, cancel_token')
    .gte('id', `${ref}-0000-0000-0000-000000000000`)
    .lte('id', `${ref}-ffff-ffff-ffff-ffffffffffff`)
    .limit(20)

  if (error) {
    console.error(error)
    return NextResponse.json({ error: 'Something went wrong. Please try again, or contact us on WhatsApp.' }, { status: 500 })
  }

  const match = (data ?? []).find((b) => b.client_phone && b.cancel_token && phoneTail(b.client_phone) === phone)
  if (!match) return NextResponse.json({ error: NO_MATCH }, { status: 404 })

  return NextResponse.json({ token: match.cancel_token })
}
