export function downloadTicketCalendar(options: {
  reference: string;
  routeName: string;
  departureAt: string;
  seatsList: string;
  ticketQrLines: string;
}) {
  const start = new Date(options.departureAt)
    .toISOString()
    .replace(/[-:]|\.\d{3}/g, "");
  const description = [
    `Booking ${options.reference}`,
    `Seats: ${options.seatsList}`,
    options.ticketQrLines,
  ].join(" | ");
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "BEGIN:VEVENT",
    `SUMMARY:Goyanki Bus: ${options.routeName}`,
    `DTSTART:${start}`,
    `DESCRIPTION:${description.replace(/\n/g, "\\n")}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `goyangi-${options.reference}.ics`;
  link.click();
  URL.revokeObjectURL(url);
}
