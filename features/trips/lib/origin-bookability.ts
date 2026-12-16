import type {
  StationConnectivity,
  StationOperatingStatus,
} from "@/features/trips/types";

export type OriginBookabilityInput = {
  operatingStatus?: StationOperatingStatus | null;
  connectivity?: StationConnectivity | null;
  isSellable?: boolean | null;
};

function hasStatusSignal(status?: OriginBookabilityInput | null): boolean {
  if (!status) return false;
  return (
    status.operatingStatus != null ||
    status.connectivity != null ||
    status.isSellable != null
  );
}

/** Pay/book only when origin is active and POS is online. */
export function canBookOnlineOrigin(
  status?: OriginBookabilityInput | null
): boolean {
  if (!hasStatusSignal(status)) return true;
  const operating =
    status!.operatingStatus ??
    (status!.isSellable === false
      ? "inactive"
      : status!.isSellable === true
        ? "active"
        : "inactive");
  const connectivity = status!.connectivity ?? "offline";
  return operating === "active" && connectivity === "online";
}

export function isReserveOnlyOrigin(
  status?: OriginBookabilityInput | null
): boolean {
  if (!hasStatusSignal(status)) return false;
  return !canBookOnlineOrigin(status);
}
