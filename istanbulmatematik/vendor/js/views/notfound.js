import { emptyState } from "../ui.js";

export function notFoundView() {
  document.title = "Sayfa bulunamadı · istanbulmatematik";
  return `<div class="page">
    ${emptyState("Sayfa bulunamadı", "Bağlantı yanlış olabilir veya bu kayıt arşivde bulunmuyor.")}
    <p style="text-align:center;margin-top:18px"><a class="button secondary" href="#/">Ana sayfaya dön</a></p>
  </div>`;
}
