import { all, one } from "../db.js";
import {
  breadcrumbs,
  buildHash,
  display,
  emptyState,
  esc,
  formatDate,
  formatNumber,
  normalizeTr,
  pageHead,
  pageInfo,
  pagination,
  statusBadge,
} from "../ui.js";
import { numberField, selectField, thesisCard } from "./common.js";

export function thesesView(route) {
  document.title = "Tezler · istanbulmatematik arşivi";
  const q = (route.query.get("q") || "").trim();
  const tur = route.query.get("tur") || "";
  const yil = route.query.get("yil") || "";
  const perPage = 24;
  const page = Math.max(1, Number(route.query.get("page")) || 1);
  const rows = all("SELECT * FROM Tezler ORDER BY TezYili DESC, TezID DESC");
  const turler = [...new Set(rows.map((row) => display(row.TezTuru)).filter(Boolean))].sort();
  const yillar = [...new Set(rows.map((row) => String(row.TezYili || "")).filter(Boolean))].sort((a, b) => Number(b) - Number(a));
  const counts = new Map();
  for (const row of rows) {
    const key = display(row.TezTuru);
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  const needle = normalizeTr(q);
  const filtered = rows.filter((row) => {
    if (tur && display(row.TezTuru) !== tur) return false;
    if (yil && String(row.TezYili || "") !== yil) return false;
    if (!needle) return true;
    return normalizeTr(`${row.TezAdi} ${row.TezTuru} ${row.TezTeslimAlan} ${row.TezYili}`).includes(needle);
  });
  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const safePage = Math.min(page, totalPages);
  const slice = filtered.slice((safePage - 1) * perPage, safePage * perPage);
  const hrefFor = (p) => buildHash("/tezler", { q, tur, yil, page: p === 1 ? "" : p });

  return `<div class="page">
    ${pageHead({
      eyebrow: "Akademik arşiv",
      title: "Tezler",
      intro: `${formatNumber(rows.length)} tez kaydı. Yıl, tür veya danışman adıyla arayın.`,
    })}
    <form class="filters" data-filter-form data-route="/tezler">
      ${numberField("q", "Tez ara", q, "başlık veya danışman")}
      ${selectField("tur", "Tür", tur, [{ value: "", label: "Tüm türler" }, ...turler.map((t) => ({ value: t, label: `${t} (${counts.get(t)})` }))])}
      ${selectField("yil", "Yıl", yil, [{ value: "", label: "Tüm yıllar" }, ...yillar.map((y) => ({ value: y, label: y }))])}
      <button class="button" type="submit">Filtrele</button>
      ${q || tur || yil ? `<a class="button secondary" href="#/tezler">Temizle</a>` : ""}
    </form>
    <p class="result-count">${formatNumber(total)} tez bulundu.</p>
    ${slice.length ? `<div class="grid grid-2">${slice.map(thesisCard).join("")}</div>` : emptyState("Tez bulunamadı", "Arama veya filtreleri değiştirin.")}
    ${pagination(safePage, totalPages, hrefFor)}
    ${pageInfo(safePage, totalPages, total, "tez")}
  </div>`;
}

export function thesisDetailView(route) {
  const id = Number(route.parts[1]);
  const row = one("SELECT * FROM Tezler WHERE TezID = ?", [id]);
  if (!row) {
    document.title = "Tez bulunamadı · istanbulmatematik";
    return `<div class="page">${emptyState("Tez bulunamadı", "Bu tez numarası veritabanında yok.")}</div>`;
  }
  const title = display(row.TezAdi) || `Tez ${row.TezID}`;
  document.title = `${title} · Tez · istanbulmatematik`;
  const faculty = row.OgrtID ? one("SELECT * FROM OgretimUyeleri WHERE OgrtID = ?", [row.OgrtID]) : null;
  const author = row.YazarID ? one("SELECT * FROM Yazarlar WHERE YazarID = ?", [row.YazarID]) : null;
  return `<div class="page">
    ${breadcrumbs([{ href: "#/tezler", label: "Tezler" }, { label: title }])}
    <div class="detail-layout">
      <div class="detail-main">
        <div class="card card-pad">
          <p class="eyebrow">${esc(display(row.TezTuru) || "Tez")} · ${esc(display(row.TezYili) || "—")}</p>
          <h1 style="font-family:var(--font-display);font-size:clamp(28px,4vw,44px);line-height:1.12;margin-bottom:18px">${esc(title)}</h1>
          <div class="card-meta" style="margin:0 0 18px;padding:0;border:0">
            ${statusBadge(row.TezAktifMi, "yayında", "arşivde gizli")}
            ${row.TezURL ? `<span class="mono">kayıt: ${esc(display(row.TezURL))}</span>` : ""}
          </div>
          <dl class="kv">
            <dt>Tür</dt><dd>${esc(display(row.TezTuru) || "—")}</dd>
            <dt>Yıl</dt><dd>${esc(display(row.TezYili) || "—")}</dd>
            <dt>Danışman</dt><dd>${esc(display(row.TezTeslimAlan) || "—")}</dd>
            <dt>Eklenme</dt><dd>${formatDate(row.TezEklenmeTarihi)}</dd>
            <dt>Öğretim üyesi</dt><dd>${faculty ? `<a href="#/hoca/${faculty.OgrtID}">${esc(display(faculty.OgrtIsim))}</a>` : esc(display(row.OgrtID) || "—")}</dd>
            <dt>Yazar</dt><dd>${author ? `<a href="#/yazar/${author.YazarID}">${esc(display(author.YazarAdi) || display(author.Nick))}</a>` : esc(display(row.YazarID) || "—")}</dd>
            <dt>Tez bağlantısı</dt><dd class="mono">${esc(display(row.TezURL) || "—")}</dd>
          </dl>
        </div>
      </div>
      <aside class="detail-side">
        <div class="panel">
          <div class="panel-head">Arşiv notu</div>
          <div class="panel-body">
            <p class="small muted">Tez kaydı yalnızca veritabanındaki alanları gösterir. Dış bağlantı veya PDF yedekte yok.</p>
          </div>
        </div>
        ${faculty ? `<div class="panel"><div class="panel-head">Danışman</div><div class="panel-body"><a href="#/hoca/${faculty.OgrtID}">${esc(display(faculty.OgrtIsim))}</a><p class="small muted" style="margin:5px 0 0">${esc(display(faculty.OgrtRutbe) || "")}</p></div></div>` : ""}
      </aside>
    </div>
  </div>`;
}
