import type { OnlineBookingDetail, OnlineTrip } from "@/lib/types";
import { formatDate, formatTime } from "@/lib/utils";

export type TicketRide = {
  originName: string;
  originCity: string;
  destinationName: string;
  destinationCity: string;
  departureAt: string;
};

export type TicketSummary = {
  firstTicket: OnlineBookingDetail["tickets"][number] | undefined;
  seatsList: string;
  ticketQrLines: string;
  customerName: string;
  ride: TicketRide | OnlineTrip | null;
  departureAt: string;
  routeName: string;
  boardName: string | null;
  dropName: string | null;
};

export function buildTicketSummary(
  booking: OnlineBookingDetail,
  selectedTrip: OnlineTrip | null,
  fallbackPassenger: string
): TicketSummary {
  const kept = booking.tickets.filter(
    (ticket) => ticket.status !== "cancelled" && ticket.status !== "refunded"
  );
  const tickets = kept.length ? kept : booking.tickets;
  const firstTicket = tickets[0];
  const seatsList = tickets.map((ticket) => ticket.seatNumber).join(", ");
  const ticketQrLines = tickets
    .map(
      (ticket) =>
        `Seat ${ticket.seatNumber}${
          ticket.passengerName ? ` (${ticket.passengerName})` : ""
        }: ${ticket.qrCode}`
    )
    .join("\n");
  const customerName = booking.customer
    ? `${booking.customer.firstName} ${booking.customer.lastName}`
    : firstTicket?.passengerName ?? fallbackPassenger;

  const chosenTrip =
    selectedTrip && selectedTrip.id === firstTicket?.tripId ? selectedTrip : null;
  const ride =
    firstTicket?.boarding && firstTicket.alighting
      ? {
          originName: firstTicket.boarding.name,
          originCity: firstTicket.boarding.city,
          destinationName: firstTicket.alighting.name,
          destinationCity: firstTicket.alighting.city,
          departureAt: firstTicket.boarding.at ?? firstTicket.departureAt,
        }
      : chosenTrip;

  const departureAt =
    ride?.departureAt ?? firstTicket?.departureAt ?? booking.createdAt;
  const originLabel = ride?.originCity ?? firstTicket?.routeName ?? "";
  const destinationLabel = ride?.destinationCity ?? "";

  return {
    firstTicket,
    seatsList,
    ticketQrLines,
    customerName,
    ride,
    departureAt,
    routeName: destinationLabel
      ? `${originLabel} → ${destinationLabel}`
      : originLabel,
    boardName: ride?.originName ?? firstTicket?.boarding?.name ?? null,
    dropName: ride?.destinationName ?? firstTicket?.alighting?.name ?? null,
  };
}

export function ticketStatusLabel(
  status: string,
  labels: {
    valid: string;
    used: string;
    cancelled: string;
    refunded: string;
  }
): string {
  return (
    {
      valid: labels.valid,
      checked_in: labels.used,
      cancelled: labels.cancelled,
      refunded: labels.refunded,
    }[status] ?? status
  );
}

export function buildWhatsAppTicketText(options: {
  reference: string;
  routeName: string;
  boardName: string | null;
  dropName: string | null;
  departureAt: string;
  seatsList: string;
  ticketQrLines: string;
  locale: string;
}): string {
  return [
    `Goyanki E-Ticket (${options.reference})`,
    `Route: ${options.routeName}`,
    options.boardName ? `Board at: ${options.boardName}` : "",
    options.dropName ? `Drop off at: ${options.dropName}` : "",
    `Departure: ${formatDate(options.departureAt, options.locale)} at ${formatTime(
      options.departureAt,
      options.locale
    )}`,
    `Seats: ${options.seatsList}`,
    "",
    "Ticket QR codes:",
    options.ticketQrLines,
  ]
    .filter(Boolean)
    .join("\n");
}
