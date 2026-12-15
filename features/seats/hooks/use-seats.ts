"use client";

import { useEffect, useRef, useState } from "react";
import {
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { CORE_URL } from "@/lib/client-api";
import { getTripSeats, isSeatBlocked } from "../api/seats.service";
import type {
  LiveSeatMap,
  SeatLiveEvent,
  SeatLiveEventEnvelope,
  SeatLiveEventType,
} from "../types";

export const SEAT_KEYS = {
  map: (tripId: string) => ["seats", "map", tripId] as const,
};

export function prefetchTripSeatMap(queryClient: QueryClient, tripId: string) {
  if (!tripId) return;
  return queryClient.prefetchQuery({
    queryKey: SEAT_KEYS.map(tripId),
    queryFn: () => getTripSeats(tripId),
    staleTime: 15_000,
  });
}

type LiveSocket = {
  on: (event: string, cb: (...args: unknown[]) => void) => void;
  emit: (event: string, payload?: unknown) => void;
  disconnect: () => void;
};

export function useTripSeatMap(tripId: string | null, enabled = true) {
  return useQuery({
    queryKey: SEAT_KEYS.map(tripId ?? ""),
    queryFn: () => getTripSeats(tripId!),
    enabled: enabled && Boolean(tripId),
    staleTime: 15_000,
    refetchInterval: 45_000,
  });
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((s): s is string => typeof s === "string" && s.trim().length > 0)
    .map((s) => s.trim().toUpperCase());
}

/** Normalize core `/live` envelopes into a flat seat patch. */
export function normalizeSeatLiveEvent(
  raw: SeatLiveEventEnvelope | SeatLiveEvent | null | undefined
): SeatLiveEvent | null {
  if (!raw || typeof raw !== "object") return null;

  const envelope = raw as SeatLiveEventEnvelope;
  const payload = envelope.payload ?? undefined;
  const eventType = (envelope.eventType ?? "seat.updated") as SeatLiveEventType;

  const fromLease = asStringArray(payload?.lease?.seatNumbers);
  const seatNumbers =
    asStringArray(envelope.seatNumbers).length > 0
      ? asStringArray(envelope.seatNumbers)
      : asStringArray(payload?.seatNumbers).length > 0
        ? asStringArray(payload?.seatNumbers)
        : asStringArray(payload?.seats).length > 0
          ? asStringArray(payload?.seats)
          : fromLease;

  const tripId =
    envelope.tripId ??
    payload?.tripId ??
    payload?.lease?.tripId ??
    undefined;

  const status =
    (typeof envelope.status === "string" ? envelope.status : undefined) ??
    (typeof payload?.status === "string" ? payload.status : undefined);

  let reason =
    (typeof envelope.reason === "string" ? envelope.reason : undefined) ??
    (typeof payload?.reason === "string" ? payload.reason : undefined);

  if (!reason) {
    if (eventType === "seat.released" || eventType === "lease.released") {
      reason = "release";
    } else if (eventType === "lease.granted") {
      reason = "lease";
    } else if (status === "pending") {
      reason = "hold";
    } else if (status === "confirmed") {
      reason = "book";
    }
  }

  return {
    eventType,
    tripId: tripId ?? undefined,
    seatNumbers,
    reason,
    status,
    bookingId: payload?.bookingId ?? null,
    reference: payload?.reference ?? null,
  };
}

/**
 * Polls the seat map and patches instantly from Socket.IO `/live`
 * (`seat.booked` with reason=hold for pending reserves, `seat.released`, leases).
 */
export function useTripSeatsLive(tripId: string | null, enabled = true) {
  const query = useTripSeatMap(tripId, enabled);
  const queryClient = useQueryClient();
  const [liveConnected, setLiveConnected] = useState(false);
  const socketRef = useRef<LiveSocket | null>(null);

  useEffect(() => {
    if (!enabled || !tripId) return;

    let cancelled = false;

    async function connect() {
      try {
        const mod = (await Function(
          'return import("socket.io-client")'
        )()) as { io?: (url: string, opts?: object) => LiveSocket };
        if (cancelled || typeof mod.io !== "function") return;

        const base = CORE_URL.replace(/\/+$/, "");
        const socket = mod.io(`${base}/live`, {
          transports: ["websocket"],
          autoConnect: true,
          reconnection: true,
        });

        socketRef.current = socket;

        socket.on("connect", () => {
          setLiveConnected(true);
          socket.emit("live:join_trip", { tripId });
        });

        socket.on("disconnect", () => setLiveConnected(false));

        const onSeatEvent = (...args: unknown[]) => {
          const event = normalizeSeatLiveEvent(
            args[0] as SeatLiveEventEnvelope | undefined
          );
          if (!event) return;
          if (event.tripId && event.tripId !== tripId) return;

          queryClient.setQueryData<LiveSeatMap>(
            SEAT_KEYS.map(tripId!),
            (current) =>
              current ? mergeSeatMapPatch(current, event) : current
          );

          // Reconcile with REST shortly after — WS patch is optimistic.
          void queryClient.invalidateQueries({
            queryKey: SEAT_KEYS.map(tripId!),
          });
        };

        socket.on("seat.booked", onSeatEvent);
        socket.on("seat.released", onSeatEvent);
        socket.on("seat.updated", onSeatEvent);
        socket.on("lease.granted", onSeatEvent);
        socket.on("lease.released", onSeatEvent);
      } catch {
        setLiveConnected(false);
      }
    }

    void connect();

    return () => {
      cancelled = true;
      socketRef.current?.disconnect();
      socketRef.current = null;
      setLiveConnected(false);
    };
  }, [enabled, tripId, queryClient]);

  return {
    ...query,
    liveConnected,
    isSeatBlocked: (seatNumber: string) =>
      query.data ? isSeatBlocked(query.data, seatNumber) : true,
  };
}

export function mergeSeatMapPatch(
  current: LiveSeatMap,
  event: SeatLiveEvent
): LiveSeatMap {
  const seats = (event.seatNumbers ?? []).map((s) => s.trim().toUpperCase());
  if (seats.length === 0) return current;

  const occupied = new Set(
    current.occupiedSeats.map((s) => s.trim().toUpperCase())
  );
  const reserved = new Set(
    current.reservedSeats.map((s) => s.trim().toUpperCase())
  );
  const leased = new Set(
    current.leasedSeats.map((s) => s.trim().toUpperCase())
  );

  const reason = (event.reason ?? "").toLowerCase();
  const status = (event.status ?? "").toLowerCase();
  const isRelease =
    event.eventType === "seat.released" ||
    event.eventType === "lease.released" ||
    reason === "release" ||
    reason === "cancelled" ||
    reason === "hold_expired" ||
    reason === "lease_released";
  const isLease =
    event.eventType === "lease.granted" ||
    reason === "lease" ||
    reason === "lease_granted";
  const isHold =
    reason === "hold" ||
    status === "pending" ||
    (event.eventType === "seat.updated" && reason.includes("hold"));

  if (isRelease) {
    for (const s of seats) {
      occupied.delete(s);
      reserved.delete(s);
      leased.delete(s);
    }
  } else if (isLease) {
    for (const s of seats) {
      leased.add(s);
      reserved.delete(s);
    }
  } else if (isHold) {
    for (const s of seats) {
      reserved.add(s);
      occupied.delete(s);
      leased.delete(s);
    }
  } else {
    // Confirmed sale / generic seat.booked
    for (const s of seats) {
      occupied.add(s);
      reserved.delete(s);
      leased.delete(s);
    }
  }

  const blocked = new Set([...occupied, ...reserved, ...leased]);
  return {
    ...current,
    occupiedSeats: Array.from(occupied),
    reservedSeats: Array.from(reserved),
    leasedSeats: Array.from(leased),
    seatsBooked: occupied.size,
    seatsAvailable: Math.max(0, current.seatsTotal - blocked.size),
  };
}
