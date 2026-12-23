/* Aurelia Grand Hotel & Spa — Interactive Application Logic */

(() => {
  "use strict";

  const DATA = window.HOTEL_DATA;
  const STORAGE_KEYS = {
    users: "aurelia_users_v1",
    currentUser: "aurelia_current_user_v1",
    bookings: "aurelia_bookings_v1",
    inquiries: "aurelia_inquiries_v1",
    newsletter: "aurelia_newsletter_v1"
  };

  /* --------------------------------------------------------------------------
     Utilities
     -------------------------------------------------------------------------- */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  const escapeHtml = (value) =>
    String(value ?? "").replace(/[&<>"']/g, (ch) => {
      const map = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      };
      return map[ch];
    });

  const formatMoney = (amount) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0
    }).format(amount);

  const toISODate = (date) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  };

  const addDays = (base, days) => {
    const d = new Date(base.getTime());
    d.setDate(d.getDate() + days);
    return d;
  };

  const diffNights = (checkinStr, checkoutStr) => {
    if (!checkinStr || !checkoutStr) return 0;
    const start = new Date(`${checkinStr}T00:00:00`);
    const end = new Date(`${checkoutStr}T00:00:00`);
    const diff = Math.round((end - start) / 86400000);
    return diff > 0 ? diff : 0;
  };

  const formatDisplayDate = (iso) => {
    if (!iso) return "";
    const d = new Date(`${iso}T00:00:00`);
    return d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric"
    });
  };

  // Safe localStorage helpers
  const readStore = (key, fallback) => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  };

  const writeStore = (key, value) => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Storage quota or privacy mode fallback
    }
  };

  // Lightweight non-reversible demo hash (not for production server auth)
  const demoHash = (str) => {
    let h = 2166136261;
    const salt = `aurelia::${str}`;
    for (let i = 0; i < salt.length; i += 1) {
      h ^= salt.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return `ag_${(h >>> 0).toString(16)}`;
  };

  const generateRef = (prefix) => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let out = "";
    for (let i = 0; i < 6; i += 1) {
      out += chars[Math.floor(Math.random() * chars.length)];
    }
    return `${prefix}-${out}`;
  };

  /* --------------------------------------------------------------------------
     Application State
     -------------------------------------------------------------------------- */
  const today = new Date();
  const defaultCheckin = toISODate(addDays(today, 3));
  const defaultCheckout = toISODate(addDays(today, 6));

  const state = {
    roomFilter: "all",
    galleryFilter: "all",
    activeDates: {
      checkin: defaultCheckin,
      checkout: defaultCheckout,
      guests: 2,
      rooms: 1,
      filtered: false
    },
    activePromo: "",
    currentLightboxIndex: 0,
    visibleGallery: [...DATA.gallery],
    currentUser: readStore(STORAGE_KEYS.currentUser, null),
    bookings: readStore(STORAGE_KEYS.bookings, []),
    inquiries: readStore(STORAGE_KEYS.inquiries, [])
  };

  /* --------------------------------------------------------------------------
     Toast Notifications
     -------------------------------------------------------------------------- */
  const toastRegion = $("#toast-region");
  const showToast = (message, isError = false) => {
    const toast = document.createElement("div");
    toast.className = `toast${isError ? " is-error" : ""}`;
    toast.textContent = message;
    toastRegion.append(toast);
    setTimeout(() => {
      toast.remove();
    }, 4200);
  };

  /* --------------------------------------------------------------------------
     Dialog Helpers & Modern Web Guidance Fallbacks
     -------------------------------------------------------------------------- */
  const allDialogs = $$("dialog");

  const openModal = (dialog) => {
    if (!dialog || dialog.open) return;
    dialog.showModal();
  };

  const closeModal = (dialog) => {
    if (!dialog || !dialog.open) return;
    dialog.close();
  };

  // Clear returnValue on close to avoid stale values across opens
  allDialogs.forEach((dialog) => {
    dialog.addEventListener("close", () => {
      dialog.returnValue = "";
    });
  });

  // Explicit close buttons (progressive enhancement beyond command="close")
  $$("[data-close-dialog]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const dialog = btn.closest("dialog");
      closeModal(dialog);
    });
  });

  // Light-dismiss fallback for browsers without HTMLDialogElement.prototype.closedBy
  if (!("closedBy" in HTMLDialogElement.prototype)) {
    const isOutside = (e, dialog) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };

    allDialogs
      .filter((d) => d.getAttribute("closedby") === "any")
      .forEach((dialog) => {
        let pressedOutside = false;
        dialog.addEventListener("pointerdown", (e) => {
          pressedOutside = isOutside(e, dialog);
        });
        dialog.addEventListener("pointerup", (e) => {
          if (pressedOutside && isOutside(e, dialog)) {
            dialog.close();
          }
          pressedOutside = false;
        });
      });
  }

  /* --------------------------------------------------------------------------
     Post-Interaction Validation & ARIA Synchronization
     -------------------------------------------------------------------------- */
  const linkError = (el, shown) => {
    const errorId = el.dataset.error;
    if (!errorId) return;
    const ids = (el.getAttribute("aria-describedby") || "")
      .split(/\s+/)
      .filter((id) => id && id !== errorId);
    if (shown) ids.push(errorId);
    if (ids.length) el.setAttribute("aria-describedby", ids.join(" "));
    else el.removeAttribute("aria-describedby");
  };

  const announcer = document.createElement("div");
  announcer.setAttribute("aria-live", "polite");
  announcer.classList.add("visually-hidden");
  document.body.append(announcer);

  let announceTimer;
  let announcedField;

  const spokenText = (node) => {
    const copy = node.cloneNode(true);
    copy.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
    copy.querySelectorAll('[role="img"][aria-label]').forEach((n) => {
      n.replaceWith(`${n.getAttribute("aria-label")}: `);
    });
    return copy.textContent.replace(/\s+/g, " ").trim();
  };

  const announceError = (el) => {
    const error = el.dataset.error ? document.getElementById(el.dataset.error) : null;
    if (!error) return;
    const label = el.labels?.[0] ? `${spokenText(el.labels[0])}: ` : "";
    clearTimeout(announceTimer);
    announcer.textContent = "";
    announcedField = el;
    announceTimer = setTimeout(() => {
      announcer.textContent = label + spokenText(error);
    }, 500);
  };

  const supportsUserInvalid = (() => {
    try {
      return CSS.supports("selector(:user-invalid)");
    } catch {
      return false;
    }
  })();

  const dirtyMap = new WeakMap();
  const flagged = new WeakSet();
  const announced = new WeakSet();
  const submitFlagged = new WeakSet();

  const syncAria = (el, announce = false) => {
    if (!el || !el.matches?.("input, select, textarea")) return;

    let invalid = false;
    if (submitFlagged.has(el)) {
      invalid = !el.validity.valid;
      if (!invalid) submitFlagged.delete(el);
    } else if (supportsUserInvalid) {
      invalid = el.matches(":user-invalid");
    } else {
      const stateEntry = dirtyMap.get(el);
      if (stateEntry && stateEntry.hasBlurred && stateEntry.hasInteracted) {
        invalid = !el.validity.valid;
      }
    }

    el.classList.toggle("user-invalid-fallback", invalid);

    if (invalid) {
      if (announce && !announced.has(el)) {
        announceError(el);
        announced.add(el);
      }
      el.setAttribute("aria-invalid", "true");
      linkError(el, true);
      flagged.add(el);
    } else if (flagged.has(el) || el.getAttribute("aria-invalid") !== "true") {
      el.setAttribute("aria-invalid", "false");
      linkError(el, false);
      flagged.delete(el);
      announced.delete(el);
      if (announcedField === el) {
        clearTimeout(announceTimer);
        announcer.textContent = "";
      }
    }
  };

  const validateForm = (form) => {
    if (form.checkValidity()) return true;
    const controls = [...form.querySelectorAll("input, select, textarea")];
    let firstInvalid = null;
    controls.forEach((el) => {
      if (!el.validity.valid) {
        if (!firstInvalid) firstInvalid = el;
        submitFlagged.add(el);
        announced.add(el);
        syncAria(el);
      }
    });
    firstInvalid?.focus();
    return false;
  };

  $$("input, select, textarea").forEach((el) => syncAria(el));

  document.addEventListener(
    "blur",
    (e) => {
      const el = e.target;
      if (el.matches?.("input, select, textarea")) {
        const entry = dirtyMap.get(el) || { hasInteracted: false, hasBlurred: false };
        entry.hasBlurred = true;
        dirtyMap.set(el, entry);
        syncAria(el, true);
      }
    },
    true
  );

  document.addEventListener("input", (e) => {
    const el = e.target;
    if (el.matches?.("input, select, textarea")) {
      const entry = dirtyMap.get(el) || { hasInteracted: false, hasBlurred: false };
      entry.hasInteracted = true;
      dirtyMap.set(el, entry);
      if (el.hasAttribute("aria-invalid")) syncAria(el);
    }
  });

  document.addEventListener(
    "change",
    (e) => {
      const el = e.target;
      if (el.matches?.("input, select, textarea")) {
        const entry = dirtyMap.get(el) || { hasInteracted: false, hasBlurred: false };
        entry.hasInteracted = true;
        entry.hasBlurred = true;
        dirtyMap.set(el, entry);
        syncAria(el, true);
      }
    },
    true
  );

  document.addEventListener(
    "invalid",
    (e) => {
      const el = e.target;
      dirtyMap.set(el, { hasInteracted: true, hasBlurred: true });
      announced.add(el);
      if (!supportsUserInvalid) {
        el.classList.add("user-invalid-fallback");
      }
      syncAria(el);
    },
    true
  );

  document.addEventListener(
    "reset",
    (e) => {
      const form = e.target;
      setTimeout(() => {
        [...(form.elements || [])].forEach((el) => {
          dirtyMap.delete(el);
          submitFlagged.delete(el);
          el.classList.remove("user-invalid-fallback");
          syncAria(el);
        });
      });
    },
    true
  );

  /* --------------------------------------------------------------------------
     Header, Announcement & Mobile Drawer
     -------------------------------------------------------------------------- */
  const header = $("#site-header");
  const updateHeaderScroll = () => {
    header.classList.toggle("is-scrolled", window.scrollY > 12);
  };
  window.addEventListener("scroll", updateHeaderScroll, { passive: true });
  updateHeaderScroll();

  $("#dismiss-announcement").addEventListener("click", () => {
    $(".announcement-bar").hidden = true;
  });

  const navDrawer = $("#nav-drawer");
  $("#open-nav-drawer").addEventListener("click", () => openModal(navDrawer));
  $$("[data-drawer-link]").forEach((link) => {
    link.addEventListener("click", () => closeModal(navDrawer));
  });

  /* --------------------------------------------------------------------------
     Auth UI Sync (Header & Drawer)
     -------------------------------------------------------------------------- */
  const headerAuthBtn = $("#header-auth-btn");
  const headerAuthLabel = $("#header-auth-label");
  const drawerAuthBtn = $("#drawer-auth-btn");

  const syncAuthUI = () => {
    if (state.currentUser) {
      const firstName = state.currentUser.fullName.split(" ")[0];
      headerAuthLabel.textContent = firstName;
      headerAuthBtn.title = "Open Guest Profile & Reservations";
      drawerAuthBtn.textContent = `My Portal (${firstName})`;
    } else {
      headerAuthLabel.textContent = "Register";
      headerAuthBtn.title = "Guest Registration & Sign In";
      drawerAuthBtn.textContent = "Guest Registration";
    }
  };

  /* --------------------------------------------------------------------------
     Render Rooms, Offers & Gallery
     -------------------------------------------------------------------------- */
  const roomsGrid = $("#rooms-grid");
  const stayBanner = $("#stay-summary-banner");
  const stayBannerText = $("#stay-summary-text");

  const renderRooms = () => {
    const nights = diffNights(state.activeDates.checkin, state.activeDates.checkout);
    const minGuests = state.activeDates.filtered ? Number(state.activeDates.guests) : 0;

    const filtered = DATA.rooms.filter((room) => {
      const matchCat = state.roomFilter === "all" || room.category === state.roomFilter;
      const matchGuests = !minGuests || room.guests >= Math.min(minGuests, 4);
      return matchCat && matchGuests;
    });

    if (state.activeDates.filtered && nights > 0) {
      stayBanner.hidden = false;
      stayBannerText.textContent = `Showing ${filtered.length} suite${filtered.length === 1 ? "" : "s"} for ${formatDisplayDate(
        state.activeDates.checkin
      )} – ${formatDisplayDate(state.activeDates.checkout)} (${nights} night${nights === 1 ? "" : "s"}, ${state.activeDates.guests} guest${state.activeDates.guests > 1 ? "s" : ""}).`;
    } else {
      stayBanner.hidden = true;
    }

    if (!filtered.length) {
      roomsGrid.innerHTML = `<div class="empty-state">No rooms match this filter right now. Try selecting <strong>All</strong> or resetting your dates.</div>`;
      return;
    }

    const memberDiscount = state.currentUser ? 0.1 : 0;

    roomsGrid.innerHTML = filtered
      .map((room) => {
        const nightly = Math.round(room.price * (1 - memberDiscount));
        const totalHint =
          state.activeDates.filtered && nights > 0
            ? `${formatMoney(nightly * nights * state.activeDates.rooms)} for ${nights} night${nights === 1 ? "" : "s"}`
            : memberDiscount
              ? `Member rate (was ${formatMoney(room.price)})`
              : "per night · incl. breakfast";

        return `
          <article class="room-card">
            <div class="room-card-media">
              <img src="${escapeHtml(room.image)}" alt="${escapeHtml(room.name)}" loading="lazy" width="800" height="600" />
              <span class="room-badge">${escapeHtml(room.badge)}</span>
            </div>
            <div class="room-card-body">
              <h3>${escapeHtml(room.name)}</h3>
              <p class="room-meta">${escapeHtml(room.size)} · Up to ${room.guests} guests · ${escapeHtml(room.view)}</p>
              <p class="room-desc">${escapeHtml(room.shortDesc)}</p>
              <ul class="room-amenities-mini">
                ${room.miniAmenities.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}
              </ul>
              <div class="room-card-footer">
                <div class="room-price-block">
                  <span class="room-price">${formatMoney(nightly)}</span>
                  <span class="room-price-unit">${escapeHtml(totalHint)}</span>
                </div>
                <div class="room-card-actions">
                  <button type="button" class="btn btn-outline btn-sm" data-view-room="${escapeHtml(room.id)}">Details</button>
                  <button type="button" class="btn btn-primary btn-sm" data-book-room="${escapeHtml(room.id)}">Book</button>
                </div>
              </div>
            </div>
          </article>
        `;
      })
      .join("");
  };

  const renderOffers = () => {
    const offersGrid = $("#offers-grid");
    offersGrid.innerHTML = DATA.offers
      .map(
        (offer) => `
          <article class="offer-card">
            <span class="offer-tag">${escapeHtml(offer.tag)}</span>
            <h3>${escapeHtml(offer.title)}</h3>
            <p>${escapeHtml(offer.desc)}</p>
            <div class="offer-footer">
              <span class="offer-code">${escapeHtml(offer.code)}</span>
              <button type="button" class="btn btn-primary btn-sm" data-apply-promo="${escapeHtml(offer.code)}">
                Apply Offer
              </button>
            </div>
          </article>
        `
      )
      .join("");
  };

  const renderGallery = () => {
    const grid = $("#gallery-grid");
    state.visibleGallery = DATA.gallery.filter(
      (item) => state.galleryFilter === "all" || item.category === state.galleryFilter
    );

    grid.innerHTML = state.visibleGallery
      .map(
        (item, idx) => `
          <button type="button" class="gallery-tile" data-gallery-index="${idx}" aria-label="View photo: ${escapeHtml(item.title)}">
            <img src="${escapeHtml(item.src)}" alt="${escapeHtml(item.title)}" loading="lazy" width="800" height="600" />
            <span class="gallery-caption">${escapeHtml(item.title)}</span>
          </button>
        `
      )
      .join("");
  };

  // Room filter buttons
  $$("[data-room-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.roomFilter = btn.dataset.roomFilter;
      $$("[data-room-filter]").forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", String(active));
      });
      renderRooms();
    });
  });

  // Gallery filter buttons
  $$("[data-gallery-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.galleryFilter = btn.dataset.galleryFilter;
      $$("[data-gallery-filter]").forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", String(active));
      });
      renderGallery();
    });
  });

  /* --------------------------------------------------------------------------
     Quick Availability Bar
     -------------------------------------------------------------------------- */
  const availCheckin = $("#avail-checkin");
  const availCheckout = $("#avail-checkout");
  const availFeedback = $("#avail-feedback");
  const todayISO = toISODate(today);

  availCheckin.min = todayISO;
  availCheckin.value = defaultCheckin;
  availCheckout.min = toISODate(addDays(today, 1));
  availCheckout.value = defaultCheckout;

  availCheckin.addEventListener("change", () => {
    if (availCheckin.value) {
      const nextDay = toISODate(addDays(new Date(`${availCheckin.value}T00:00:00`), 1));
      availCheckout.min = nextDay;
      if (availCheckout.value <= availCheckin.value) {
        availCheckout.value = nextDay;
      }
    }
  });

  $("#availability-form").addEventListener("submit", (e) => {
    e.preventDefault();
    availFeedback.textContent = "";
    const nights = diffNights(availCheckin.value, availCheckout.value);
    if (nights <= 0) {
      availFeedback.textContent = "Please choose a check-out date after your check-in date.";
      availCheckout.focus();
      return;
    }

    state.activeDates = {
      checkin: availCheckin.value,
      checkout: availCheckout.value,
      guests: Number($("#avail-guests").value),
      rooms: Number($("#avail-rooms").value),
      filtered: true
    };
    renderRooms();
    $("#rooms").scrollIntoView({ behavior: "smooth" });
    showToast(`Availability updated for ${nights} night${nights === 1 ? "" : "s"}.`);
  });

  $("#clear-stay-filter").addEventListener("click", () => {
    state.activeDates.filtered = false;
    state.roomFilter = "all";
    $$("[data-room-filter]").forEach((b) => {
      const active = b.dataset.roomFilter === "all";
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-pressed", String(active));
    });
    renderRooms();
  });

  /* --------------------------------------------------------------------------
     Customer Registration & Sign-In Modal
     -------------------------------------------------------------------------- */
  const authDialog = $("#auth-dialog");
  const authTitle = $("#auth-dialog-title");
  const tabRegister = $("#tab-register");
  const tabSignin = $("#tab-signin");
  const panelRegister = $("#panel-register");
  const panelSignin = $("#panel-signin");

  const setAuthTab = (tab) => {
    const isRegister = tab === "register";
    tabRegister.classList.toggle("is-active", isRegister);
    tabRegister.setAttribute("aria-selected", String(isRegister));
    tabSignin.classList.toggle("is-active", !isRegister);
    tabSignin.setAttribute("aria-selected", String(!isRegister));
    panelRegister.hidden = !isRegister;
    panelSignin.hidden = isRegister;
    authTitle.textContent = isRegister ? "Guest Registration" : "Member Sign In";
  };

  tabRegister.addEventListener("click", () => {
    setAuthTab("register");
    $("#reg-name").focus();
  });

  tabSignin.addEventListener("click", () => {
    setAuthTab("signin");
    $("#signin-email").focus();
  });

  const openAuthModal = (tab = "register") => {
    setAuthTab(tab);
    $("#register-status").textContent = "";
    $("#signin-status").textContent = "";
    openModal(authDialog);
  };

  $$("[data-open-auth]").forEach((btn) => {
    btn.addEventListener("click", () => {
      openAuthModal(btn.dataset.openAuth || "register");
    });
  });

  headerAuthBtn.addEventListener("click", () => {
    if (state.currentUser) openPortal();
    else openAuthModal("register");
  });

  drawerAuthBtn.addEventListener("click", () => {
    closeModal(navDrawer);
    if (state.currentUser) openPortal();
    else openAuthModal("register");
  });

  // Password show/hide toggles
  $$("[data-toggle-password]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const input = document.getElementById(btn.dataset.togglePassword);
      const isHidden = input.type === "password";
      input.type = isHidden ? "text" : "password";
      btn.setAttribute("aria-pressed", String(isHidden));
      btn.setAttribute("aria-label", isHidden ? "Hide password" : "Show password");
      btn.textContent = isHidden ? "Hide" : "Show";
    });
  });

  // Live password strength indicator
  const regPassword = $("#reg-password");
  const pwBar = $("#pw-strength-bar");
  const pwLabel = $("#pw-strength-label");

  regPassword.addEventListener("input", () => {
    const val = regPassword.value;
    let score = 0;
    if (val.length >= 8) score += 1;
    if (/[a-z]/.test(val) && /[A-Z]/.test(val)) score += 1;
    if (/\d/.test(val)) score += 1;
    if (/[\W_]/.test(val)) score += 1;

    const labels = ["", "Weak", "Fair", "Strong", "Excellent"];
    const colors = ["transparent", "#b3261e", "#c97a16", "#2f7d4d", "#1f6b43"];
    pwBar.style.width = `${score * 25}%`;
    pwBar.style.backgroundColor = colors[score];
    pwLabel.textContent = val ? `Strength: ${labels[score]}` : "";
  });

  // Handle Customer Registration Submit
  const registerForm = $("#register-form");
  registerForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const status = $("#register-status");
    status.textContent = "";
    status.classList.remove("is-error");

    if (!validateForm(registerForm)) return;

    const data = new FormData(registerForm);
    const email = String(data.get("email")).trim().toLowerCase();
    const users = readStore(STORAGE_KEYS.users, []);

    if (users.some((u) => u.email === email)) {
      status.classList.add("is-error");
      status.textContent = "An account with this email already exists. Please sign in instead.";
      return;
    }

    const newUser = {
      id: generateRef("MEM"),
      fullName: String(data.get("fullName")).trim(),
      phone: String(data.get("phone")).trim(),
      email,
      country: String(data.get("country") || "").trim() || "Not specified",
      idType: String(data.get("idType") || "Passport"),
      preference: String(data.get("preference") || "High floor, quiet corner"),
      passwordHash: demoHash(String(data.get("password"))),
      tier: "Silver Circle",
      points: 500,
      registeredAt: new Date().toISOString()
    };

    users.push(newUser);
    writeStore(STORAGE_KEYS.users, users);

    const safeSession = { ...newUser };
    delete safeSession.passwordHash;
    state.currentUser = safeSession;
    writeStore(STORAGE_KEYS.currentUser, safeSession);

    syncAuthUI();
    renderRooms();
    registerForm.reset();
    pwBar.style.width = "0";
    pwLabel.textContent = "";
    closeModal(authDialog);
    showToast(`Welcome to Aurelia Circle, ${safeSession.fullName}! You earned 500 welcome points.`);
  });

  // Handle Member Sign-In Submit
  const signinForm = $("#signin-form");
  signinForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const status = $("#signin-status");
    status.textContent = "";
    status.classList.remove("is-error");

    if (!validateForm(signinForm)) return;

    const data = new FormData(signinForm);
    const email = String(data.get("email")).trim().toLowerCase();
    const passwordHash = demoHash(String(data.get("password")));
    const users = readStore(STORAGE_KEYS.users, []);
    const matched = users.find((u) => u.email === email && u.passwordHash === passwordHash);

    if (!matched) {
      status.classList.add("is-error");
      status.textContent = "Email or password did not match a registered guest account.";
      return;
    }

    const safeSession = { ...matched };
    delete safeSession.passwordHash;
    state.currentUser = safeSession;
    writeStore(STORAGE_KEYS.currentUser, safeSession);

    syncAuthUI();
    renderRooms();
    signinForm.reset();
    closeModal(authDialog);
    showToast(`Welcome back, ${safeSession.fullName}.`);
  });

  /* --------------------------------------------------------------------------
     Room Details Modal
     -------------------------------------------------------------------------- */
  const roomDialog = $("#room-dialog");
  let detailRoomId = DATA.rooms[0].id;

  const openRoomDetails = (roomId) => {
    const room = DATA.rooms.find((r) => r.id === roomId);
    if (!room) return;
    detailRoomId = room.id;

    $("#rd-img").src = room.image;
    $("#rd-img").alt = room.name;
    $("#rd-category").textContent = room.badge;
    $("#room-dialog-title").textContent = room.name;
    $("#rd-desc").textContent = room.description;
    $("#rd-specs").innerHTML = `
      <span class="rd-spec-chip">${escapeHtml(room.size)}</span>
      <span class="rd-spec-chip">Up to ${room.guests} Guests</span>
      <span class="rd-spec-chip">${escapeHtml(room.bed)}</span>
      <span class="rd-spec-chip">${escapeHtml(room.view)}</span>
    `;
    $("#rd-amenities").innerHTML = room.amenities
      .map((a) => `<li>${escapeHtml(a)}</li>`)
      .join("");
    $("#rd-price").textContent = formatMoney(
      state.currentUser ? Math.round(room.price * 0.9) : room.price
    );

    openModal(roomDialog);
  };

  $("#rd-book-btn").addEventListener("click", () => {
    closeModal(roomDialog);
    openBookingModal(detailRoomId);
  });

  /* --------------------------------------------------------------------------
     Room Reservation / Checkout Modal
     -------------------------------------------------------------------------- */
  const bookingDialog = $("#booking-dialog");
  const bookingForm = $("#booking-form");
  const bookRoomSelect = $("#book-room");
  const bookCheckin = $("#book-checkin");
  const bookCheckout = $("#book-checkout");
  const bookGuests = $("#book-guests");
  const bookPromo = $("#book-promo");
  const promoFeedback = $("#promo-feedback");
  const bookingFormView = $("#booking-form-view");
  const bookingConfirmView = $("#booking-confirm-view");

  // Populate room select
  bookRoomSelect.innerHTML = DATA.rooms
    .map(
      (r) =>
        `<option value="${escapeHtml(r.id)}">${escapeHtml(r.name)} — ${formatMoney(r.price)}/night</option>`
    )
    .join("");

  const computeBookingSummary = () => {
    const room = DATA.rooms.find((r) => r.id === bookRoomSelect.value) || DATA.rooms[0];
    const nights = Math.max(1, diffNights(bookCheckin.value, bookCheckout.value));
    const roomCount = Math.max(1, Number(state.activeDates.rooms) || 1);
    const baseSubtotal = room.price * nights * roomCount;

    const addons = $$('input[name="addon"]:checked', bookingForm).map((el) => ({
      label: el.nextElementSibling.textContent.trim(),
      price: Number(el.dataset.price)
    }));
    const addonTotal = addons.reduce((sum, a) => sum + a.price, 0);

    const promoCode = state.activePromo.toUpperCase();
    const promo = DATA.promos[promoCode];
    const memberRate = state.currentUser ? 0.1 : 0;

    // Apply best discount between member tier and promo code
    let discountLabel = "";
    let discountAmount = 0;
    if (promo && promo.rate >= memberRate) {
      discountLabel = `${promo.label} (${promoCode})`;
      discountAmount = Math.round(baseSubtotal * promo.rate);
    } else if (memberRate > 0) {
      discountLabel = "Aurelia Circle Member (10% Off)";
      discountAmount = Math.round(baseSubtotal * memberRate);
    }

    const taxable = Math.max(0, baseSubtotal - discountAmount) + addonTotal;
    const taxes = Math.round(taxable * 0.12);
    const total = taxable + taxes;

    $("#summary-room-img").src = room.image;
    $("#summary-room-img").alt = room.name;
    $("#summary-room-name").textContent = room.name;
    $("#summary-room-meta").textContent = `${nights} night${nights === 1 ? "" : "s"} · ${roomCount} room${roomCount === 1 ? "" : "s"} · ${bookGuests.value} guest${Number(bookGuests.value) > 1 ? "s" : ""}`;

    const lines = [
      `<div class="summary-line"><dt>${formatMoney(room.price)} × ${nights} night${nights === 1 ? "" : "s"}${roomCount > 1 ? ` × ${roomCount}` : ""}</dt><dd>${formatMoney(baseSubtotal)}</dd></div>`
    ];
    if (discountAmount > 0) {
      lines.push(
        `<div class="summary-line is-discount"><dt>${escapeHtml(discountLabel)}</dt><dd>−${formatMoney(discountAmount)}</dd></div>`
      );
    }
    addons.forEach((a) => {
      lines.push(`<div class="summary-line"><dt>${escapeHtml(a.label)}</dt><dd>${formatMoney(a.price)}</dd></div>`);
    });
    lines.push(`<div class="summary-line"><dt>Taxes &amp; Resort Fees (12%)</dt><dd>${formatMoney(taxes)}</dd></div>`);

    $("#summary-lines").innerHTML = lines.join("");
    $("#summary-total-price").textContent = formatMoney(total);
    $("#confirm-booking-btn").textContent = `Confirm Reservation · ${formatMoney(total)}`;

    return {
      room,
      nights,
      roomCount,
      discountLabel,
      discountAmount,
      addons,
      taxes,
      total
    };
  };

  const openBookingModal = (roomId = null) => {
    bookingFormView.hidden = false;
    bookingConfirmView.hidden = true;
    $("#booking-dialog-title").textContent = "Reserve Your Stay";

    if (roomId) bookRoomSelect.value = roomId;
    bookCheckin.min = todayISO;
    bookCheckin.value = state.activeDates.checkin || defaultCheckin;
    bookCheckout.min = toISODate(addDays(new Date(`${bookCheckin.value}T00:00:00`), 1));
    bookCheckout.value = state.activeDates.checkout || defaultCheckout;
    if (bookCheckout.value <= bookCheckin.value) {
      bookCheckout.value = bookCheckout.min;
    }
    bookGuests.value = String(Math.min(4, state.activeDates.guests || 2));
    bookPromo.value = state.activePromo;
    promoFeedback.textContent = state.activePromo && DATA.promos[state.activePromo]
      ? `Applied: ${DATA.promos[state.activePromo].label}`
      : "";

    if (state.currentUser) {
      $("#book-guest-name").value = state.currentUser.fullName;
      $("#book-guest-email").value = state.currentUser.email;
    }

    computeBookingSummary();
    openModal(bookingDialog);
  };

  [bookRoomSelect, bookCheckin, bookCheckout, bookGuests].forEach((el) => {
    el.addEventListener("change", () => {
      if (el === bookCheckin && bookCheckin.value) {
        const nextDay = toISODate(addDays(new Date(`${bookCheckin.value}T00:00:00`), 1));
        bookCheckout.min = nextDay;
        if (bookCheckout.value <= bookCheckin.value) {
          bookCheckout.value = nextDay;
        }
      }
      computeBookingSummary();
    });
  });

  $$('input[name="addon"]', bookingForm).forEach((el) => {
    el.addEventListener("change", computeBookingSummary);
  });

  $("#apply-promo-btn").addEventListener("click", () => {
    const code = bookPromo.value.trim().toUpperCase();
    if (!code) {
      state.activePromo = "";
      promoFeedback.textContent = "";
      computeBookingSummary();
      return;
    }
    if (DATA.promos[code]) {
      state.activePromo = code;
      promoFeedback.textContent = `✓ Applied: ${DATA.promos[code].label}`;
      promoFeedback.style.color = "var(--success)";
    } else {
      state.activePromo = "";
      promoFeedback.textContent = "Code not recognized. Try AURELIA15, ESCAPE20, or HONEYMOON.";
      promoFeedback.style.color = "var(--error)";
    }
    computeBookingSummary();
  });

  bookingForm.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!validateForm(bookingForm)) return;

    const calc = computeBookingSummary();
    const ref = generateRef("AG");
    const guestName = $("#book-guest-name").value.trim();
    const guestEmail = $("#book-guest-email").value.trim().toLowerCase();

    const reservation = {
      ref,
      roomId: calc.room.id,
      roomName: calc.room.name,
      checkin: bookCheckin.value,
      checkout: bookCheckout.value,
      nights: calc.nights,
      guests: Number(bookGuests.value),
      guestName,
      guestEmail,
      promo: state.activePromo || "",
      addons: calc.addons.map((a) => a.label),
      requests: $("#book-requests").value.trim(),
      total: calc.total,
      status: "Confirmed",
      createdAt: new Date().toISOString()
    };

    state.bookings.unshift(reservation);
    writeStore(STORAGE_KEYS.bookings, state.bookings);

    // Award loyalty points if signed in
    if (state.currentUser) {
      const earned = Math.round(calc.total * 0.5);
      state.currentUser.points = (state.currentUser.points || 0) + earned;
      writeStore(STORAGE_KEYS.currentUser, state.currentUser);
      const users = readStore(STORAGE_KEYS.users, []);
      const idx = users.findIndex((u) => u.email === state.currentUser.email);
      if (idx !== -1) {
        users[idx].points = state.currentUser.points;
        writeStore(STORAGE_KEYS.users, users);
      }
    }

    bookingFormView.hidden = true;
    bookingConfirmView.hidden = false;
    $("#booking-dialog-title").textContent = "Booking Reference";
    $("#confirm-subtitle").textContent = `Thank you, ${guestName}. A summary has been saved under ${guestEmail}.`;
    $("#confirm-details").innerHTML = `
      <div><dt>Reference</dt><dd>${escapeHtml(ref)}</dd></div>
      <div><dt>Suite</dt><dd>${escapeHtml(calc.room.name)}</dd></div>
      <div><dt>Stay Dates</dt><dd>${escapeHtml(formatDisplayDate(reservation.checkin))} – ${escapeHtml(formatDisplayDate(reservation.checkout))} (${reservation.nights}n)</dd></div>
      <div><dt>Guests</dt><dd>${reservation.guests}</dd></div>
      ${reservation.addons.length ? `<div><dt>Enhancements</dt><dd>${escapeHtml(reservation.addons.join(", "))}</dd></div>` : ""}
      <div><dt>Total (pay at desk)</dt><dd>${formatMoney(reservation.total)}</dd></div>
    `;
    showToast(`Reservation ${ref} confirmed!`);
  });

  $("#view-in-portal-btn").addEventListener("click", () => {
    closeModal(bookingDialog);
    openPortal();
  });

  // Global delegated click triggers for booking, room details, and promo codes
  document.addEventListener("click", (e) => {
    const bookBtn = e.target.closest("[data-open-booking]");
    if (bookBtn) {
      closeModal(navDrawer);
      openBookingModal();
      return;
    }

    const roomBookBtn = e.target.closest("[data-book-room]");
    if (roomBookBtn) {
      openBookingModal(roomBookBtn.dataset.bookRoom);
      return;
    }

    const viewRoomBtn = e.target.closest("[data-view-room]");
    if (viewRoomBtn) {
      openRoomDetails(viewRoomBtn.dataset.viewRoom);
      return;
    }

    const promoBtn = e.target.closest("[data-apply-promo]");
    if (promoBtn) {
      const code = promoBtn.dataset.applyPromo.toUpperCase();
      state.activePromo = code;
      showToast(`Promo code ${code} applied to your reservation.`);
      openBookingModal();
      return;
    }

    const galleryTile = e.target.closest("[data-gallery-index]");
    if (galleryTile) {
      openLightbox(Number(galleryTile.dataset.galleryIndex));
    }
  });

  /* --------------------------------------------------------------------------
     Dining / Spa / Event Inquiry Modal
     -------------------------------------------------------------------------- */
  const inquiryDialog = $("#inquiry-dialog");
  const inquiryForm = $("#inquiry-form");
  const inqSelect = $("#inq-selection");
  const inqDate = $("#inq-date");

  inqDate.min = todayISO;
  inqDate.value = toISODate(addDays(today, 3));

  $$("[data-open-inquiry]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const type = btn.dataset.openInquiry;
      const cfg = DATA.inquiryOptions[type] || DATA.inquiryOptions.dining;
      $("#inq-type").value = type;
      $("#inquiry-eyebrow").textContent = cfg.eyebrow;
      $("#inquiry-dialog-title").textContent = cfg.title;
      $("#inq-selection-label").textContent = cfg.label;
      $("#inq-submit-btn").textContent = cfg.submit;
      inqSelect.innerHTML = cfg.options
        .map((opt) => `<option value="${escapeHtml(opt)}">${escapeHtml(opt)}</option>`)
        .join("");
      if (btn.dataset.venue) {
        inqSelect.value = btn.dataset.venue;
      }
      if (state.currentUser) {
        $("#inq-name").value = state.currentUser.fullName;
      }
      openModal(inquiryDialog);
    });
  });

  inquiryForm.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!validateForm(inquiryForm)) return;

    const data = new FormData(inquiryForm);
    const entry = {
      ref: generateRef("REQ"),
      type: String(data.get("type")),
      selection: String(data.get("selection")),
      date: String(data.get("date")),
      time: String(data.get("time")),
      party: String(data.get("party")),
      name: String(data.get("name")).trim(),
      notes: String(data.get("notes") || "").trim(),
      createdAt: new Date().toISOString()
    };

    state.inquiries.unshift(entry);
    writeStore(STORAGE_KEYS.inquiries, state.inquiries);
    inquiryForm.reset();
    inqDate.value = toISODate(addDays(today, 3));
    closeModal(inquiryDialog);
    showToast(`${entry.selection} request received (${entry.ref}).`);
  });

  /* --------------------------------------------------------------------------
     Guest Profile & My Reservations Portal
     -------------------------------------------------------------------------- */
  const portalDialog = $("#portal-dialog");
  const portalBody = $("#portal-body");

  const renderPortal = () => {
    const profileHtml = state.currentUser
      ? `
        <div class="profile-card">
          <div>
            <h2>${escapeHtml(state.currentUser.fullName)}</h2>
            <p>${escapeHtml(state.currentUser.email)} · ${escapeHtml(state.currentUser.phone)}</p>
            <p>${escapeHtml(state.currentUser.tier)} · Express ID: ${escapeHtml(state.currentUser.idType)} · Preference: ${escapeHtml(state.currentUser.preference)}</p>
          </div>
          <span class="points-pill">${Number(state.currentUser.points || 0).toLocaleString()} pts</span>
        </div>
      `
      : `
        <div class="empty-state">
          You are browsing as a guest. <strong>Register an account</strong> to unlock 10% member
          rates, save your express check-in preferences, and earn loyalty points.
          <div style="margin-top: 0.9rem;">
            <button type="button" class="btn btn-primary btn-sm" id="portal-open-register">Create Guest Account</button>
          </div>
        </div>
      `;

    const bookingsHtml = state.bookings.length
      ? state.bookings
          .map(
            (b) => `
              <article class="portal-item">
                <div>
                  <h3>${escapeHtml(b.roomName)}</h3>
                  <p>Ref: <strong>${escapeHtml(b.ref)}</strong> · ${escapeHtml(formatDisplayDate(b.checkin))} – ${escapeHtml(formatDisplayDate(b.checkout))} (${b.nights}n) · ${b.guests} guests</p>
                  <p>Guest: ${escapeHtml(b.guestName)} · Total: <strong>${formatMoney(b.total)}</strong> · Status: ${escapeHtml(b.status)}</p>
                </div>
                ${
                  b.status === "Confirmed"
                    ? `<button type="button" class="btn btn-danger-outline btn-xs" data-cancel-booking="${escapeHtml(b.ref)}">Cancel</button>`
                    : ""
                }
              </article>
            `
          )
          .join("")
      : `<div class="empty-state">No room reservations yet. Choose a suite to plan your stay.</div>`;

    const inquiriesHtml = state.inquiries.length
      ? `
        <div>
          <h3 class="portal-section-title">Dining, Spa &amp; Event Requests</h3>
          <div class="portal-list">
            ${state.inquiries
              .map(
                (item) => `
                  <article class="portal-item">
                    <div>
                      <h3>${escapeHtml(item.selection)}</h3>
                      <p>Ref: <strong>${escapeHtml(item.ref)}</strong> · ${escapeHtml(formatDisplayDate(item.date))} at ${escapeHtml(item.time)} · ${escapeHtml(item.party)}</p>
                    </div>
                  </article>
                `
              )
              .join("")}
          </div>
        </div>
      `
      : "";

    portalBody.innerHTML = `
      ${profileHtml}
      <div>
        <h3 class="portal-section-title">Room Reservations (${state.bookings.length})</h3>
        <div class="portal-list">${bookingsHtml}</div>
      </div>
      ${inquiriesHtml}
      <div class="portal-footer-actions">
        ${
          state.currentUser
            ? `<button type="button" class="btn btn-outline btn-sm" id="portal-signout-btn">Sign Out</button>`
            : `<span></span>`
        }
        <button type="button" class="btn btn-primary btn-sm" id="portal-new-booking-btn">New Reservation</button>
      </div>
    `;

    $("#portal-open-register")?.addEventListener("click", () => {
      closeModal(portalDialog);
      openAuthModal("register");
    });

    $("#portal-signout-btn")?.addEventListener("click", () => {
      state.currentUser = null;
      localStorage.removeItem(STORAGE_KEYS.currentUser);
      syncAuthUI();
      renderRooms();
      renderPortal();
      showToast("You have been signed out.");
    });

    $("#portal-new-booking-btn")?.addEventListener("click", () => {
      closeModal(portalDialog);
      openBookingModal();
    });

    $$("[data-cancel-booking]", portalBody).forEach((btn) => {
      btn.addEventListener("click", () => {
        const ref = btn.dataset.cancelBooking;
        const target = state.bookings.find((b) => b.ref === ref);
        if (target) {
          target.status = "Cancelled";
          writeStore(STORAGE_KEYS.bookings, state.bookings);
          renderPortal();
          showToast(`Reservation ${ref} cancelled.`);
        }
      });
    });
  };

  const openPortal = () => {
    renderPortal();
    openModal(portalDialog);
  };

  $("#footer-portal-btn").addEventListener("click", openPortal);

  /* --------------------------------------------------------------------------
     Lightbox Photo Viewer
     -------------------------------------------------------------------------- */
  const lightboxDialog = $("#lightbox-dialog");
  const lightboxImg = $("#lightbox-img");
  const lightboxCaption = $("#lightbox-caption");

  const updateLightbox = () => {
    const item = state.visibleGallery[state.currentLightboxIndex];
    if (!item) return;
    lightboxImg.src = item.src;
    lightboxImg.alt = item.title;
    lightboxCaption.textContent = `${item.title} (${state.currentLightboxIndex + 1} / ${state.visibleGallery.length})`;
  };

  const openLightbox = (index) => {
    state.currentLightboxIndex = index;
    updateLightbox();
    openModal(lightboxDialog);
  };

  const stepLightbox = (delta) => {
    const total = state.visibleGallery.length;
    if (!total) return;
    state.currentLightboxIndex = (state.currentLightboxIndex + delta + total) % total;
    updateLightbox();
  };

  $("#lightbox-prev").addEventListener("click", () => stepLightbox(-1));
  $("#lightbox-next").addEventListener("click", () => stepLightbox(1));

  lightboxDialog.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") stepLightbox(-1);
    else if (e.key === "ArrowRight") stepLightbox(1);
  });

  /* --------------------------------------------------------------------------
     Contact & Newsletter Forms
     -------------------------------------------------------------------------- */
  const contactForm = $("#contact-form");
  contactForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const status = $("#contact-status");
    status.textContent = "";
    status.classList.remove("is-error");

    if (!validateForm(contactForm)) return;

    const name = $("#contact-name").value.trim();
    status.textContent = `Thank you, ${name}. Our concierge team will reply shortly.`;
    contactForm.reset();
    showToast("Concierge message sent.");
  });

  const newsletterForm = $("#newsletter-form");
  newsletterForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const status = $("#newsletter-status");
    status.textContent = "";
    status.classList.remove("is-error");

    if (!validateForm(newsletterForm)) return;

    const email = $("#newsletter-email").value.trim().toLowerCase();
    const subs = readStore(STORAGE_KEYS.newsletter, []);
    if (!subs.includes(email)) {
      subs.push(email);
      writeStore(STORAGE_KEYS.newsletter, subs);
    }
    newsletterForm.reset();
    status.textContent = "Subscribed to Private Dispatches.";
    showToast("Welcome to Aurelia Grand Private Dispatches.");
  });

  /* --------------------------------------------------------------------------
     Initial Boot
     -------------------------------------------------------------------------- */
  syncAuthUI();
  renderRooms();
  renderOffers();
  renderGallery();
})();
