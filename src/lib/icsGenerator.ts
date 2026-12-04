export interface MeetingIcsInput {
  uid: string
  title: string
  date: string // YYYY-MM-DD
  time: string // e.g. "09:30 AM"
  durationMinutes?: number
  format: "virtual" | "phone" | "in_person"
  location?: string
  meetingLink?: string
  description?: string
  organizerName?: string
  organizerEmail?: string
  attendeeName?: string
  attendeeEmail?: string
}

/**
 * Parses "YYYY-MM-DD" and "hh:mm AM/PM" into a local Date instance.
 */
export function parseMeetingDateTime(dateStr: string, timeStr: string): Date {
  const [year, month, day] = (dateStr || "").split("-").map(Number)
  const match = (timeStr || "").trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i)

  let hours = 9
  let minutes = 0
  if (match) {
    hours = Number(match[1])
    minutes = Number(match[2])
    const meridiem = match[3].toUpperCase()
    if (meridiem === "PM" && hours < 12) hours += 12
    if (meridiem === "AM" && hours === 12) hours = 0
  }

  if (!year || !month || !day) {
    const fallback = new Date()
    fallback.setHours(hours, minutes, 0, 0)
    return fallback
  }

  return new Date(year, month - 1, day, hours, minutes, 0, 0)
}

function formatIcsLocalDateTime(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`
}

function formatIcsUtcStamp(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
}

/**
 * Generates an RFC 5545 compliant .ics calendar invitation payload.
 */
export function generateMeetingIcsContent(input: MeetingIcsInput): string {
  const start = parseMeetingDateTime(input.date, input.time)
  const duration = input.durationMinutes ?? 30
  const end = new Date(start.getTime() + duration * 60_000)

  const organizerName = input.organizerName || "John Grace (Reliable Risk Management)"
  const organizerEmail = input.organizerEmail || "service@reliableriskmgmt.com"

  const resolvedLocation =
    input.format === "virtual"
      ? input.meetingLink || "Video Consultation (Link inside description)"
      : input.format === "phone"
        ? "Direct Phone Consultation"
        : input.location || "Jobsite / Agency Office"

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//SiteFirstCheck//Broker Consultation Scheduler//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:REQUEST",
    "BEGIN:VEVENT",
    `UID:${input.uid}@sitefirstcheck.app`,
    `DTSTAMP:${formatIcsUtcStamp(new Date())}`,
    `DTSTART:${formatIcsLocalDateTime(start)}`,
    `DTEND:${formatIcsLocalDateTime(end)}`,
    `SUMMARY:${escapeIcsText(input.title)}`,
    `LOCATION:${escapeIcsText(resolvedLocation)}`,
    `DESCRIPTION:${escapeIcsText(input.description || input.title)}`,
    `ORGANIZER;CN="${escapeIcsText(organizerName)}":mailto:${organizerEmail}`,
    ...(input.attendeeEmail
      ? [
          `ATTENDEE;CN="${escapeIcsText(input.attendeeName || input.attendeeEmail)}";RSVP=TRUE:mailto:${input.attendeeEmail}`,
        ]
      : []),
    ...(input.meetingLink ? [`URL:${input.meetingLink}`] : []),
    "STATUS:CONFIRMED",
    "SEQUENCE:0",
    "END:VEVENT",
    "END:VCALENDAR",
  ]

  return `${lines.join("\r\n")}\r\n`
}

/**
 * Encodes an ICS calendar invite as UTF-8 Base64 for SMTP attachment dispatch.
 */
export function createMeetingIcsBase64(input: MeetingIcsInput): string {
  const icsText = generateMeetingIcsContent(input)
  const bytes = new TextEncoder().encode(icsText)
  let binary = ""
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i])
  }
  return btoa(binary)
}

/**
 * Triggers a browser download for a .ics calendar invite file.
 */
export function downloadMeetingIcs(input: MeetingIcsInput, filename?: string): void {
  const icsText = generateMeetingIcsContent(input)
  const blob = new Blob([icsText], { type: "text/calendar;charset=utf-8" })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement("a")
  anchor.href = url
  anchor.download = filename || `SiteFirstCheck_Meeting_${input.date}.ics`
  document.body.appendChild(anchor)
  anchor.click()
  document.body.removeChild(anchor)
  URL.revokeObjectURL(url)
}
