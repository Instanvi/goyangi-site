"use client";

import { forwardRef } from "react";
import { QRCodeSVG } from "qrcode.react";
import { BrandMark } from "@/components/brand/BrandMark";

export type ThermalReceiptTicket = {
  id: string;
  seatNumber: string;
  passengerName: string;
  qrCode: string;
  statusLabel: string;
};

export type ThermalReceiptProps = {
  brand: string;
  kindLabel: string;
  codeLabel: string;
  reference: string;
  routeName: string;
  routeCode?: string | null;
  boardLabel: string;
  boardValue?: string | null;
  dropLabel: string;
  dropValue?: string | null;
  departureLabel: string;
  departureValue: string;
  passengerLabel: string;
  passengerValue: string;
  seatsLabel: string;
  seatsValue: string;
  amountLabel: string;
  amountValue: string;
  feeNote?: string | null;
  confirmed: boolean;
  qrHint: string;
  footer: string;
  tickets: ThermalReceiptTicket[];
};

function Rule() {
  return <div className="thermal-receipt-rule" aria-hidden="true" />;
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="thermal-receipt-row">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

export const ThermalReceipt = forwardRef<HTMLElement, ThermalReceiptProps>(
  function ThermalReceipt(props, ref) {
    const first = props.tickets[0];

    return (
      <article ref={ref} className="thermal-receipt" id="thermal-receipt">
        <header className="thermal-receipt-head">
          <BrandMark className="thermal-receipt-mark" />
          <p className="thermal-receipt-brand">{props.brand}</p>
          <p className="thermal-receipt-kind">{props.kindLabel}</p>
        </header>

        <Rule />

        <p className="thermal-receipt-code-label">{props.codeLabel}</p>
        <p className="thermal-receipt-code">{props.reference}</p>

        <Rule />

        <p className="thermal-receipt-route">{props.routeName}</p>
        {props.routeCode ? (
          <p className="thermal-receipt-route-code">{props.routeCode}</p>
        ) : null}

        <div className="thermal-receipt-block">
          {props.boardValue ? (
            <Row label={props.boardLabel} value={props.boardValue} />
          ) : null}
          {props.dropValue ? (
            <Row label={props.dropLabel} value={props.dropValue} />
          ) : null}
          <Row label={props.departureLabel} value={props.departureValue} />
          <Row label={props.passengerLabel} value={props.passengerValue} />
          <Row label={props.seatsLabel} value={props.seatsValue} />
          <Row label={props.amountLabel} value={props.amountValue} />
          {props.feeNote ? (
            <p className="thermal-receipt-fee">{props.feeNote}</p>
          ) : null}
        </div>

        <Rule />

        {props.confirmed && first ? (
          <div className="thermal-receipt-qr">
            <QRCodeSVG value={first.qrCode} size={168} level="M" />
            <p className="thermal-receipt-qr-code">{first.qrCode}</p>
            {props.tickets.length > 1 ? (
              <p className="thermal-receipt-qr-meta">
                {first.passengerName} · {first.seatNumber}
              </p>
            ) : null}
          </div>
        ) : (
          <p className="thermal-receipt-pending">{props.qrHint}</p>
        )}

        {props.confirmed && props.tickets.length > 1
          ? props.tickets.slice(1).map((ticket) => (
              <div key={ticket.id} className="thermal-receipt-extra">
                <Rule />
                <p className="thermal-receipt-extra-name">{ticket.passengerName}</p>
                <p className="thermal-receipt-extra-seat">{ticket.seatNumber}</p>
                <div className="thermal-receipt-qr">
                  <QRCodeSVG value={ticket.qrCode} size={140} level="M" />
                  <p className="thermal-receipt-qr-code">{ticket.qrCode}</p>
                  <p className="thermal-receipt-qr-meta">{ticket.statusLabel}</p>
                </div>
              </div>
            ))
          : null}

        <Rule />
        <p className="thermal-receipt-footer">{props.footer}</p>
      </article>
    );
  }
);
