import QRCode from "qrcode";

/** Server-rendered QR code that inherits the text colour (so it follows the theme tokens). */
export async function QrSvg({ value, label }: { value: string; label: string }) {
  const svg = await QRCode.toString(value, {
    type: "svg",
    margin: 0,
    errorCorrectionLevel: "M",
    color: { dark: "#000000ff", light: "#00000000" },
  });
  const themed = svg.replace(/stroke="#000000"/g, 'stroke="currentColor"').replace(/fill="#000000"/g, 'fill="currentColor"');
  return <div className="qr" role="img" aria-label={label} dangerouslySetInnerHTML={{ __html: themed }} />;
}
