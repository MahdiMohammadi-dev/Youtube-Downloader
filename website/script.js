(() => {
	"use strict";

	const root = document.documentElement;

	const themeButton = document.getElementById("themeToggle");
	const menuButton = document.getElementById("menuToggle");
	const nav = document.getElementById("mainNav");

	const MOBILE_BREAKPOINT = 760;

	/* =========================
     Theme Management
  ========================= */

	const getSavedTheme = () => {
		try {
			return localStorage.getItem("yd-theme");
		} catch {
			return null;
		}
	};

	const saveTheme = (theme) => {
		try {
			localStorage.setItem("yd-theme", theme);
		} catch {
			// اگر localStorage در دسترس نبود، تم همچنان در همین صفحه تغییر می‌کند.
		}
	};

	const updateThemeButton = () => {
		if (!themeButton) return;

		const isDark = root.dataset.theme === "dark";

		themeButton.textContent = isDark ? "☀" : "☾";

		themeButton.setAttribute(
			"aria-label",
			isDark ? "فعال‌کردن پوسته روشن" : "فعال‌کردن پوسته تاریک",
		);

		themeButton.setAttribute("aria-pressed", String(isDark));
	};

	const savedTheme = getSavedTheme();

	if (savedTheme === "light" || savedTheme === "dark") {
		root.dataset.theme = savedTheme;
	}

	updateThemeButton();

	themeButton?.addEventListener("click", () => {
		const nextTheme = root.dataset.theme === "dark" ? "light" : "dark";

		root.dataset.theme = nextTheme;

		saveTheme(nextTheme);
		updateThemeButton();
	});

	/* =========================
     Mobile Navigation
  ========================= */

	const isMobile = () => {
		return window.innerWidth <= MOBILE_BREAKPOINT;
	};

	const openMenu = () => {
		if (!nav || !menuButton || !isMobile()) return;

		nav.classList.add("open");

		menuButton.setAttribute("aria-expanded", "true");
		menuButton.setAttribute("aria-label", "بستن منو");
		menuButton.textContent = "×";
	};

	const closeMenu = () => {
		if (!nav || !menuButton) return;

		nav.classList.remove("open");

		menuButton.setAttribute("aria-expanded", "false");
		menuButton.setAttribute("aria-label", "باز کردن منو");
		menuButton.textContent = "☰";
	};

	const toggleMenu = () => {
		if (!nav) return;

		const isOpen = nav.classList.contains("open");

		if (isOpen) {
			closeMenu();
		} else {
			openMenu();
		}
	};

	menuButton?.addEventListener("click", (event) => {
		event.stopPropagation();
		toggleMenu();
	});

	// بستن منو پس از انتخاب یکی از لینک‌ها
	nav?.querySelectorAll("a").forEach((link) => {
		link.addEventListener("click", () => {
			closeMenu();
		});
	});

	// بستن منو با کلیک بیرون از آن
	document.addEventListener("click", (event) => {
		if (!nav || !menuButton) return;

		const clickedInsideNav = nav.contains(event.target);
		const clickedMenuButton = menuButton.contains(event.target);

		if (!clickedInsideNav && !clickedMenuButton) {
			closeMenu();
		}
	});

	// بستن منو با کلید Escape
	document.addEventListener("keydown", (event) => {
		if (event.key === "Escape") {
			closeMenu();
		}
	});

	// اگر کاربر از موبایل به دسکتاپ تغییر اندازه داد، منو بسته شود.
	window.addEventListener("resize", () => {
		if (!isMobile()) {
			closeMenu();
		}
	});

	/* =========================
     FAQ Accordion
  ========================= */

	document.querySelectorAll(".faq-question").forEach((button) => {
		button.addEventListener("click", () => {
			const item = button.closest(".faq-item");

			if (!item) return;

			const isExpanded = item.classList.toggle("expanded");

			button.setAttribute("aria-expanded", String(isExpanded));
		});
	});

	/* =========================
     Copy Commands
  ========================= */

	const copyText = async (text) => {
		if (navigator.clipboard && window.isSecureContext) {
			await navigator.clipboard.writeText(text);
			return;
		}

		// راهکار جایگزین برای محیط‌هایی که Clipboard API ندارند.
		const textarea = document.createElement("textarea");

		textarea.value = text;
		textarea.style.position = "fixed";
		textarea.style.opacity = "0";
		textarea.style.pointerEvents = "none";

		document.body.appendChild(textarea);

		textarea.select();

		const successful = document.execCommand("copy");

		textarea.remove();

		if (!successful) {
			throw new Error("Copy command failed.");
		}
	};

	document.querySelectorAll("[data-copy]").forEach((button) => {
		button.addEventListener("click", async () => {
			const command = button.dataset.copy;

			if (!command) return;

			const previousText = button.textContent;

			try {
				await copyText(command);

				button.textContent = "✓";
				button.classList.add("copied");
				button.setAttribute("aria-label", "دستور کپی شد");

				window.setTimeout(() => {
					button.textContent = previousText;
					button.classList.remove("copied");
					button.setAttribute("aria-label", "کپی دستور");
				}, 1400);
			} catch {
				button.textContent = "!";

				button.setAttribute(
					"title",
					"کپی خودکار ممکن نیست؛ دستور را دستی انتخاب کنید.",
				);

				window.setTimeout(() => {
					button.textContent = previousText;
				}, 1800);
			}
		});
	});

	/* =========================
     Dynamic Copyright Year
  ========================= */

	const yearElement = document.getElementById("year");

	if (yearElement) {
		yearElement.textContent = new Date().getFullYear();
	}

	/* =========================
     Scroll Reveal Animation
  ========================= */

	const revealElements = document.querySelectorAll(".reveal");

	const prefersReducedMotion = window.matchMedia(
		"(prefers-reduced-motion: reduce)",
	).matches;

	if ("IntersectionObserver" in window && !prefersReducedMotion) {
		const observer = new IntersectionObserver(
			(entries, currentObserver) => {
				entries.forEach((entry) => {
					if (entry.isIntersecting) {
						entry.target.classList.add("is-visible");
						currentObserver.unobserve(entry.target);
					}
				});
			},
			{
				threshold: 0.12,
				rootMargin: "0px 0px -30px 0px",
			},
		);

		revealElements.forEach((element) => {
			observer.observe(element);
		});
	} else {
		revealElements.forEach((element) => {
			element.classList.add("is-visible");
		});
	}
})();
