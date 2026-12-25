      const DEFAULTS = {
        phone: "+420 773 565 127",
        address: "Rudé armády 355, 691 42 Valtice",
        hours: {
          1: null,
          2: null,
          3: null,
          4: null,
          5: ["11:00", "22:00"],
          6: ["14:00", "21:00"],
          0: ["11:00", "21:00"],
        },
        areas: [
          "Valtice",
          "Hlohovec",
          "Lednice",
          "Podivín",
          "Bulhary",
          "Nejdek",
          "Zaječí",
          "Rakvice",
          "Přítluky",
          "Milovice",
          "Nové Mlýny",
          "Sedlec",
          "Mikulov",
          "Mušlov",
          "Nový Dvůr",
          "Úvaly",
        ],
        reviews: [
          {
            name: "Zákazník z Valtic",
            stars: 5,
            text: "Příjemné rodinné prostředí a pizza, na kterou se rádi vracíme.",
          },
          {
            name: "Zákaznice z okolí",
            stars: 5,
            text: "Objednávka proběhla jednoduše a rozvoz nám velmi vyhovuje.",
          },
          {
            name: "Místní host",
            stars: 5,
            text: "Ochotná obsluha a poctivě připravené jídlo. Rádi doporučíme.",
          },
        ],
      };
      let data = { ...DEFAULTS };
      const $ = (s) => document.querySelector(s);
      const safe = (v) =>
        String(v ?? "").replace(
          /[&<>"']/g,
          (c) =>
            ({
              "&": "&amp;",
              "<": "&lt;",
              ">": "&gt;",
              '"': "&quot;",
              "'": "&#39;",
            })[c],
        );
      function showToast(t) {
        const el = $("#toast");
        el.textContent = t;
        el.classList.add("show");
        setTimeout(() => el.classList.remove("show"), 2500);
      }
      function phoneLink(phone) {
        return "tel:" + String(phone).replace(/[^+\d]/g, "");
      }
      function renderDetails() {
        document.querySelectorAll("[data-phone]").forEach((el) => {
          el.textContent = data.phone;
        });
        document
          .querySelectorAll("[data-phone-link]")
          .forEach((el) => (el.href = phoneLink(data.phone)));
        document
          .querySelectorAll("[data-address]")
          .forEach((el) => (el.textContent = data.address));
      }
      let currentReviewIndex = 0;
      let reviewAutoplayPaused = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      let reviewPointerActive = false;
      let reviewFocusActive = false;
      let reviewTransitionPending = false;
      let reviewSlideTimer = null;
      let reviewTransitionTimer = null;
      let reviewTransitionEndHandler = null;
      function reviewTrackOffset(position, count) {
        return `translateX(-${(position * 100) / (count + 2)}%)`;
      }
      function updateReviewIndicators(index, announce) {
        currentReviewIndex = index;
        $("#reviewGrid")
          .querySelectorAll("[data-review-slide]")
          .forEach((slide) => {
            slide.setAttribute(
              "aria-hidden",
              Number(slide.dataset.reviewSlide) === index ? "false" : "true",
            );
          });
        $("#reviewDots")
          .querySelectorAll("[data-review-index]")
          .forEach((dot) => {
            const active = Number(dot.dataset.reviewIndex) === index;
            dot.setAttribute("aria-current", String(active));
          });
        $("#reviewCounter").textContent =
          `${index + 1} / ${data.reviews.length}`;
        if (announce) {
          $("#reviewAnnouncement").textContent =
            `Recenze ${index + 1} z ${data.reviews.length}: ${data.reviews[index].name}`;
        }
      }
      function scheduleReviewAdvance() {
        window.clearTimeout(reviewSlideTimer);
        if (
          data.reviews.length < 2 ||
          reviewAutoplayPaused ||
          reviewPointerActive ||
          reviewFocusActive ||
          document.hidden
        )
          return;
        reviewSlideTimer = window.setTimeout(() => {
          reviewSlideTimer = null;
          advanceReview();
        }, 10000);
      }
      function setReviewSlide(index, announce = false) {
        if (!data.reviews.length || reviewTransitionPending) return;
        const count = data.reviews.length;
        currentReviewIndex = (index + count) % count;
        $("#reviewGrid").style.transform =
          count > 1
            ? reviewTrackOffset(currentReviewIndex + 1, count)
            : "translateX(0)";
        updateReviewIndicators(currentReviewIndex, announce);
        scheduleReviewAdvance();
      }
      function resetReviewClone(position, count) {
        if (!reviewTransitionPending) return;
        reviewTransitionPending = false;
        window.clearTimeout(reviewTransitionTimer);
        const track = $("#reviewGrid");
        if (reviewTransitionEndHandler) {
          track.removeEventListener(
            "transitionend",
            reviewTransitionEndHandler,
          );
          reviewTransitionEndHandler = null;
        }
        track.style.transition = "none";
        track.style.transform = reviewTrackOffset(position, count);
        track.getBoundingClientRect();
        track.style.transition = "";
      }
      function animateReviewClone(
        clonePosition,
        realPosition,
        index,
        announce,
      ) {
        const count = data.reviews.length,
          track = $("#reviewGrid");
        reviewTransitionPending = true;
        updateReviewIndicators(index, announce);
        reviewTransitionEndHandler = (event) => {
          if (event.target === track)
            resetReviewClone(realPosition, count);
        };
        track.addEventListener("transitionend", reviewTransitionEndHandler);
        track.style.transform = reviewTrackOffset(clonePosition, count);
        scheduleReviewAdvance();
        if (
          window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ) {
          resetReviewClone(realPosition, count);
        } else {
          reviewTransitionTimer = window.setTimeout(
            () => resetReviewClone(realPosition, count),
            900,
          );
        }
      }
      function advanceReview(announce = false) {
        if (data.reviews.length < 2 || reviewTransitionPending) return;
        const lastIndex = data.reviews.length - 1;
        if (currentReviewIndex === lastIndex) {
          animateReviewClone(
            data.reviews.length + 1,
            1,
            0,
            announce,
          );
        } else {
          setReviewSlide(currentReviewIndex + 1, announce);
        }
      }
      function previousReview() {
        if (data.reviews.length < 2 || reviewTransitionPending) return;
        if (currentReviewIndex === 0) {
          animateReviewClone(
            0,
            data.reviews.length,
            data.reviews.length - 1,
            true,
          );
        } else {
          setReviewSlide(currentReviewIndex - 1, true);
        }
      }
      function reviewCardMarkup(review, index, count, clone = false) {
        const stars = Math.max(
          1,
          Math.min(5, Number(review.stars) || 5),
        );
        return `<article class="review-card"${clone ? ' aria-hidden="true"' : ` role="group" aria-roledescription="snímek" aria-label="Recenze ${index + 1} z ${count}" aria-hidden="true" data-review-slide="${index}"`}><div class="stars" aria-label="Hodnocení ${stars} z 5">${"★".repeat(stars)}</div><blockquote>„${safe(review.text)}“</blockquote><div class="review-author"><span class="avatar">${safe((review.name || "H").slice(0, 1).toUpperCase())}</span><span>${safe(review.name)}</span></div></article>`;
      }
      function renderReviews() {
        window.clearTimeout(reviewSlideTimer);
        window.clearTimeout(reviewTransitionTimer);
        if (reviewTransitionEndHandler) {
          $("#reviewGrid").removeEventListener(
            "transitionend",
            reviewTransitionEndHandler,
          );
          reviewTransitionEndHandler = null;
        }
        reviewTransitionPending = false;
        const track = $("#reviewGrid"),
          dots = $("#reviewDots"),
          count = data.reviews.length;
        currentReviewIndex = 0;
        reviewCarousel.classList.toggle("is-static", count < 2);
        $("#reviewAnnouncement").textContent = "";
        $("#reviewPrevious").hidden = count < 2;
        $("#reviewNext").hidden = count < 2;
        $("#reviewControls").hidden = count < 2;
        if (!count) {
          track.innerHTML =
            '<article class="review-card"><p>Zatím zde nejsou žádné recenze.</p></article>';
          dots.innerHTML = "";
          $("#reviewCounter").textContent = "";
          track.style.transform = "translateX(0)";
          return;
        }
        const slides = data.reviews
          .map((review, index) =>
            reviewCardMarkup(review, index, count),
          )
          .join("");
        track.style.setProperty(
          "--review-slide-count",
          String(count > 1 ? count + 2 : 1),
        );
        track.innerHTML =
          count > 1
            ? reviewCardMarkup(data.reviews[count - 1], count - 1, count, true) +
              slides +
              reviewCardMarkup(data.reviews[0], 0, count, true)
            : slides;
        dots.innerHTML = data.reviews
          .map(
            (_, index) =>
              `<button class="review-dot" type="button" data-review-index="${index}" aria-label="Zobrazit recenzi ${index + 1}" aria-current="${index === 0}"></button>`,
          )
          .join("");
        track.style.transition = "none";
        track.style.transform =
          count > 1 ? reviewTrackOffset(1, count) : "translateX(0)";
        track.getBoundingClientRect();
        track.style.transition = "";
        updateReviewIndicators(0, false);
        $("#reviewPause").textContent = reviewAutoplayPaused
          ? "Spustit prezentaci"
          : "Pozastavit";
        $("#reviewPause").setAttribute(
          "aria-pressed",
          String(reviewAutoplayPaused),
        );
        scheduleReviewAdvance();
      }
      const reviewCarousel = $("#reviewCarousel");
      $("#reviewPrevious").addEventListener("click", previousReview);
      $("#reviewNext").addEventListener("click", () => advanceReview(true));
      $("#reviewDots").addEventListener("click", (event) => {
        const dot = event.target.closest("[data-review-index]");
        if (dot)
          setReviewSlide(Number(dot.dataset.reviewIndex), true);
      });
      $("#reviewPause").addEventListener("click", () => {
        reviewAutoplayPaused = !reviewAutoplayPaused;
        $("#reviewPause").textContent = reviewAutoplayPaused
          ? "Spustit prezentaci"
          : "Pozastavit";
        $("#reviewPause").setAttribute(
          "aria-pressed",
          String(reviewAutoplayPaused),
        );
        scheduleReviewAdvance();
      });
      reviewCarousel.addEventListener("mouseenter", () => {
        reviewPointerActive = true;
        window.clearTimeout(reviewSlideTimer);
      });
      reviewCarousel.addEventListener("mouseleave", () => {
        reviewPointerActive = false;
        scheduleReviewAdvance();
      });
      reviewCarousel.addEventListener("focusin", () => {
        reviewFocusActive = true;
        window.clearTimeout(reviewSlideTimer);
      });
      reviewCarousel.addEventListener("focusout", (event) => {
        if (!reviewCarousel.contains(event.relatedTarget)) {
          reviewFocusActive = false;
          scheduleReviewAdvance();
        }
      });
      document.addEventListener("visibilitychange", () => {
        if (document.hidden) window.clearTimeout(reviewSlideTimer);
        else scheduleReviewAdvance();
      });
      function renderAreas() {
        const note = "Rozvoz možný nad 2 pizze – nepočítá se pizza č. 1 a 30.";
        const noteFromThree =
          "Rozvoz možný od 3 pizz – nepočítá se pizza č. 1 a 30.";
        const zones = [
          { names: ["Valtice"], price: "Zdarma", note: "" },
          { names: ["Úvaly", "Hlohovec"], price: "50 Kč", note: "" },
          { names: ["Sedlec", "Lednice"], price: "60 Kč", note },
          {
            names: ["Nejdek", "Bulhary", "Podivín", "Mikulov"],
            price: "100 Kč",
            note: noteFromThree,
          },
        ];
        $("#deliveryAreas").innerHTML = zones
          .map((zone) => {
            const info = zone.note
              ? `<details class="delivery-info"><summary aria-label="Zobrazit poznámku k rozvozu" title="Poznámka k rozvozu">i</summary><div class="delivery-info-panel"><button type="button" class="delivery-info-close" aria-label="Zavřít poznámku">×</button><span class="delivery-note-red">Poznámka: ${safe(zone.note)}</span></div></details>`
              : "";
            return `<div class="delivery-zone"><div class="delivery-area-buttons">${zone.names.map((name) => `<button type="button" class="delivery-area-button" data-area="${safe(name)}" data-price="${safe(zone.price)}" data-area-note="${safe(zone.note)}">${safe(name)}</button>`).join("")}</div>${info}<strong>${safe(zone.price)}</strong></div>`;
          })
          .join("");
        document.querySelectorAll(".delivery-area-button").forEach((button) =>
          button.addEventListener("click", () => {
            const note = button.dataset.areaNote
              ? ` ${button.dataset.areaNote}`
              : "";
            showToast(
              `Rozvoz do ${button.dataset.area}: ${button.dataset.price}.${note}`,
            );
          }),
        );

        document.querySelectorAll(".delivery-info-close").forEach((button) => {
          button.addEventListener("click", () => {
            const details = button.closest(".delivery-info");
            if (details) {
              details.open = false;
              details.querySelector("summary")?.focus();
            }
          });
        });
      }
      function renderHours() {
        const days = [
          "Pondělí",
          "Úterý",
          "Středa",
          "Čtvrtek",
          "Pátek",
          "Sobota",
          "Neděle",
        ];
        $("#hoursTable").innerHTML = days
          .map((d, i) => {
            const h = data.hours[i === 6 ? 0 : i + 1];
            return `<tr><td>${d}</td><td>${h ? `${h[0]}–${h[1]}` : "Zavřeno"}</td></tr>`;
          })
          .join("");
      }
      function updateStatus() {
        const now = new Date(),
          day = now.getDay(),
          h = data.hours[day],
          dot = $("#statusDot");
        let isOpen = false,
          closing = 0,
          nextText = "";
        if (h) {
          const [oh, om] = h[0].split(":").map(Number),
            [ch, cm] = h[1].split(":").map(Number),
            mins = now.getHours() * 60 + now.getMinutes(),
            start = oh * 60 + om,
            end = ch * 60 + cm;
          isOpen = mins >= start && mins < end;
          closing = end - mins;
          if (isOpen) {
            const lastOrder = end - 30,
              lastOrderText = `${String(Math.floor(lastOrder / 60)).padStart(2, "0")}:${String(lastOrder % 60).padStart(2, "0")}`;
            if (closing <= 30)
              nextText = "Kuchyně již dnes nepřijímá nové objednávky.";
            else if (closing <= 60)
              nextText = `Poslední možnost objednat pizzu je do ${lastOrderText}.`;
            else nextText = `Dnes otevřeno do ${h[1]}`;
          }
          else if (mins < start) nextText = `Otevíráme dnes v ${h[0]}`;
        }
        dot.classList.toggle("closed", !isOpen);
        $("#openStatus").textContent = isOpen ? "OTEVŘENO" : "ZAVŘENO";
        $("#openDetail").textContent = nextText || "Aktuální informace";
        $("#mobileOpenStatus").textContent = isOpen ? "Otevřeno" : "Zavřeno";
        const names = [
          "Pondělí",
          "Úterý",
          "Středa",
          "Čtvrtek",
          "Pátek",
          "Sobota",
          "Neděle",
        ];
        const keys = [1, 2, 3, 4, 5, 6, 0];
        $("#heroHours").innerHTML = keys
          .map((key, i) => {
            const hours = data.hours[key];
            return `<tr class="${key === day ? "today" : ""}"><td>${names[i]}</td><td>${hours ? hours[0] + "–" + hours[1] : "Zavřeno"}</td></tr>`;
          })
          .join("");
      }
      let PIZZA_INGREDIENTS = [];
      let PIZZA_MENU = [];
      async function loadPizzaMenuData() {
        try {
          const response = await fetch("data/pizza-menu.json");
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          const menuData = await response.json();
          if (!Array.isArray(menuData.ingredients) || !Array.isArray(menuData.pizzas))
            throw new Error("Neplatná struktura dat pizza menu.");
          PIZZA_INGREDIENTS = menuData.ingredients;
          PIZZA_MENU = menuData.pizzas.map((p) => ({
            ...p,
            icon: "🍕",
            chilli:
              p.ingredients.includes("feferonky") ||
              /chilli|feferonk/i.test(p.desc),
          }));
          initializePizzaMenu();
        } catch (error) {
          console.error("Pizza menu se nepodařilo načíst.", error);
          showToast("Pizza menu se nepodařilo načíst.");
        }
      }
      function initializePizzaMenu() {
      document.body.classList.remove("dark");
      localStorage.removeItem("triGracieTheme");
      const allergenBackdrop = $("#allergenBackdrop");
      const openAllergens = () => {
        allergenBackdrop.classList.add("show");
        document.body.style.overflow = "hidden";
        $("#allergenClose").focus();
      };
      const closeAllergens = () => {
        allergenBackdrop.classList.remove("show");
        document.body.style.overflow = "";
        $("#allergenOpen").focus();
      };
      $("#allergenOpen").addEventListener("click", openAllergens);
      $("#allergenClose").addEventListener("click", closeAllergens);
      allergenBackdrop.addEventListener("click", (e) => {
        if (e.target === allergenBackdrop) closeAllergens();
      });
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && allergenBackdrop.classList.contains("show"))
          closeAllergens();
      });
      const menuViewToggle = $("#menuViewToggle");
      const pizzaApp = $(".pizza-app");
      const pizzaModeChooser = $("#pizzaModeChooser");
      function applyMenuView(simple) {
        pizzaApp.classList.toggle("simple-menu", simple);
        pizzaApp.classList.remove("mode-choice");
        $("#pizzaListPanel").hidden = false;
        $("#pizza-editor").hidden = true;
        $("#pizza-editor").classList.remove("modal-open");
        document.body.style.overflow = "";
        menuViewToggle.setAttribute("aria-pressed", String(simple));
        document
          .querySelectorAll("#pizza-list .pizza-product")
          .forEach((card) => {
            card.setAttribute("tabindex", simple ? "-1" : "0");
            card
              .querySelectorAll("button")
              .forEach((control) =>
                control.setAttribute("tabindex", simple ? "-1" : "0"),
              );
          });
        window.cards();
        $("#menuSearch").value = "";
      }
      function showMenuChooser() {
        $("#pizza-editor").hidden = true;
        $("#pizza-editor").classList.remove("modal-open");
        document.body.style.overflow = "";
        pizzaApp.classList.remove("simple-menu");
        pizzaApp.classList.add("mode-choice");
        pizzaModeChooser.querySelector("button")?.focus();
      }
      document
        .querySelectorAll("[data-menu-mode]")
        .forEach((button) =>
          button.addEventListener("click", () =>
            applyMenuView(button.dataset.menuMode === "simple"),
          ),
        );
      menuViewToggle.addEventListener("click", () => {
        if (pizzaApp.classList.contains("mode-choice")) applyMenuView(true);
        else showMenuChooser();
      });
      showMenuChooser();
      $("#menuToggle").addEventListener("click", () => {
        const open = $("#navLinks").classList.toggle("open");
        $("#menuToggle").setAttribute("aria-expanded", open);
      });
      $("#navLinks").addEventListener("click", (e) => {
        if (e.target.closest("a")) {
          $("#navLinks").classList.remove("open");
          $("#menuToggle").setAttribute("aria-expanded", "false");
        }
      });
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
          document
            .querySelectorAll(".delivery-info[open]")
            .forEach((details) => {
              details.open = false;
            });
        }
      });
      /* Finální čistá implementace interaktivního menu */
      (function () {
        function movePizzaSelectionToPrice() {
          const editor = $("#pizza-editor"),
            price = editor?.querySelector(".pizza-price-display"),
            selection = editor?.querySelector(".pizza-details .pizza-selected");
          if (price && selection && !price.contains(selection)) {
            const addButton = price.querySelector(".pizza-add-btn");
            price.insertBefore(selection, addButton);
          }
        }
        const pizzaEditorObserver = new MutationObserver(
          movePizzaSelectionToPrice,
        );
        const pizzaEditorHost = $("#pizza-editor");
        if (pizzaEditorHost)
          pizzaEditorObserver.observe(pizzaEditorHost, {
            childList: true,
            subtree: true,
          });
        movePizzaSelectionToPrice();
        const ingredients = PIZZA_INGREDIENTS;
        let selected = null;
        let state = {
          removed: new Set(),
          added: new Set(),
          charged: new Set(),
          quantities: new Map(),
          surcharge: 0,
          box: true,
          base: null,
        };
        let cart = [];
        let editingCartIndex = null;
        let ingredientSearchQuery = "";
        function cartTotal() {
          return cart.reduce((sum, item) => sum + item.price * item.qty, 0);
        }
        function renderCart() {
          const el = $("#pizza-cart"),
            total = cartTotal();
          if (!cart.length) {
            el.innerHTML =
              '<p class="pizza-cart-empty">Objednávka je prázdná. Vyberte pizzu a přidejte ji sem.</p>';
            return;
          }
          el.innerHTML = `<div class="pizza-cart-head"><h3>Vaše objednávka (${cart.reduce((n, x) => n + x.qty, 0)})</h3><strong>Celkem ${total} Kč</strong></div>${cart.map((item, index) => `<div class="pizza-cart-item"><div class="pizza-cart-main"><button class="pizza-cart-edit" type="button" data-cart-edit="${index}" aria-label="Upravit pizzu č. ${item.number}" title="Upravit položku">✎</button><div><b>${item.qty}× Pizza č. ${item.number}${item.name ? ` – ${safe(item.name)}` : ""}</b><small>${item.details || "Standardní receptura"}</small></div></div><div class="pizza-cart-qty"><button type="button" data-cart-minus="${index}" aria-label="Ubrat jednu pizzu">−</button><b>${item.price} Kč</b><button type="button" data-cart-plus="${index}" aria-label="Přidat jednu pizzu">＋</button></div></div>`).join("")}<div class="pizza-cart-order"><span>Pro objednání zavolejte</span><a class="pizza-cart-phone" href="${phoneLink(data.phone)}">☎ ${safe(data.phone)}</a></div>`;
        }
        const ing = (id) => ingredients.find((x) => x.id === id);
        const pizza = (id) =>
          PIZZA_MENU.find((x) => String(x.number) === String(id));
        function norm(v) {
          return String(v || "")
            .toLocaleLowerCase("cs")
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "");
        }
        function cards() {
          const raw = $("#menuSearch").value.trim();
          const q = norm(raw);
          const range = raw.match(/(\d+)\s*(?:-|–|do)\s*(\d+)/i);
          const exact = raw.match(/^(\d+)\s*(?:kč|korun)?$/i);
          const max = raw.match(
            /^(?:do|max(?:imálně)?|nejvýše)\s*(\d+)\s*(?:kč|korun)?$/i,
          );
          const min = raw.match(
            /^(?:od|min(?:imálně)?|aspoň)\s*(\d+)\s*(?:kč|korun)?$/i,
          );
          const list = PIZZA_MENU.filter((p) => {
            if (range)
              return p.price >= Number(range[1]) && p.price <= Number(range[2]);
            if (exact) {
              const n = Number(exact[1]);
              return p.price === n || String(p.number) == String(n);
            }
            if (max) return p.price <= Number(max[1]);
            if (min) return p.price >= Number(min[1]);
            const names = p.ingredients
              .map((id) => ing(id)?.name || "")
              .join(" ");
            return norm(
              `${p.number} ${p.name} ${p.price} Kč ${p.desc || ""} ${names}`,
            ).includes(q);
          });
          const simple = $(".pizza-app").classList.contains("simple-menu");
          $("#pizza-list").innerHTML = list.length
            ? list
                .map((p) =>
                  p.unavailable
                    ? `<article class="pizza-product unavailable" aria-label="Pizza č. ${p.number} – aktuálně není v nabídce" aria-disabled="true"><div class="pizza-product-top"><span class="pizza-number">${p.number}</span></div><span class="pizza-unavailable-icon" aria-hidden="true">😢</span><h3>Aktuálně není v nabídce</h3></article>`
                    : `<article class="pizza-product" data-card="${p.number}"${simple ? ' tabindex="-1"' : ' tabindex="0"'}><div class="pizza-product-top"><span class="pizza-number">${p.number}</span><span class="pizza-size">${p.size ? "Ø " + p.size + " cm" : p.number === 40 ? "Ø 50 cm" : "Ø 45 cm"}</span><span class="pizza-price">${p.price} Kč</span></div>${p.number === 40 ? `<div class="pizza-contest-row"><span class="pizza-contest-label">Soutěž</span><span class="pizza-contest-info"${simple ? ' tabindex="-1"' : ' tabindex="0"'} aria-label="Podrobnosti soutěže pizzy č. 40">i<span class="pizza-contest-tooltip" role="tooltip">Pizza č. 40 – kdo ji sní sám za 40 minut, má ji zdarma. Soutěž platí pouze na provozovně pizzerie.</span></span></div>` : ""}${p.name ? `<h3>${safe(p.name)}${p.chilli ? ' <span aria-label="Pikantní – feferonky chilli" title="Feferonky / chilli">🌶️</span>' : ""}</h3>` : ""}<p class="pizza-short">${safe(
                        p.desc ||
                          p.ingredients
                            .map((id) => ing(id)?.name)
                            .filter(Boolean)
                            .join(", "),
                      )}</p>${simple ? "" : `<button class="pizza-edit-btn" data-open="${p.number}">Upravit pizzu</button>`}</article>`,
                )
                .join("")
            : '<div class="no-results">Žádnou pizzu jsme nenašli. Zkuste jiné hledání.</div>';
        }
        window.cards = cards;
        function originalBase(p) {
          return (
            p.ingredients.find((id) => {
              const a = ing(id);
              return a?.category === "Základ";
            }) || "tomatosauce"
          );
        }
        function baseFee(p) {
          return state.base && state.base !== originalBase(p) ? 15 : 0;
        }
        function ingredientQuantity(id, p) {
          if (state.quantities.has(id)) return state.quantities.get(id);
          if (state.removed.has(id)) return 0;
          if (state.added.has(id)) return 1;
          return p.ingredients.includes(id) ? 1 : 0;
        }
        function recalcSurcharge(p) {
          state.surcharge = 0;
          state.quantities.forEach((count, id) => {
            const a = ing(id);
            if (!a || a.category === "Základ") return;
            const included = p.ingredients.includes(id) ? 1 : 0;
            const extras = Math.max(0, count - included);
            state.surcharge += extras * a.price;
          });
          return state.surcharge;
        }
        function editor() {
          const p = pizza(selected),
            el = $("#pizza-editor");
          if (!p || p.unavailable) {
            el.hidden = true;
            return;
          }
          el.hidden = false;
          const base = state.base || originalBase(p);
          const uniqueActive = [
            ...p.ingredients.filter(
              (id) => id !== originalBase(p) && !state.removed.has(id),
            ),
            base,
            ...[...state.added].filter((id) => !p.ingredients.includes(id)),
          ];
          const active = [];
          uniqueActive.forEach((id) => {
            const count = ingredientQuantity(id, p);
            for (let i = 0; i < count; i++) active.push(id);
          });
          const allowed = ingredients
            .filter(
              (a) =>
                a.category !== "Základ" &&
                norm(a.name).includes(norm(ingredientSearchQuery)),
            )
            .map((a) => ({ ...a, name: `${a.name} · ${a.price} Kč` }));
          const current =
            p.price + state.surcharge + baseFee(p) + (state.box ? 20 : 0);
          const baseOptions = ["tomatosauce", "creambase"]
            .map((id) => {
              const a = ing(id);
              return `<button type="button" data-pizza-base="${id}" style="flex:1;padding:10px;border:1px solid ${base === id ? "#c59425" : "#e1e6ec"};border-radius:10px;background:${base === id ? "#fff4d3" : "#f8fafc"};color:#172f4d;font-weight:800">${a.icon} ${safe(a.name)} · ${id === originalBase(p) ? "v ceně" : "+15 Kč"}${base === id ? " ✓" : ""}</button>`;
            })
            .join("");
          el.innerHTML = `<div class="pizza-editor-grid"><div class="pizza-price-display" aria-label="Přehled původní a aktuální ceny"><span class="pizza-price-mark" aria-hidden="true">🍕</span><span>Aktuální cena</span><strong>${current} Kč</strong><div><span>Původní cena pizzy</span><b>${p.price} Kč</b></div><small>Cena se mění podle přidaných surovin, změny základu a krabice.</small><button class="pizza-add-btn" type="button" data-add-cart>${editingCartIndex === null ? "＋ Přidat tuto pizzu do objednávky" : "✓ Uložit změny objednávky"}</button></div><div class="pizza-details"><div class="pizza-modal-heading"><div><span class="eyebrow">Upravte podle chuti</span><h3>${safe(p.name)}${p.chilli ? ' <span aria-label="Pikantní – feferonky chilli" title="Feferonky / chilli">🌶️</span>' : ""}</h3></div><button class="pizza-modal-close" type="button" data-close-pizza aria-label="Zavřít úpravu pizzy">×</button></div><div style="color:#69788c;margin:-8px 0 14px">Pizza č. ${p.number}</div><div style="margin:0 0 14px"><h4 style="margin:0 0 8px;color:#172f4d;font-size:.9rem">Základ pizzy${baseFee(p) ? " · +15 Kč" : ""}</h4><div style="display:flex;gap:8px">${baseOptions}</div></div><div class="pizza-selected"><h4>Na vaší pizze je</h4>${
            active.length
              ? `<ul class="pizza-selected-list">${active
                  .map((id, index) => {
                    if (active.indexOf(id) !== index) return "";
                    const a = ing(id);
                    if (!a) return "";
                    const removable = id !== originalBase(p) && id !== base;
                    const count = active.filter(
                      (activeId) => activeId === id,
                    ).length;
                    const quantity = count > 1 ? ` ×${count}` : "";
                    if (removable)
                      return `<li class="extra"><button type="button" data-remove-ingredient="${id}" aria-label="Odebrat jednu porci suroviny ${safe(a.name)}" title="Odebrat jednu porci" style="border:0;background:transparent;color:inherit;font:inherit;font-weight:700;cursor:pointer;padding:0">${a.icon} ${safe(a.name)}${quantity} <span aria-hidden="true">−</span></button></li>`;
                    return `<li class="${id === base ? "extra" : ""}">${a.icon} ${safe(a.name)}${quantity}${baseFee(p) && id === base ? " · +15 Kč" : ""}</li>`;
                  })
                  .join("")}</ul>`
              : '<span class="pizza-selected-empty">Zatím bez surovin.</span>'
          }${state.box ? '<ul class="pizza-selected-list" style="margin-top:7px"><li class="extra">📦 Krabice · +20 Kč</li></ul>' : ""}</div><label class="ingredient-search" for="ingredientMenuSearch"><span aria-hidden="true">🔍</span><input id="ingredientMenuSearch" type="search" value="${safe(ingredientSearchQuery)}" placeholder="Hledat surovinu..." aria-label="Hledat surovinu" autocomplete="off"></label><div class="ingredient-list">${allowed.length ? allowed.map((a) => { const count = ingredientQuantity(a.id, p); return `<div class="ingredient-row ${count > 0 ? "is-included" : ""}"><span>${a.icon} ${safe(a.name)}</span><div class="ingredient-controls"><button type="button" data-remove-ingredient="${a.id}" aria-label="Odebrat jednu porci suroviny ${safe(a.name)}" ${count <= 0 ? "disabled" : ""}>−</button><span class="ingredient-count" aria-label="Počet porcí: ${count}">${count}</span><button type="button" data-ingredient="${a.id}" aria-label="Přidat jednu porci suroviny ${safe(a.name)}">＋</button></div></div>`; }).join("") : '<div class="ingredient-no-results">Tuto surovinu jsme nenašli.</div>'}</div><label class="pizza-box"><input id="pizzaBox" type="checkbox" ${state.box ? "checked" : ""}> Chci pizzu do krabice <span>+20 Kč</span></label><p class="pizza-price-note">Odebrání suroviny cenu nesnižuje. Přepnutí základu stojí 15 Kč.</p></div></div>`;
        }
        function open(id) {
          if ($(".pizza-app").classList.contains("simple-menu")) return;
          const p = pizza(id);
          if (!p || p.unavailable) return;
          selected = p.number;
          editingCartIndex = null;
          ingredientSearchQuery = "";
          extraSearchQuery = "";
          const quantities = new Map();
          p.ingredients.forEach((id) => {
            if (ing(id)?.category !== "Základ") quantities.set(id, 1);
          });
          state = {
            removed: new Set(),
            added: new Set(),
            charged: new Set(),
            quantities,
            surcharge: 0,
            box: true,
            base: originalBase(p),
          };
          recalcSurcharge(p);
          editor();
          $("#pizza-editor").classList.add("modal-open");
          document.body.style.overflow = "hidden";
          $("#pizza-editor [data-close-pizza]").focus();
        }
        function openCartEdit(index) {
          const item = cart[index];
          if (!item) return;
          const p = pizza(item.number);
          if (!p || p.unavailable) return;
          selected = p.number;
          editingCartIndex = index;
          ingredientSearchQuery = "";
          extraSearchQuery = "";
          const removed = new Set(item.removed || []);
          const added = new Set(item.added || []);
          const charged = new Set(item.charged || item.added || []);
          const quantities = item.quantities
            ? new Map(Object.entries(item.quantities))
            : new Map();
          p.ingredients.forEach((id) => {
            if (
              !quantities.has(id) &&
              !removed.has(id) &&
              ing(id)?.category !== "Základ"
            )
              quantities.set(id, 1);
          });
          added.forEach((id) => {
            if (!quantities.has(id)) quantities.set(id, 1);
          });
          const savedBase = item.base || originalBase(p);
          state = {
            removed,
            added,
            charged,
            quantities,
            surcharge: 0,
            box: item.box !== false,
            base: savedBase,
          };
          recalcSurcharge(p);
          editor();
          $("#pizza-editor").classList.add("modal-open");
          document.body.style.overflow = "hidden";
          $("#pizza-editor [data-close-pizza]").focus();
        }
        function close() {
          const el = $("#pizza-editor");
          el.classList.remove("modal-open");
          el.hidden = true;
          document.body.style.overflow = "";
          editingCartIndex = null;
        }
        function addIngredient(id) {
          const p = pizza(selected);
          const a = ing(id);
          if (!a || !p) return;
          const count = ingredientQuantity(id, p);
          state.quantities.set(id, count + 1);
          if (p.ingredients.includes(id)) state.removed.delete(id);
          else state.added.add(id);
          recalcSurcharge(p);
          editor();
        }
        function removeIngredient(id) {
          const p = pizza(selected);
          const a = ing(id);
          if (!a || !p) return;
          const count = ingredientQuantity(id, p);
          if (count <= 0) return;
          if (count === 1) {
            state.quantities.set(id, 0);
            if (p.ingredients.includes(id)) state.removed.add(id);
            else state.added.delete(id);
          } else state.quantities.set(id, count - 1);
          recalcSurcharge(p);
          editor();
        }

        $("#menuSearch").addEventListener("input", cards);
        $("#pizza-editor").addEventListener("input", (e) => {
          if (e.target.id === "ingredientMenuSearch") {
            ingredientSearchQuery = e.target.value;
            editor();
            const search = $("#ingredientMenuSearch");
            if (search) {
              search.focus();
              search.setSelectionRange(
                search.value.length,
                search.value.length,
              );
            }
          }
        });
        $("#pizza-list").addEventListener("click", (e) => {
          const b = e.target.closest("[data-open],[data-card]");
          if (b) {
            const id = b.dataset.open || b.dataset.card;
            const editorOpen =
              $("#pizza-editor").classList.contains("modal-open");
            if (editorOpen && String(selected) === String(id)) {
              close();
            } else {
              open(id);
            }
          }
        });
        $("#pizza-list").addEventListener("keydown", (e) => {
          if (e.key === "Enter") {
            const c = e.target.closest("[data-card]");
            if (c) {
              const id = c.dataset.card;
              const editorOpen =
                $("#pizza-editor").classList.contains("modal-open");
              if (editorOpen && String(selected) === String(id)) {
                close();
              } else {
                open(id);
              }
            }
          }
        });
        $("#pizza-editor").addEventListener("click", (e) => {
          if (
            e.target === $("#pizza-editor") ||
            e.target.closest("[data-close-pizza]")
          ) {
            close();
            return;
          }
          const baseButton = e.target.closest("[data-pizza-base]");
          if (baseButton) {
            const p = pizza(selected);
            if (p) {
              state.base = baseButton.dataset.pizzaBase;
              editor();
            }
            return;
          }
          const removeButton = e.target.closest("[data-remove-ingredient]");
          if (removeButton) {
            removeIngredient(removeButton.dataset.removeIngredient);
            return;
          }
          const ingredient = e.target.closest("[data-ingredient]");
          if (ingredient) {
            addIngredient(ingredient.dataset.ingredient);
            return;
          }
          if (e.target.closest("[data-add-cart]")) {
            const p = pizza(selected);
            if (!p) return;
            const active = [];
            p.ingredients.forEach((id) => {
              if (!state.removed.has(id)) {
                const count = ingredientQuantity(id, p);
                for (let i = 0; i < count; i++) active.push(id);
              }
            });
            state.added.forEach((id) => {
              if (!p.ingredients.includes(id)) {
                const count = ingredientQuantity(id, p);
                for (let i = 0; i < count; i++) active.push(id);
              }
            });
            const price =
              p.price + state.surcharge + baseFee(p) + (state.box ? 20 : 0);
            const baseName = ing(state.base || originalBase(p))?.name || "";
            const details = (
              [
                baseName,
                ...active
                  .filter(
                    (id) =>
                      id !== originalBase(p) &&
                      id !== (state.base || originalBase(p)),
                  )
                  .map((id) => ing(id)?.name)
                  .filter(Boolean),
              ].join(", ") + (state.box ? " · krabice" : "")
            ).slice(0, 180);
            const updated = {
              number: p.number,
              name: p.name,
              price,
              details,
              removed: [...state.removed],
              added: [...state.added],
              charged: [...state.charged],
              quantities: Object.fromEntries(state.quantities),
              box: state.box,
              base: state.base || originalBase(p),
              baseChanged: baseFee(p) > 0,
            };
            if (editingCartIndex !== null) {
              const old = cart[editingCartIndex];
              cart[editingCartIndex] = { ...updated, qty: old.qty };
              showToast("Úprava pizzy byla uložená");
            } else {
              const existing = cart.find(
                (x) =>
                  x.number === p.number &&
                  x.details === details &&
                  x.price === price,
              );
              if (existing) existing.qty++;
              else cart.push({ ...updated, qty: 1 });
            }
            renderCart();
            close();
          }
        });
        $("#pizza-cart").addEventListener("click", (e) => {
          const edit = e.target.closest("[data-cart-edit]"),
            plus = e.target.closest("[data-cart-plus]"),
            minus = e.target.closest("[data-cart-minus]");
          if (edit) {
            openCartEdit(Number(edit.dataset.cartEdit));
            return;
          }
          if (plus) {
            cart[Number(plus.dataset.cartPlus)].qty++;
            renderCart();
          }
          if (minus) {
            const i = Number(minus.dataset.cartMinus);
            cart[i].qty--;
            if (cart[i].qty <= 0) cart.splice(i, 1);
            renderCart();
          }
        });
        $("#pizza-editor").addEventListener("change", (e) => {
          if (e.target.id === "pizzaBox") {
            state.box = e.target.checked;
            editor();
          }
        });
        document.addEventListener("keydown", (e) => {
          if (
            e.key === "Escape" &&
            $("#pizza-editor").classList.contains("modal-open")
          )
            close();
        });
        cards();
        renderCart();
      })();
      }

      loadPizzaMenuData();
      const cookieConsentKey = "triGracieCookieConsentV1",
        cookieBanner = $("#cookieBanner"),
        cookieSettings = $("#cookieSettings");
      let savedCookieConsent = null;
      try {
        const storedConsent = localStorage.getItem(cookieConsentKey);
        if (storedConsent) savedCookieConsent = JSON.parse(storedConsent);
      } catch (error) {
        console.error("Nastavení cookies se nepodařilo načíst.", error);
        showToast("Nastavení cookies se nepodařilo načíst. Zvolte prosím volbu znovu.");
      }
      if (
        savedCookieConsent &&
        typeof savedCookieConsent.analytics === "boolean" &&
        typeof savedCookieConsent.advertising === "boolean"
      ) {
        $("#analyticsConsent").checked = savedCookieConsent.analytics;
        $("#advertisingConsent").checked = savedCookieConsent.advertising;
      } else {
        cookieBanner.hidden = false;
      }
      function openCookieSettings() {
        cookieBanner.hidden = false;
        cookieSettings.hidden = false;
        $("#cookieSave").hidden = false;
        if (!savedCookieConsent) {
          $("#analyticsConsent").checked = false;
          $("#advertisingConsent").checked = false;
        }
        $("#cookieConfigure").focus();
      }
      function saveCookieConsent(analytics, advertising) {
        const choice = {
          necessary: true,
          analytics,
          advertising,
          savedAt: new Date().toISOString(),
        };
        try {
          localStorage.setItem(cookieConsentKey, JSON.stringify(choice));
        } catch (error) {
          console.error("Nastavení cookies se nepodařilo uložit.", error);
          showToast("Nastavení cookies se nepodařilo uložit. Zkuste to prosím znovu.");
          return;
        }
        savedCookieConsent = choice;
        cookieBanner.hidden = true;
        cookieSettings.hidden = true;
        $("#cookieSave").hidden = true;
      }
      $("#cookieConfigure").addEventListener("click", openCookieSettings);
      $("#cookieSettingsButton").addEventListener("click", openCookieSettings);
      $("#cookieReject").addEventListener("click", () =>
        saveCookieConsent(false, false),
      );
      $("#cookieAcceptAll").addEventListener("click", () =>
        saveCookieConsent(true, true),
      );
      $("#cookieSave").addEventListener("click", () =>
        saveCookieConsent(
          $("#analyticsConsent").checked,
          $("#advertisingConsent").checked,
        ),
      );
      $("#loadGoogleMap").addEventListener("click", () => {
        const map = $("#googleMap");
        map.src = map.dataset.src;
        map.hidden = false;
        $("#mapConsentBox").hidden = true;
      });

      $("#year").textContent = new Date().getFullYear();
      renderDetails();
      renderReviews();
      renderAreas();
      renderHours();
      updateStatus();
      setInterval(updateStatus, 30000);
    
