// Who can move a booking themselves, and the wording clients see. No server
// imports, so the manage page can share it. The full story is in lib/reschedule.

import { hoursUntilAppointment } from '@/lib/booking-time'

export const RESCHEDULE_NOTICE_HOURS = 24
export const CLIENT_RESCHEDULE_LIMIT = 1

// Client-facing wording of the rule below. Keep the two in step.
export function reschedulePolicyText() {
  return `You can reschedule your booking once, up to ${RESCHEDULE_NOTICE_HOURS} hours before your appointment. For any further changes, please contact us on WhatsApp.`
}

interface ReschedulableBooking {
  status:            string
  booking_date:      string
  time_slot:         string
  is_emergency?:     boolean | null
  reschedule_count?: number | null
}

/** Why the client can't move this booking themselves, or null when they can */
export function clientRescheduleBlock(b: ReschedulableBooking, now = Date.now()): string | null {
  if (b.status === 'cancelled') return 'This booking has been cancelled.'
  if (b.status === 'completed') return 'This appointment has already passed.'
  if (b.status !== 'confirmed') return 'Your booking hasn\'t been confirmed yet, so you can\'t reschedule it.'
  if (b.is_emergency) return 'This booking can\'t be rescheduled online. Please contact us on WhatsApp for help.'
  if ((b.reschedule_count ?? 0) >= CLIENT_RESCHEDULE_LIMIT) {
    return 'You\'ve already rescheduled this booking once. Need to make another change? Contact us on WhatsApp.'
  }
  if (hoursUntilAppointment(b.booking_date, b.time_slot, now) < RESCHEDULE_NOTICE_HOURS) {
    return `Your appointment is less than ${RESCHEDULE_NOTICE_HOURS} hours away, so you can no longer reschedule it online. Please contact us on WhatsApp for help.`
  }
  return null
}
