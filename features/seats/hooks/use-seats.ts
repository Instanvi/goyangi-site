"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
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
  connected?: boolean;
  on: (event: string, cb: (...args: unknown[]) => void) => void;
  emit: (event: string, payload?: unknown, ack?: (res: unknown) => void) => void;
  disconnect: () => void;
};

export type SoftHoldResult = {
  ok: boolean;
  code?: string;
  message?: string;
  released?: boolean;
};

/**
 * True when the server said no to a hold. A dropped or slow live connection is not a
 * refusal: the passenger keeps the seat and Core checks it again at booking.
 */
export function isHoldRefused(result: SoftHoldResult): boolean {
  return (
    !result.ok &&
    (result.code === "taken" ||
      result.code === "limit" ||
      result.code === "invalid")
  );
}

export function useTripSeatMap(
  tripId: string | null,
  enabled = true,
  opts?: { refetchInterval?: number | false }
) {
  return useQuery({
    queryKey: SEAT_KEYS.map(tripId ?? ""),
    queryFn: () => getTripSeats(tripId!),
    enabled: enabled && Boolean(tripId),
    staleTime: 15_000,
    refetchInterval: opts?.refetchInterval ?? 45_000,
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

function emitAck(
  socket: LiveSocket,
  event: string,
  payload: unknown,
  timeoutMs = 8000
): Promise<SoftHoldResult> {
  return new Promise((resolve) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      resolve({ ok: false, code: "timeout", message: "Seat hold timed out" });
    }, timeoutMs);

    socket.emit(event, payload, (res: unknown) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (res && typeof res === "object") {
        resolve(res as SoftHoldResult);
        return;
      }
      resolve({ ok: false, code: "error", message: "No response from server" });
    });
  });
}

/**
 * Live seat map + soft-hold over Socket.IO `/live`.
 * Hold/release on seat click; other clients patch via `seat.booked` reason=hold.
 */
export function useTripSeatsLive(
  tripId: string | null,
  enabled = true,
  holderId?: string | null
) {
  const queryClient = useQueryClient();
  const [liveConnected, setLiveConnected] = useState(false);
  const query = useTripSeatMap(tripId, enabled, {
    refetchInterval: liveConnected ? false : 45_000,
  });
  const socketRef = useRef<LiveSocket | null>(null);
  const holderIdRef = useRef(holderId ?? null);
  useLayoutEffect(() => {
    holderIdRef.current = holderId ?? null;
  });

  useEffect(() => {
    if (!enabled || !tripId) return;

    let cancelled = false;

    async function connect() {
      try {
        // Real dynamic import so the bundler includes socket.io-client.
        // (A Function("return import(...)") trampoline often fails in prod.)
        const mod = await import("socket.io-client");
        const io = mod.io;
        if (cancelled || typeof io !== "function") return;

        const base = CORE_URL.replace(/\/+$/, "");
        const socket = io(`${base}/live`, {
          transports: ["websocket", "polling"],
          autoConnect: true,
          reconnection: true,
          reconnectionAttempts: 8,
          path: "/socket.io",
        }) as unknown as LiveSocket;

        if (cancelled) {
          socket.disconnect();
          return;
        }

        socketRef.current = socket;

        socket.on("connect", () => {
          setLiveConnected(true);
          socket.emit("live:join_trip", {
            tripId,
            holderId: holderIdRef.current ?? undefined,
          });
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
        };

        socket.on("seat.booked", onSeatEvent);
        socket.on("seat.released", onSeatEvent);
        socket.on("seat.updated", onSeatEvent);
        socket.on("lease.granted", onSeatEvent);
        socket.on("lease.released", onSeatEvent);
      } catch (err) {
        console.error("[live] failed to connect socket.io", err);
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

  const holdSeat = useCallback(
    async (
      seatNumber: string,
      forTripId: string | null = tripId
    ): Promise<SoftHoldResult> => {
      const socket = socketRef.current;
      const holder = holderIdRef.current;
      if (!forTripId || !holder) {
        return { ok: false, code: "invalid", message: "Missing trip or holder" };
      }
      if (!socket?.connected) {
        return {
          ok: false,
          code: "offline",
          message: "Live connection unavailable",
        };
      }
      return emitAck(socket, "live:seat.hold", {
        tripId: forTripId,
        seatNumber,
        holderId: holder,
      });
    },
    [tripId]
  );

  const releaseSeat = useCallback(
    async (seatNumber: string): Promise<SoftHoldResult> => {
      const socket = socketRef.current;
      const holder = holderIdRef.current;
      if (!tripId || !holder) {
        return { ok: false, code: "invalid", message: "Missing trip or holder" };
      }
      if (!socket?.connected) {
        return { ok: true, released: false };
      }
      return emitAck(socket, "live:seat.release", {
        tripId,
        seatNumber,
        holderId: holder,
      });
    },
    [tripId]
  );

  return {
    ...query,
    liveConnected,
    holdSeat,
    releaseSeat,
    isSeatBlocked: (seatNumber: string) =>
      query.data ? isSeatBlocked(query.data, seatNumber) : true,
  };
}

/**
 * Holding a seat again gives it the full time back. Returns the seats that were
 * lost; with no live connection nothing is lost, core checks again at booking.
 */
export async function renewSeatHolds(
  seats: Array<{ seatNumber: string; tripId: string }>,
  holdSeat: (seatNumber: string, tripId: string) => Promise<SoftHoldResult>
): Promise<string[]> {
  const results = await Promise.all(
    seats.map((seat) => holdSeat(seat.seatNumber, seat.tripId))
  );
  return seats
    .filter((_, index) => isHoldRefused(results[index]))
    .map((seat) => seat.seatNumber);
}

/** Optimistic local patch before soft-hold ack (same merge rules as live events). */
export function applyOptimisticSeatPatch(
  current: LiveSeatMap,
  seatNumber: string,
  action: "hold" | "release"
): LiveSeatMap {
  return mergeSeatMapPatch(current, {
    eventType: action === "hold" ? "seat.updated" : "seat.released",
    tripId: current.tripId,
    seatNumbers: [seatNumber.trim().toUpperCase()],
    reason: action === "hold" ? "hold" : "release",
    status: action === "hold" ? "pending" : undefined,
  });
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
    reason === "rescheduled" ||
    reason === "change_cancelled" ||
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
