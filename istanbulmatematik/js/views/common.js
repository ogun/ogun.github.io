import { avatar, badge, buildHash, display, esc, formatBirthMonth, formatDate, formatNumber, photoPlaceholder, snippet, statusBadge, text } from "../ui.js";

export function authorName(row) {
  return display(row.YazarAdi) || display(row.Nick) || "Silinmiş yazar";
}

export function postCard(post, { showTopic = false, excerpt = false, showYearbook = true, showFaculty = true } = {}) {
  const name = authorName(post);
  const nick = display(post.Nick);
  const date = formatDate(post.YaziTarih);
  const topic = display(post.BaslikAdi);
  return `<article class="post" id="yazi-${post.YaziID}">
    <div class="post-inner">
      <header class="post-head">
        <a href="#/yazar/${post.YazarID}" aria-hidden="true" tabindex="-1">${avatar(name, post.YazarID)}</a>
        <div class="post-author">
          <a class="name" href="#/yazar/${post.YazarID}">${esc(name)}</a>
          ${nick ? `<span class="nick"> · @${esc(nick)}</span>` : ""}
          <div class="post-date">${date} · ${statusBadge(post.YaziAktif, "yayında", "arşivde gizli")}</div>
        </div>
      </header>
      <div class="post-body">${text(excerpt ? snippet(post.YaziIcerik, 480) : post.YaziIcerik)}</div>
      <footer class="post-foot">
        ${showTopic && topic ? `<span>Başlık: <a href="#/konu/${post.BaslikID}">${esc(topic)}</a></span>` : ""}
        ${showYearbook && post.YillikID ? `<span>Yıllık: <a href="#/yillik/${post.YillikID}">${esc(display(post.YillikIsim) || "kayıt")}</a></span>` : ""}
        ${showFaculty && post.BaslikID === 8 && post.HocaID ? `<span>Hoca: <a href="#/hoca/${post.HocaID}">${esc(display(post.OgrtIsim) || "kayıt")}</a></span>` : ""}
        <span>#${post.YaziID}</span>
        <a href="#/yazi/${post.YaziID}">${excerpt ? "devamını oku" : "kalıcı bağlantı"}</a>
      </footer>
    </div>
  </article>`;
}

export function topicCard(topic, { authorId = null } = {}) {
  const title = display(topic.BaslikAdi) || `Başlık ${topic.BaslikID}`;
  const last = topic.last_date ? formatDate(topic.last_date) : "Henüz yazı yok";
  const active = Number(topic.BaslikAktif) === 1;
  const href = authorId ? `#/konu/${topic.BaslikID}?yazar=${authorId}` : `#/konu/${topic.BaslikID}`;
  return `<a class="card topic-card" href="${href}">
    <div class="topic-top">
      <h3 class="card-title">${esc(title)}</h3>
      <div class="count">${formatNumber(topic.post_count)}<small>yazı</small></div>
    </div>
    <div class="card-meta">
      ${statusBadge(active, "aktif başlık", "arşiv başlığı")}
      ${Number(topic.BaslikID) === 5 ? badge("yıllık kayıtlarına bağlı", "archive") : ""}
      ${Number(topic.BaslikID) === 8 ? badge("hoca kayıtlarına bağlı", "archive") : ""}
      <span>${esc(last)}</span>
      ${topic.last_nick ? `<span>son: @${esc(display(topic.last_nick))}</span>` : ""}
    </div>
  </a>`;
}

export function yearbookTile(row) {
  const name = display(row.YillikIsim) || "İsimsiz kayıt";
  return `<a class="person-tile" href="#/yillik/${row.YillikID}">
    ${avatar(name, row.YillikID, "lg")}
    <strong>${esc(name)}</strong>
    <span>${esc(display(row.YillikSene))} · ${esc(display(row.Mezun) || "mezuniyet bilinmiyor")}${Number(row.yillik_post_count) ? ` · ${formatNumber(row.yillik_post_count)} yazı` : ""}</span>
    ${Number(row.YillikAktif) === 1 ? "" : badge("arşivde gizli", "off")}
  </a>`;
}

export function photoCard(row) {
  const title = display(row.FotoAdi) || `Fotoğraf ${row.FotoID}`;
  return `<a class="photo-card" href="#/fotograflar?foto=${row.FotoID}">
    ${photoPlaceholder(title, row.FotoID)}
    <div class="photo-body">
      <strong>${esc(title)}</strong>
      <p>${formatDate(row.FotoTarih)}${row.Nick ? ` · @${esc(display(row.Nick))}` : ""} ${Number(row.FotoAktifMi) === 1 ? "" : badge("arşivde gizli", "off")}</p>
      ${row.FotoAciklama ? `<p class="photo-desc">${esc(display(row.FotoAciklama))}</p>` : ""}
    </div>
  </a>`;
}

export function facultyCard(row) {
  const name = display(row.OgrtIsim) || `Öğretim üyesi ${row.OgrtID}`;
  return `<a class="card person-card" href="#/hoca/${row.OgrtID}">
    ${avatar(name, row.OgrtID, "lg")}
    <div class="person-body">
      <h3 class="card-title">${esc(name)}</h3>
      <p class="card-sub">${esc(display(row.OgrtRutbe) || "Öğretim üyesi")}</p>
      <p class="card-snippet">${esc(display(row.OgrtDers) || "Ders bilgisi yok.")}</p>
      <div class="card-meta">
        ${Number(row.OgrtEmekli) === 1 ? badge("emekli", "archive") : badge("aktif", "active")}
        ${Number(row.OgrtAktif) === 1 ? "" : badge("arşivde gizli", "off")}
        ${Number(row.faculty_post_count) ? `<span>${formatNumber(row.faculty_post_count)} yazı</span>` : ""}
      </div>
    </div>
  </a>`;
}

export function thesisCard(row) {
  const title = display(row.TezAdi) || `Tez ${row.TezID}`;
  return `<a class="card card-pad card-link" href="#/tez/${row.TezID}">
    <div class="card-meta" style="margin-top:0;padding-top:0;border-top:0">
      ${badge(display(row.TezTuru) || "Tez", "active")}
      <span>${esc(display(row.TezYili) || "yıl yok")}</span>
      ${Number(row.TezAktifMi) === 1 ? "" : badge("arşivde gizli", "off")}
    </div>
    <h3 class="card-title" style="margin-top:10px">${esc(title)}</h3>
    <p class="card-sub">${esc(display(row.TezTeslimAlan) || "Danışman bilgisi yok")}</p>
  </a>`;
}

export function personRow(row) {
  const name = authorName(row);
  return `<a class="card person-card" href="#/yazar/${row.YazarID}">
    ${avatar(name, row.YazarID)}
    <div class="person-body">
      <h3 class="card-title">${esc(name)}</h3>
      <p class="card-sub">@${esc(display(row.Nick))}</p>
      ${row.YazarHakkinda ? `<p class="card-snippet">${esc(display(row.YazarHakkinda))}</p>` : ""}
      <div class="card-meta">
        <span>${formatNumber(row.post_count)} yazı</span>
        <span>${formatBirthMonth(row.YazarKayitTarihi)}</span>
      </div>
    </div>
  </a>`;
}

export function topicOptions(topics, selected) {
  return topics
    .map((t) => `<option value="${t.BaslikID}" ${String(t.BaslikID) === String(selected) ? "selected" : ""}>${esc(display(t.BaslikAdi) || `Başlık ${t.BaslikID}`)}</option>`)
    .join("");
}

export function filterForm({ action, fields, button = "Filtrele", hidden = "" }) {
  return `<form class="filters" data-filter-form data-route="${action}">
    ${hidden}
    ${fields}
    <button class="button" type="submit">${esc(button)}</button>
  </form>`;
}

export function numberField(name, label, value = "", placeholder = "") {
  return `<div class="field"><label for="f-${name}">${esc(label)}</label><input class="input" id="f-${name}" name="${name}" type="search" value="${esc(value)}" placeholder="${esc(placeholder)}"></div>`;
}

export function selectField(name, label, value, options) {
  return `<div class="field"><label for="f-${name}">${esc(label)}</label><select class="select" id="f-${name}" name="${name}">${options.map((option) => `<option value="${esc(option.value)}" ${String(option.value) === String(value) ? "selected" : ""}>${esc(option.label)}</option>`).join("")}</select></div>`;
}

export function pageHref(base, params) {
  return buildHash(base, params);
}
