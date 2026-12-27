import { listPublicContents } from "../services/PublicContentService.js";

const GROUPS = [
  ["ANNOUNCEMENT", "Pengumuman", "Informasi dan pemberitahuan masjid."],
  ["NEWS", "Berita & Informasi", "Kabar dan informasi terbaru dari Masjid Al-Kautsar."],
  ["EVENT", "Agenda Kegiatan", "Kegiatan yang akan datang di Masjid Al-Kautsar."],
  ["FRIDAY_KHATIB", "Khatib Jumat", "Informasi khatib untuk pelaksanaan salat Jumat."],
  ["OTHER", "Informasi Lainnya", "Informasi lain yang dibagikan oleh pengurus masjid."]
];

const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
})[c]);

function formatDate(value) {
  if (!value) return "";
  const date = new Date(String(value).slice(0, 10) + "T00:00:00");
  return Number.isNaN(date.getTime()) ? esc(value) : date.toLocaleDateString("id-ID", {
    weekday: "long", day: "numeric", month: "long", year: "numeric"
  });
}

function contentCard(item, type) {
  const title = type === "FRIDAY_KHATIB" ? (item.khatib_name || "Khatib Jumat") : (item.title || "Tanpa judul");
  let meta = "";
  let description = item.summary || item.body || "";

  if (type === "EVENT") {
    meta = [formatDate(item.event_date), [item.start_time, item.end_time].filter(Boolean).join("–"), item.location]
      .filter(Boolean).map(esc).join(" · ");
    description = item.body || item.summary || "";
  } else if (type === "FRIDAY_KHATIB") {
    meta = formatDate(item.friday_date);
    description = "Khatib salat Jumat";
  } else if (item.created_at) {
    meta = formatDate(String(item.created_at).slice(0, 10));
  }

  return '<article class="home-content-card">' +
    '<div class="home-content-card__type">' + esc(GROUPS.find(([key]) => key === type)?.[1] || type) + '</div>' +
    '<h3>' + esc(title) + '</h3>' +
    (meta ? '<p class="home-content-card__meta">' + meta + '</p>' : '') +
    (description ? '<p class="home-content-card__description">' + esc(description) + '</p>' : '') +
    '</article>';
}

export async function renderHomePage() {
  const root = document.getElementById("app-content");
  if (!root) return;
  root.className = "site-main home-page";
  root.innerHTML =
    '<section class="home-hero">' +
      '<div class="home-hero__content">' +
        '<p class="home-hero__eyebrow">Selamat datang</p>' +
        '<h1>e-Masjid Al-Kautsar</h1>' +
        '<p>Pusat informasi kegiatan, pengumuman, berita, dan layanan informasi Masjid Al-Kautsar.</p>' +
      '</div>' +
      '<div class="home-hero__image-wrap">' +
        '<img class="home-hero__image" src="https://drive.google.com/thumbnail?id=1iRNixyZSPr1U7YQXUvPP-xZ15wIFR5Yx&sz=w1200" alt="Masjid Al-Kautsar" loading="eager" referrerpolicy="no-referrer">' +
      '</div>' +
    '</section>' +
    '<div class="home-section-heading"><div><p class="eyebrow">Informasi masjid</p><h2>Informasi Terkini</h2></div>' +
      '<span class="home-update-note">Diperbarui dari Dashboard Admin</span></div>' +
    '<div id="home-content-groups" class="home-content-groups"><p class="loading-panel">Memuat informasi masjid...</p></div>';

  const container = root.querySelector("#home-content-groups");
  try {
    const result = await listPublicContents();
    if (!root.isConnected || !container.isConnected) return;
    const items = Array.isArray(result) ? result : [];
    const sections = GROUPS.map(([type, label, intro]) => {
      const groupItems = items.filter(item => item.content_type === type).sort((a, b) =>
        new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()
      );
      if (!groupItems.length) return "";
      return '<section class="home-content-section">' +
        '<div class="home-content-section__heading"><div><h2>' + esc(label) + '</h2><p>' + esc(intro) + '</p></div>' +
        '<span>' + groupItems.length + ' informasi</span></div>' +
        '<div class="home-content-grid">' + groupItems.slice(0, 3).map(item => contentCard(item, type)).join("") + '</div>' +
        '</section>';
    }).join("");

    container.innerHTML = sections || '<section class="home-empty-state"><h2>Belum ada informasi yang diterbitkan</h2>' +
      '<p>Informasi terbaru dari pengurus masjid akan tampil di halaman ini.</p></section>';
  } catch (error) {
    container.innerHTML = '<section class="home-empty-state home-empty-state--error">' +
      '<h2>Informasi belum dapat dimuat</h2><p>' + esc(error.message || "Terjadi kendala saat menghubungi layanan.") + '</p>' +
      '<button class="button button--primary" id="home-retry">Coba lagi</button></section>';
    container.querySelector("#home-retry")?.addEventListener("click", renderHomePage);
  }
}
