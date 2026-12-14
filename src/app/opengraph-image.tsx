import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "Evalprof : évalue tes profs avec des avis vérifiés";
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
          backgroundColor: "#0a0d0b",
          color: "#f6f8f6",
          fontFamily: "sans-serif",
          backgroundImage:
            "radial-gradient(circle at 80% 20%, rgba(124, 240, 146, 0.16), transparent 55%)",
        }}
      >
        {/* Marque en haut */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "14px",
          }}
        >
          <div
            style={{
              width: "16px",
              height: "16px",
              borderRadius: "9999px",
              backgroundColor: "#7cf092",
            }}
          />
          <span
            style={{
              fontSize: "30px",
              fontWeight: 700,
              letterSpacing: "-0.02em",
              color: "#f6f8f6",
            }}
          >
            Evalprof
          </span>
        </div>

        {/* Titre principal */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "22px",
            maxWidth: "960px",
          }}
        >
          <div
            style={{
              fontSize: "64px",
              fontWeight: 800,
              lineHeight: 1.08,
              letterSpacing: "-0.03em",
              display: "flex",
              flexWrap: "wrap",
            }}
          >
            <span>Évalue tes profs avec des&nbsp;</span>
            <span style={{ color: "#7cf092" }}>avis vérifiés</span>
          </div>

          <div
            style={{
              fontSize: "28px",
              lineHeight: 1.35,
              color: "#a7b3aa",
              maxWidth: "820px",
            }}
          >
            Des étudiants notent et commentent leurs enseignants. Chaque avis
            s’appuie sur une preuve.
          </div>
        </div>

        {/* Pied de bannière */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid #1f2922",
            paddingTop: "24px",
            fontSize: "22px",
            color: "#a7b3aa",
          }}
        >
          <span>Avis vérifiés par preuve étudiante</span>
          <span style={{ color: "#7cf092", fontWeight: 700 }}>
            evalproof.vercel.app
          </span>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
