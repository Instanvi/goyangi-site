"use client";

import { useEffect, useRef, useState } from "react";
import {
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { CORE_URL } from "@/lib/client-api";
import { getTripSeats, isSeatBlocked } from "../api/seats.service";
import type { LiveSeatMap, SeatLiveEvent } from "../types";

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

/**
 * Polls the seat map and optionally patches from Socket.IO `/live`
 * when `socket.io-client` is installed and the core namespace is up.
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
        // Dynamic require so the app builds before socket.io-client is installed.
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
          const event = args[0] as SeatLiveEvent | undefined;
          if (event?.tripId && event.tripId !== tripId) return;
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
  const seats = event.seatNumbers ?? [];
  if (seats.length === 0) return current;

  const occupied = new Set(current.occupiedSeats);
  const reserved = new Set(current.reservedSeats);
  const leased = new Set(current.leasedSeats);

  if (event.eventType === "seat.released" || event.reason === "release") {
    for (const s of seats) {
      occupied.delete(s);
      reserved.delete(s);
      leased.delete(s);
    }
  } else if (event.eventType === "lease.granted" || event.reason === "lease") {
    for (const s of seats) leased.add(s);
  } else {
    for (const s of seats) {
      occupied.add(s);
      reserved.delete(s);
      leased.delete(s);
    }
  }

  const blocked = occupied.size + reserved.size + leased.size;
  return {
    ...current,
    occupiedSeats: Array.from(occupied),
    reservedSeats: Array.from(reserved),
    leasedSeats: Array.from(leased),
    seatsBooked: occupied.size,
    seatsAvailable: Math.max(0, current.seatsTotal - blocked),
  };
}
