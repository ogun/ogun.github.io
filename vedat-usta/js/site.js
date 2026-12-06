/* Vedat Usta İşkembe & Ev Yemekleri - statik site betikleri */
(function () {
	"use strict";

	/* Yıl bilgisini güncelle */
	var yearElement = document.getElementById("copyright-year");
	if (yearElement) {
		yearElement.textContent = new Date().getFullYear();
	}

	/* Menü görsellerinin renkli (hover) hâllerini önceden yükle */
	document.querySelectorAll(".nav-item img[data-hover]").forEach(function (img) {
		var preload = new Image();
		preload.src = img.getAttribute("data-hover");
	});

	/* Menü görselleri: fare üzerine gelince renkli sürüm */
	document.querySelectorAll(".nav-item img[data-hover][data-default]").forEach(function (img) {
		var link = img.closest("a");
		if (!link) {
			return;
		}

		var defaultSrc = img.getAttribute("data-default");
		var hoverSrc = img.getAttribute("data-hover");

		function showHover() {
			img.src = hoverSrc;
		}

		function showDefault() {
			img.src = defaultSrc;
		}

		link.addEventListener("mouseenter", showHover);
		link.addEventListener("mouseleave", showDefault);
		link.addEventListener("focus", showHover);
		link.addEventListener("blur", showDefault);
	});

	/* Eski Flash banner yerine otomatik görsel geçişi */
	var banner = document.querySelector(".banner");
	var slides = banner ? Array.prototype.slice.call(banner.querySelectorAll(".banner-slide")) : [];

	if (slides.length > 1) {
		var activeIndex = Math.max(0, slides.findIndex(function (slide) {
			return slide.classList.contains("is-active");
		}));
		var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

		function showSlide(nextIndex) {
			slides[activeIndex].classList.remove("is-active");
			activeIndex = nextIndex;
			slides[activeIndex].classList.add("is-active");
		}

		if (!reduceMotion) {
			var timer = window.setInterval(function () {
				if (!document.hidden) {
					showSlide((activeIndex + 1) % slides.length);
				}
			}, 4500);

			window.addEventListener("pagehide", function () {
				window.clearInterval(timer);
			});
		}
	}

	/* İletişim formu: sunucu olmadığı için e-posta uygulamasında mailto oluşturur */
	var form = document.getElementById("contact-form");
	var status = document.getElementById("form-status");

	if (form) {
		form.addEventListener("submit", function (event) {
			event.preventDefault();

			if (typeof form.reportValidity === "function" && !form.reportValidity()) {
				return;
			}

			var formData = new FormData(form);
			var ad = String(formData.get("Ad") || "").trim();
			var soyad = String(formData.get("Soyad") || "").trim();
			var eposta = String(formData.get("E-Mail") || "").trim();
			var mesaj = String(formData.get("Mesaj") || "").trim();

			var subject = "Vedat Usta iletişim formu - " + ad + " " + soyad;
			var body = [
				"Ad: " + ad,
				"Soyad: " + soyad,
				"E-posta: " + eposta,
				"",
				"Mesaj:",
				mesaj
			].join("\n");

			var mailto = "mailto:yemek@vedatusta.com"
				+ "?cc=" + encodeURIComponent("vedatustaevyemekleri@gmail.com")
				+ "&subject=" + encodeURIComponent(subject)
				+ "&body=" + encodeURIComponent(body);

			if (status) {
				status.textContent = "E-posta uygulamanız açılıyor. Açılmazsa bize 0216 456 84 84 numarasından ulaşabilirsiniz.";
			}

			window.location.href = mailto;
		});
	}
}());
