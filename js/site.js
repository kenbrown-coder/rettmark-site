(function () {
  /* HHDG product inline scripts use NodeList#forEach on querySelectorAll results; Safari < 10 lacks it. */
  if (
    typeof window.NodeList !== "undefined" &&
    window.NodeList.prototype &&
    typeof window.NodeList.prototype.forEach !== "function"
  ) {
    window.NodeList.prototype.forEach = Array.prototype.forEach;
  }

  var AGE_GATE_KEY = "rettmark_age_ok_v1";
  var AGE_GATE_VALUE = "18";

  function readAgeConfirmed() {
    try {
      return localStorage.getItem(AGE_GATE_KEY) === AGE_GATE_VALUE;
    } catch (e) {
      return false;
    }
  }

  function writeAgeConfirmed() {
    try {
      localStorage.setItem(AGE_GATE_KEY, AGE_GATE_VALUE);
    } catch (e) {}
  }

  function ageGateIsBlocking() {
    return document.documentElement.classList.contains("age-gate-pending");
  }

  function openAgeDialog(dlg) {
    if (typeof dlg.showModal === "function") {
      dlg.showModal();
    } else {
      dlg.setAttribute("open", "");
      dlg.classList.add("is-fallback-open");
    }
    if (typeof dlg.focus === "function") {
      try {
        dlg.focus();
      } catch (e) {}
    }
  }

  function closeAgeDialog(dlg) {
    if (typeof dlg.close === "function" && dlg.open) {
      dlg.close();
    } else {
      dlg.removeAttribute("open");
      dlg.classList.remove("is-fallback-open");
    }
  }

  function showAgeDenied(dlg) {
    dlg.innerHTML =
      '<p class="age-gate__kicker">Access declined</p>' +
      '<h2 id="age-gate-title" class="age-gate__title">This catalog is for adults</h2>' +
      '<p id="age-gate-desc" class="age-gate__denied-note">' +
        "Then this is not your store. Come back at 18. The welcome mat is very patient. Politicians keep buying more of them." +
      "</p>";
    dlg.setAttribute("aria-describedby", "age-gate-desc");
    if (typeof dlg.focus === "function") {
      try {
        dlg.focus();
      } catch (e) {}
    }
  }

  function initAgeGate() {
    if (readAgeConfirmed()) {
      document.documentElement.classList.remove("age-gate-pending");
      return;
    }

    document.documentElement.classList.add("age-gate-pending");

    var dlg = document.createElement("dialog");
    dlg.id = "age-gate";
    dlg.className = "age-gate";
    dlg.setAttribute("data-nosnippet", "");
    dlg.setAttribute("aria-labelledby", "age-gate-title");
    dlg.setAttribute("aria-describedby", "age-gate-desc");
    dlg.setAttribute("aria-modal", "true");
    dlg.setAttribute("tabindex", "-1");
    dlg.innerHTML =
      '<p class="age-gate__kicker">Age confirmation</p>' +
      '<h2 id="age-gate-title" class="age-gate__title">Politicians would like a word</h2>' +
      '<div id="age-gate-desc">' +
        '<div class="age-gate__body">' +
          "<p>We are an FFL. Firearms are the primary business, and the law already requires age confirmation to buy them — paperwork, consequences, the whole production. Politicians would also like you to confirm you are a grown-up before you look at a website. That is this button.</p>" +
          "<p>It has never carded a soul. It has the investigative talent of a welcome mat and the self-importance of a press conference. If you are <strong>18 or older</strong>, come in. If you are not, this is not your store.</p>" +
        "</div>" +
        '<p class="age-gate__legal">By choosing <strong>I am 18 or older</strong>, you confirm that you are at least 18 years of age. We store that confirmation in this browser so we do not ask again. Purchasing a firearm is still subject to all federal, state, and local age and eligibility laws.</p>' +
      "</div>" +
      '<div class="age-gate__actions">' +
        '<button type="button" class="btn-secondary age-gate__yes">I am 18 or older</button>' +
        '<button type="button" class="age-gate__no">I am under 18</button>' +
      "</div>";

    document.body.appendChild(dlg);

    dlg.addEventListener("cancel", function (ev) {
      ev.preventDefault();
    });

    var yesBtn = dlg.querySelector(".age-gate__yes");
    var noBtn = dlg.querySelector(".age-gate__no");

    if (yesBtn) {
      yesBtn.addEventListener("click", function () {
        writeAgeConfirmed();
        document.documentElement.classList.remove("age-gate-pending");
        closeAgeDialog(dlg);
        if (dlg.parentNode) dlg.parentNode.removeChild(dlg);
        try {
          window.dispatchEvent(new Event("rettmark-age-ok"));
        } catch (e) {}
      });
    }

    if (noBtn) {
      noBtn.addEventListener("click", function () {
        showAgeDenied(dlg);
      });
    }

    openAgeDialog(dlg);
  }

  try {
    if (location.hostname === "127.0.0.1" || location.hostname === "localhost") {
      var ageParams = new URLSearchParams(location.search);
      if (ageParams.get("age-reset") === "1") {
        localStorage.removeItem(AGE_GATE_KEY);
        ageParams.delete("age-reset");
        var ageQuery = ageParams.toString();
        var ageNext = location.pathname + (ageQuery ? "?" + ageQuery : "") + location.hash;
        if (window.history && typeof window.history.replaceState === "function") {
          window.history.replaceState(null, "", ageNext);
        }
      }
    }
  } catch (e) {}

  initAgeGate();

  function syncHeaderOffset() {
    var header = document.querySelector(".site-header");
    if (!header) return;
    document.documentElement.style.setProperty("--header-offset", header.offsetHeight + "px");
  }

  syncHeaderOffset();
  window.addEventListener("resize", syncHeaderOffset);

  var yearEl = document.getElementById("year");
  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }

  var CART_KEY = "rettmark_cart_v1";

  function isDiscontinuedCartItem(item) {
    if (!item || typeof item !== "object") return true;
    var u = String(item.url || "").trim().toLowerCase();
    var base = u.split("?")[0].split("#")[0].split("/").pop() || "";
    if (/^(case-|bag-)/.test(base)) return true;
    return false;
  }

  function readCart() {
    try {
      var raw = localStorage.getItem(CART_KEY);
      var cart = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(cart)) return [];
      var cleaned = cart.filter(function (item) { return !isDiscontinuedCartItem(item); });
      if (cleaned.length !== cart.length) {
        try {
          localStorage.setItem(CART_KEY, JSON.stringify(cleaned));
        } catch (e2) {}
      }
      return cleaned;
    } catch (e) {
      return [];
    }
  }

  function writeCart(cart) {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  }

  function cartCount(cart) {
    return cart.reduce(function (sum, item) { return sum + (parseInt(item.qty, 10) || 0); }, 0);
  }

  function formatUsd(n) {
    var num = Number(n || 0);
    return "$" + num.toFixed(2);
  }

  /** Matches checkout-shared / invoice email: color first, then variant, then SKU. */
  function formatOrderLineMeta(item) {
    if (!item || typeof item !== "object") return "";
    var parts = [];
    var color = String(item.color || "").trim();
    if (color) parts.push("Color: " + color);
    var variant = String(item.variant || "").trim();
    if (variant) parts.push(variant);
    var sku = String(item.sku || "").trim();
    if (sku) parts.push("SKU: " + sku);
    return parts.join(" · ");
  }

  function updateHeaderCartCount() {
    var cart = readCart();
    var count = cartCount(cart);
    var countEls = document.querySelectorAll(".cart-count");
    countEls.forEach(function (el) { el.textContent = String(count); });
    var pills = document.querySelectorAll(".cart-pill");
    pills.forEach(function (el) {
      el.setAttribute("aria-label", "Shopping cart, " + count + " items");
    });
  }

  function showToast(message) {
    var el = document.getElementById("site-toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "site-toast";
      el.className = "site-toast";
      el.setAttribute("aria-live", "polite");
      document.body.appendChild(el);
    }
    el.textContent = message;
    el.classList.add("is-visible");
    window.clearTimeout(showToast._timer);
    showToast._timer = window.setTimeout(function () {
      el.classList.remove("is-visible");
    }, 1600);
  }

  function updateCartCheckoutLinkVisibility(cart) {
    var checkoutLink = document.getElementById("cart-checkout-link");
    if (!checkoutLink) return;
    if (!cart.length) {
      checkoutLink.style.display = "none";
      checkoutLink.setAttribute("aria-disabled", "true");
    } else {
      checkoutLink.style.display = "";
      checkoutLink.removeAttribute("aria-disabled");
    }
  }

  function renderCartPage() {
    var root = document.getElementById("cart-root");
    if (!root) return;
    var cart = readCart();
    if (!cart.length) {
      root.innerHTML = '<p class="cart-empty">Your cart is empty.</p>';
      updateCartCheckoutLinkVisibility(cart);
      return;
    }

    var total = 0;
    var list = cart.map(function (item, idx) {
      var qty = parseInt(item.qty, 10) || 0;
      var price = Number(item.price || 0);
      var line = qty * price;
      total += line;
      var meta = formatOrderLineMeta(item);
      return (
        '<article class="cart-item">' +
          '<div class="cart-item-head">' +
            '<div>' +
              '<p class="cart-item-title">' + (item.name || "Item") + '</p>' +
              '<p class="cart-item-meta">' + meta + '</p>' +
            '</div>' +
            '<strong>' + formatUsd(line) + '</strong>' +
          '</div>' +
          '<div class="cart-item-controls">' +
            '<div class="qty-controls">' +
              '<button class="qty-btn" type="button" data-cart-dec="' + idx + '" aria-label="Decrease quantity">−</button>' +
              '<span class="qty-value">' + qty + '</span>' +
              '<button class="qty-btn" type="button" data-cart-inc="' + idx + '" aria-label="Increase quantity">+</button>' +
            '</div>' +
            '<button class="cart-remove" type="button" data-cart-remove="' + idx + '">Remove</button>' +
          '</div>' +
        '</article>'
      );
    }).join("");

    root.innerHTML =
      '<div class="cart-list">' + list + '</div>' +
      '<div class="cart-summary"><span>Estimated total</span><strong>' + formatUsd(total) + "</strong></div>" +
      '<div class="cart-tools"><button class="cart-remove" type="button" data-cart-clear="1">Clear cart</button></div>';

    updateCartCheckoutLinkVisibility(cart);
  }

  function selectedVariantDetails() {
    var sku =
      (document.getElementById("variant-sku") && document.getElementById("variant-sku").textContent) ||
      "";
    var color =
      (document.getElementById("variant-color") && document.getElementById("variant-color").textContent) ||
      "";
    var img =
      (document.getElementById("product-hero-img") && document.getElementById("product-hero-img").getAttribute("src")) ||
      "";
    return { sku: (sku || "").trim(), color: (color || "").trim(), image: img || "" };
  }

  function addToCartFromButton(btn) {
    var mode = btn.getAttribute("data-mode") || "";
    var details = selectedVariantDetails();
    var sku = (mode === "selected-variant" ? details.sku : btn.getAttribute("data-sku")) || "";
    sku = sku.trim();
    if (!sku) {
      if (mode === "selected-variant") {
        showToast("Choose all options before adding to cart");
      }
      return;
    }

    var pUrl = btn.getAttribute("data-url") || "";
    var item = {
      sku: sku,
      name: btn.getAttribute("data-name") || "Item",
      variant: btn.getAttribute("data-variant") || "",
      color: mode === "selected-variant" ? details.color : "",
      price: parseFloat(btn.getAttribute("data-price") || "0"),
      image: mode === "selected-variant" ? details.image : (btn.getAttribute("data-image") || ""),
      url: pUrl,
      qty: 1,
      /** "glasses" (HHDG) vs "casebag" (cases, bags) — drives checkout flat shipping. */
      shippingClass: /hhdg-/i.test(pUrl) ? "glasses" : "casebag"
    };
    var wLb = parseFloat(btn.getAttribute("data-weight-lb") || "");
    if (isFinite(wLb) && wLb >= 0) {
      item.weightLb = wLb;
    }
    var dimIn = (btn.getAttribute("data-dim-in") || "").trim();
    if (dimIn) {
      item.dimIn = dimIn;
    }

    var cart = readCart();
    var existing = null;
    for (var ci = 0; ci < cart.length; ci++) {
      if (cart[ci].sku === item.sku) {
        existing = cart[ci];
        break;
      }
    }
    if (existing) existing.qty = (parseInt(existing.qty, 10) || 0) + 1;
    else cart.push(item);
    writeCart(cart);
    updateHeaderCartCount();
    renderCartPage();
    showToast("Added to cart");
  }

  function initCart() {
    updateHeaderCartCount();
    renderCartPage();

    document.addEventListener("click", function (e) {
      var t = e.target;
      var el = t && t.nodeType === 1 ? t : t && t.parentElement;
      if (!el) return;

      /* Color / variant chips: handled by per-page scripts + inventory listener — never treat as add-to-cart. */
      if (el.closest && el.closest(".variant-chip")) {
        return;
      }

      var addBtn = el.closest && el.closest("[data-add-to-cart]");
      if (addBtn) {
        addToCartFromButton(addBtn);
        return;
      }

      var cartBtn =
        el.closest &&
        el.closest("[data-cart-dec],[data-cart-inc],[data-cart-remove],[data-cart-clear]");
      var dec = cartBtn && cartBtn.getAttribute("data-cart-dec");
      var inc = cartBtn && cartBtn.getAttribute("data-cart-inc");
      var rem = cartBtn && cartBtn.getAttribute("data-cart-remove");
      var clr = cartBtn && cartBtn.getAttribute("data-cart-clear");
      if (dec !== null || inc !== null || rem !== null || clr !== null) {
        var cart = readCart();
        if (dec !== null) {
          var i = parseInt(dec, 10);
          if (!isNaN(i) && cart[i]) {
            cart[i].qty = Math.max(1, (parseInt(cart[i].qty, 10) || 1) - 1);
          }
        }
        if (inc !== null) {
          var j = parseInt(inc, 10);
          if (!isNaN(j) && cart[j]) {
            cart[j].qty = (parseInt(cart[j].qty, 10) || 0) + 1;
          }
        }
        if (rem !== null) {
          var k = parseInt(rem, 10);
          if (!isNaN(k) && cart[k]) cart.splice(k, 1);
        }
        if (clr !== null) {
          cart = [];
        }
        writeCart(cart);
        updateHeaderCartCount();
        renderCartPage();
      }
    });
  }

  initCart();

  function initNotifyFormTurnstile() {
    var siteKey =
      typeof window.RETTMARK_TURNSTILE_SITE_KEY === "string"
        ? window.RETTMARK_TURNSTILE_SITE_KEY.trim()
        : "";
    var forms = document.querySelectorAll("form.notify-form");
    if (!forms.length) return;

    function showFormError(form, msg) {
      var el = form.querySelector(".notify-form__error");
      if (!el) return;
      el.textContent = msg;
      el.removeAttribute("hidden");
    }

    function clearFormError(form) {
      var el = form.querySelector(".notify-form__error");
      if (!el) return;
      el.textContent = "";
      el.setAttribute("hidden", "");
    }

    function notifyEndpoint(form) {
      try {
        return new URL(
          form.getAttribute("action") || "/.netlify/functions/notify-subscribe",
          window.location.origin
        ).href;
      } catch (e) {
        return "/.netlify/functions/notify-subscribe";
      }
    }

    function setSubmitting(form, busy) {
      var btn = form.querySelector(".submit");
      if (!btn) return;
      if (busy) {
        btn.disabled = true;
        btn.dataset.notifyLabel = btn.textContent || "Submit";
        btn.textContent = "Submitting…";
      } else {
        btn.textContent = btn.dataset.notifyLabel || "Submit";
        btn.disabled = !siteKey;
      }
    }

    forms.forEach(function (form) {
      form.addEventListener("submit", function (ev) {
        ev.preventDefault();
        clearFormError(form);

        if (!siteKey) {
          showFormError(
            form,
            "Sign-up security is not configured on this site. Please email us instead."
          );
          return;
        }

        var honeypot = form.querySelector('input[name="bot-field"]');
        if (honeypot && String(honeypot.value || "").trim()) {
          window.location.href = "success.html";
          return;
        }

        var emailEl = form.querySelector('input[name="email"]');
        var email = emailEl && String(emailEl.value || "").trim();
        if (!email) {
          showFormError(form, "Please enter a valid email address.");
          return;
        }

        var tokenEl = form.querySelector(
          'textarea[name="cf-turnstile-response"], input[name="cf-turnstile-response"]'
        );
        var token = tokenEl && tokenEl.value;
        if (!token) {
          showFormError(form, "Please complete the security check before submitting.");
          return;
        }

        setSubmitting(form, true);
        fetch(notifyEndpoint(form), {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({
            email: email,
            "bot-field": honeypot ? String(honeypot.value || "") : "",
            turnstileToken: token
          })
        })
          .then(function (res) {
            return res.json().then(
              function (data) {
                return { res: res, data: data || {} };
              },
              function () {
                return { res: res, data: {} };
              }
            );
          })
          .then(function (pack) {
            if (pack.res.ok && pack.data.ok) {
              window.location.href = "success.html";
              return;
            }
            setSubmitting(form, false);
            showFormError(
              form,
              pack.data.userMessage ||
                "Could not submit right now. Please try again or email us."
            );
            if (
              window.turnstile &&
              typeof window.turnstile.reset === "function" &&
              form._rettmarkTurnstileWidgetId != null
            ) {
              window.turnstile.reset(form._rettmarkTurnstileWidgetId);
            }
          })
          .catch(function () {
            setSubmitting(form, false);
            showFormError(form, "Could not submit right now. Please try again or email us.");
          });
      });
    });

    if (!siteKey) {
      forms.forEach(function (form) {
        var btn = form.querySelector(".submit");
        if (btn) btn.disabled = true;
        showFormError(
          form,
          "Sign-up security is not configured on this site. Please email us instead."
        );
      });
      return;
    }

    function loadTurnstileScript(onload) {
      if (window.turnstile) {
        onload();
        return;
      }
      var s = document.createElement("script");
      s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      s.async = true;
      s.defer = true;
      s.onload = function () {
        onload();
      };
      s.onerror = function () {
        forms.forEach(function (form) {
          var btn = form.querySelector(".submit");
          if (btn) btn.disabled = true;
          showFormError(form, "Security check could not load. Please try again later.");
        });
      };
      document.head.appendChild(s);
    }

    loadTurnstileScript(function () {
      if (!window.turnstile) return;
      forms.forEach(function (form) {
        var mount = form.querySelector("[data-turnstile-mount]");
        var btn = form.querySelector(".submit");
        if (!mount || !btn) return;
        btn.disabled = true;
        form._rettmarkTurnstileWidgetId = window.turnstile.render(mount, {
          sitekey: siteKey,
          theme: "dark",
          callback: function () {
            clearFormError(form);
            btn.disabled = false;
          },
          "expired-callback": function () {
            btn.disabled = true;
          },
          "error-callback": function () {
            btn.disabled = true;
            showFormError(form, "Security check failed. Please refresh the page.");
          }
        });
      });
    });
  }

  initNotifyFormTurnstile();

  var crest = document.querySelector(".crest-wrap");
  if (!crest || document.body.dataset.shieldAnim === "off") {
    if (crest) {
      crest.classList.add("resting");
    }
    return;
  }

  var prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var isMobile = window.matchMedia("(max-width: 640px)").matches;
  var isHome = document.body.classList.contains("is-home");

  if (prefersReduced) {
    crest.classList.add("resting");
    return;
  }

  function playCrestIntro() {
    var hold = isMobile ? 400 : 500;
    var spin = isMobile ? 2200 : 2600;
    var total = hold + spin;

    requestAnimationFrame(function () {
      crest.animate(
        [
          {
            offset: 0,
            opacity: 0,
            transform: "scale(1) rotateY(0deg)",
            filter:
              "drop-shadow(0 24px 44px rgba(0,0,0,0.5)) drop-shadow(0 0 12px rgba(230,0,0,0.12))"
          },
          {
            offset: 0.08,
            opacity: 1,
            transform: "scale(1) rotateY(0deg)",
            filter:
              "drop-shadow(0 24px 44px rgba(0,0,0,0.5)) drop-shadow(0 0 12px rgba(230,0,0,0.12))"
          },
          {
            offset: hold / total,
            opacity: 1,
            transform: "scale(1) rotateY(0deg)",
            filter:
              "drop-shadow(0 24px 44px rgba(0,0,0,0.5)) drop-shadow(0 0 12px rgba(230,0,0,0.12))"
          },
          {
            offset: 0.58,
            opacity: 1,
            transform: "scale(1.01) rotateY(-126deg)",
            filter:
              "drop-shadow(0 16px 26px rgba(0,0,0,0.35)) drop-shadow(0 0 6px rgba(230,0,0,0.06))"
          },
          {
            offset: 0.86,
            opacity: 1,
            transform: "scale(1) rotateY(-18deg)",
            filter: "drop-shadow(0 10px 16px rgba(0,0,0,0.25))"
          },
          {
            offset: 1,
            opacity: isHome ? 1 : 0.28,
            transform: isMobile
              ? isHome
                ? "scale(1) rotateY(0deg)"
                : "translateY(-64px) scale(1) rotateY(0deg)"
              : "scale(1) rotateY(0deg)",
            filter: isHome
              ? isMobile
                ? "drop-shadow(0 20px 36px rgba(0,0,0,0.48)) drop-shadow(0 0 10px rgba(230,0,0,0.1))"
                : "drop-shadow(0 24px 44px rgba(0,0,0,0.5)) drop-shadow(0 0 12px rgba(230,0,0,0.12))"
              : isMobile
                ? "brightness(1.4) contrast(1.1)"
                : "brightness(1.15) contrast(1.06)"
          }
        ],
        {
          duration: total,
          easing: "cubic-bezier(0.2, 0.72, 0.2, 1)",
          fill: "forwards"
        }
      ).onfinish = function () {
        crest.classList.add("resting");
      };
    });
  }

  if (ageGateIsBlocking()) {
    window.addEventListener("rettmark-age-ok", function playCrestAfterAge() {
      window.removeEventListener("rettmark-age-ok", playCrestAfterAge);
      playCrestIntro();
    });
    return;
  }

  playCrestIntro();
})();
