(() => {
  const root = document.documentElement;
  const themeButton = document.getElementById("themeToggle");
  const menuButton = document.getElementById("menuToggle");
  const nav = document.getElementById("mainNav");

  const savedTheme = localStorage.getItem("yd-theme");
  if (savedTheme === "light" || savedTheme === "dark") root.dataset.theme = savedTheme;
  const updateThemeButton = () => {
    themeButton.textContent = root.dataset.theme === "dark" ? "☀" : "☾";
    themeButton.setAttribute("aria-label", root.dataset.theme === "dark" ? "فعال‌کردن پوسته روشن" : "فعال‌کردن پوسته تاریک");
  };
  updateThemeButton();

  themeButton.addEventListener("click", () => {
    root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
    localStorage.setItem("yd-theme", root.dataset.theme);
    updateThemeButton();
  });

  menuButton.addEventListener("click", () => {
    const isOpen = nav.classList.toggle("open");
    menuButton.setAttribute("aria-expanded", String(isOpen));
    menuButton.textContent = isOpen ? "×" : "☰";
  });
  nav.querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
    nav.classList.remove("open");
    menuButton.setAttribute("aria-expanded", "false");
    menuButton.textContent = "☰";
  }));

  document.querySelectorAll(".faq-question").forEach(button => {
    button.addEventListener("click", () => {
      const item = button.closest(".faq-item");
      const expanded = item.classList.toggle("expanded");
      button.setAttribute("aria-expanded", String(expanded));
    });
  });

  document.querySelectorAll("[data-copy]").forEach(button => {
    button.addEventListener("click", async () => {
      const command = button.dataset.copy;
      try {
        await navigator.clipboard.writeText(command);
        const previous = button.textContent;
        button.textContent = "✓";
        button.classList.add("copied");
        window.setTimeout(() => {
          button.textContent = previous;
          button.classList.remove("copied");
        }, 1400);
      } catch {
        button.textContent = "!";
        button.title = "کپی خودکار ممکن نیست؛ دستور را دستی انتخاب کنید.";
      }
    });
  });

  document.getElementById("year").textContent = new Date().getFullYear();

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    document.querySelectorAll(".reveal").forEach(element => observer.observe(element));
  } else {
    document.querySelectorAll(".reveal").forEach(element => element.classList.add("is-visible"));
  }
})();