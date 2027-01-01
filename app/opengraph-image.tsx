import { ImageResponse } from "next/og";

export const alt = "NEONGHOST - Interactive Psychological Horror";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div style={{
      width: "100%",
      height: "100%",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      position: "relative",
      overflow: "hidden",
      background: "radial-gradient(ellipse at 50% 58%, #182016 0%, #0b0c0d 44%, #08090c 80%)",
      color: "#ededed",
      fontFamily: "Arial, sans-serif",
    }}>
      <div style={{ position: "absolute", inset: 30, border: "1px solid #b8ff3655", display: "flex" }} />
      <div style={{ position: "absolute", left: 96, right: 96, top: 106, height: 1, background: "#b8ff3644", display: "flex" }} />
      <div style={{ position: "absolute", top: 57, left: 100, display: "flex", color: "#b8ff36", fontFamily: "monospace", fontSize: 20, letterSpacing: 8 }}>NEONGHOST / FIELD RECORD 001</div>
      <div style={{ width: 300, height: 350, position: "absolute", bottom: 30, right: 135, display: "flex", border: "2px solid #515345", borderBottom: "none", borderRadius: "50% 50% 0 0", background: "linear-gradient(180deg, #20251b 0%, #111310 70%, #08090c 100%)", boxShadow: "0 0 90px #b8ff361a" }} />
      <div style={{ position: "absolute", bottom: 286, right: 274, display: "flex", width: 7, height: 7, borderRadius: 8, background: "#b8ff36", boxShadow: "0 0 24px #b8ff36" }} />
      <div style={{ position: "absolute", left: 98, top: 224, display: "flex", flexDirection: "column", gap: 14 }}>
        <div style={{ display: "flex", color: "#ededed", fontFamily: "Arial Narrow, Arial, sans-serif", fontSize: 70, fontWeight: 800, lineHeight: 1 }}>DON&apos;T JUST WATCH</div>
        <div style={{ display: "flex", color: "#b8ff36", fontFamily: "Arial Narrow, Arial, sans-serif", fontSize: 70, fontWeight: 800, lineHeight: 1 }}>THE HORROR.</div>
        <div style={{ display: "flex", marginTop: 20, color: "#a4a79d", fontFamily: "monospace", fontSize: 21, letterSpacing: 2 }}>INTERACTIVE PSYCHOLOGICAL HORROR</div>
      </div>
      <div style={{ position: "absolute", bottom: 58, left: 100, display: "flex", color: "#71756b", fontFamily: "monospace", fontSize: 18, letterSpacing: 3 }}>NEONGHOST.LIFE</div>
    </div>,
    size,
  );
}
