import { ImageResponse } from "next/og";

export const alt =
  "Goyanki — Book intercity bus tickets across Cameroon";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background:
            "linear-gradient(135deg, #1a0505 0%, #6E0808 55%, #A00C0C 100%)",
          color: "#ffffff",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <div
              style={{
                width: 60,
                height: 60,
                borderRadius: 16,
                background: "rgba(255,255,255,0.16)",
                border: "2px solid rgba(255,255,255,0.32)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 34,
                fontWeight: 800,
              }}
            >
              G
            </div>
            <div style={{ fontSize: 42, fontWeight: 700, letterSpacing: -1 }}>
              Goyanki
            </div>
          </div>
          <div
            style={{
              fontSize: 22,
              fontWeight: 600,
              padding: "10px 20px",
              borderRadius: 999,
              background: "rgba(255,255,255,0.14)",
              border: "1px solid rgba(255,255,255,0.28)",
            }}
          >
            goyanki.cm
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div
            style={{
              fontSize: 64,
              fontWeight: 700,
              lineHeight: 1.08,
              letterSpacing: -1.5,
              maxWidth: 960,
            }}
          >
            Book intercity buses across Cameroon in seconds
          </div>
          <div
            style={{
              fontSize: 28,
              color: "rgba(255,255,255,0.88)",
              maxWidth: 920,
              lineHeight: 1.35,
            }}
          >
            Douala · Yaoundé · Bafoussam · Bamenda · Kribi · Buea · Limbe
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 16,
            fontSize: 22,
            color: "rgba(255,255,255,0.92)",
          }}
        >
          {[
            "Live seat map",
            "MTN MoMo & Orange Money",
            "Instant QR e-ticket",
          ].map((label) => (
            <div
              key={label}
              style={{
                display: "flex",
                padding: "12px 22px",
                borderRadius: 10,
                background: "rgba(0,0,0,0.28)",
                border: "1px solid rgba(255,255,255,0.2)",
              }}
            >
              {label}
            </div>
          ))}
        </div>
      </div>
    ),
    { ...size }
  );
}
