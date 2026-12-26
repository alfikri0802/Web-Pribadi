// The painted search field and the raycast target share the same coordinates.
const bar = { x: 380, y: 324, width: 776, height: 78 };
export function hitsSearch(uv) {
  const x = uv.x * 1536,
    y = (1 - uv.y) * 640;
  return (
    x >= bar.x - 10 &&
    x <= bar.x + bar.width + 10 &&
    y >= bar.y - 12 &&
    y <= bar.y + bar.height + 12
  );
}
export function paintDisplay(c, laptop) {
  const w = c.canvas.width;
  function box(x, y, width, height, radius, color) {
    c.fillStyle = color;
    c.beginPath();
    c.roundRect(x, y, width, height, radius);
    c.fill();
  }
  function text(label, x, y, font, color) {
    c.font = font;
    c.fillStyle = color;
    c.fillText(label, x, y);
  }
  if (laptop) {
    // Static fallback while the small gallery preview is downloading.
    box(0, 0, w, 640, 0, "#12110f");
    c.textAlign = "center";
    text("Jejak & Pencapaian", w / 2, 320, "bold 62px Georgia", "#fff4dd");
    text("AL FIKRI   ·   LT. 28", w / 2, 386, "23px Arial", "#ffb664");
    return;
  }
  const bg = c.createLinearGradient(0, 0, w, 640);
  bg.addColorStop(0, "#1d2636");
  bg.addColorStop(0.57, "#343341");
  bg.addColorStop(1, "#162a3b");
  box(0, 0, w, 640, 0, bg);
  box(0, 0, w, 39, 0, "#131820");
  text(
    "Chrome     File     Edit     View     History     Bookmarks",
    26,
    26,
    "19px Arial",
    "#d3d9e4",
  );
  text("Wi-Fi     ▰     17.48", w - 185, 26, "18px Arial", "#d3d9e4");
  box(0, 39, w, 56, 0, "#252833");
  for (const [i, color] of ["#fc665b", "#f8bb46", "#64c653"].entries())
    box(21 + i * 25, 55, 16, 16, 8, color);
  box(137, 45, 283, 42, 9, "#3d4149");
  text(
    "G    Tab Baru                      ×",
    158,
    73,
    "20px Arial",
    "#e8ecf5",
  );
  text("＋", 444, 72, "22px Arial", "#e8ecf5");
  box(0, 85, w, 52, 0, "#3d4149");
  text("←    →    ⟳", 22, 119, "24px Arial", "#e8ecf5");
  box(166, 92, 1280, 37, 18, "#262a31");
  text("⌕    google.com", 188, 118, "20px Arial", "#bdc7d3");
  text("⋮", 1498, 120, "bold 26px Arial", "#fff");
  c.textAlign = "center";
  text("Google", w / 2, 282, "bold 106px Arial", "#f7f8fc");
  box(bar.x, bar.y, bar.width, bar.height, 39, "#fafbff");
  c.textAlign = "left";
  c.strokeStyle = "#59616c";
  c.lineWidth = 4;
  c.beginPath();
  c.arc(428, 360, 12, 0, Math.PI * 2);
  c.moveTo(437, 369);
  c.lineTo(448, 380);
  c.stroke();
  text("Telusuri di Google", 472, 374, "30px Arial", "#5e6774");
  text("→", 1086, 375, "bold 36px Arial", "#274478");
  box(649, 450, 238, 63, 31, "#ffffff20");
  text("Portofolio   ↗", 689, 492, "bold 26px Arial", "#f5f6f7");
  const shine = c.createLinearGradient(0, 0, w, 640);
  shine.addColorStop(0, "#c9e3ff26");
  shine.addColorStop(0.34, "#ffffff00");
  shine.addColorStop(0.8, "#ffffff00");
  shine.addColorStop(1, "#ffd3a515");
  box(0, 0, w, 640, 0, shine);
}

// Keep the small lock screen legible from the desk camera.
export function paintPhone(c) {
  const bg = c.createLinearGradient(0, 0, 165, 740);
  bg.addColorStop(0, "#142843");
  bg.addColorStop(0.36, "#52749c");
  bg.addColorStop(0.55, "#ffbe88");
  bg.addColorStop(1, "#10182a");
  c.fillStyle = bg;
  c.fillRect(0, 0, 360, 756);
  for (const [i, color] of ["#67465b", "#363249", "#111d30"].entries()) {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(0, 370 + i * 110);
    c.bezierCurveTo(160, 500, 260, 460 + i * 90, 360, 360 + i * 60);
    c.lineTo(360, 756);
    c.lineTo(0, 756);
    c.fill();
  }
  c.fillStyle = "#040609";
  c.beginPath();
  c.roundRect(124, 14, 112, 31, 16);
  c.fill();
  c.fillStyle = "#fff";
  c.textAlign = "center";
  c.font = "bold 102px Arial";
  c.fillText("17.48", 180, 205);
  c.font = "bold 33px Arial";
  c.fillText("Kontak", 180, 654);
  c.beginPath();
  c.roundRect(118, 727, 124, 6, 3);
  c.fill();
}
