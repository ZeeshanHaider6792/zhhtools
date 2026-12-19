/* ZHH Mobile Info — frontend logic
   Data source: https://phone-specs-api.vercel.app  (open CORS, real GSMArena-sourced data)
*/
(function () {
  "use strict";

  var API = "https://phone-specs-api.vercel.app";

  // Curated featured brand slugs (we'll show these chips first; API gives the full list too)
  var FEATURED_BRAND_SLUGS = [
    "apple-phones-48",
    "samsung-phones-9",
    "xiaomi-phones-80",
    "realme-phones-118",
    "oppo-phones-82",
    "vivo-phones-98",
    "infinix-phones-119",
    "oneplus-phones-95",
    "huawei-phones-58",
    "honor-phones-121",
    "motorola-phones-4",
    "google-phones-107",
    "nokia-phones-1",
    "tecno-phones-120",
    "sony-phones-7",
    "asus-phones-46",
    "lenovo-phones-73",
    "nothing-phones-130",
    "poco-phones-129",
  ];

  // ---- Elements ----
  var brandChips = document.getElementById("brandChips");
  var phoneGrid = document.getElementById("phoneGrid");
  var resultsTitle = document.getElementById("resultsTitle");
  var resultsSubtitle = document.getElementById("resultsSubtitle");
  var paginationBar = document.getElementById("paginationBar");
  var searchForm = document.getElementById("searchForm");
  var searchInput = document.getElementById("searchInput");
  var modal = document.getElementById("phoneModal");
  var modalContent = document.getElementById("modalContent");
  var brandHome = document.getElementById("brandHome");

  document.getElementById("year").textContent = new Date().getFullYear();

  // ---- State ----
  var state = {
    brands: [],
    activeBrandSlug: null,
    searchQuery: "",
    currentPage: 1,
  };

  // ---- Helpers ----
  function el(html) {
    var t = document.createElement("template");
    t.innerHTML = html.trim();
    return t.content.firstChild;
  }

  function escapeHTML(str) {
    if (str === null || str === undefined) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function fixUrl(url) {
    if (!url) return "";
    return url.replace(/^http:\/\//i, "https://");
  }

  function fetchJSON(url) {
    return fetch(url, { method: "GET" }).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    });
  }

  function showError(container, message, retryFn) {
    container.innerHTML = "";
    var box = el(
      '<div class="error-state">' +
        "<strong>Couldn't load data</strong>" +
        "<p>" + escapeHTML(message) + "</p>" +
        (retryFn ? '<button class="search-btn" id="retryBtn" style="margin-top:12px">Retry</button>' : "") +
      "</div>"
    );
    container.appendChild(box);
    if (retryFn) {
      var rb = container.querySelector("#retryBtn");
      if (rb) rb.addEventListener("click", retryFn);
    }
  }

  // ---- Brands ----
  function loadBrands() {
    fetchJSON(API + "/brands")
      .then(function (res) {
        if (!res.status || !Array.isArray(res.data)) throw new Error("Bad response");
        state.brands = res.data;
        renderBrandChips();
      })
      .catch(function (err) {
        // fallback minimal hardcoded list so chips still appear
        state.brands = FEATURED_BRAND_SLUGS.map(function (slug) {
          var name = slug.replace(/-phones-\d+$/, "").replace(/-/g, " ");
          return { brand_slug: slug, brand_name: name, device_count: 0 };
        });
        renderBrandChips();
        console.warn("Brand list fetch failed, used fallback:", err.message);
      });
  }

  function renderBrandChips() {
    var slugRank = {};
    FEATURED_BRAND_SLUGS.forEach(function (s, i) { slugRank[s] = i; });

    var sorted = state.brands.slice().sort(function (a, b) {
      var ra = slugRank[a.brand_slug];
      var rb = slugRank[b.brand_slug];
      if (ra !== undefined && rb !== undefined) return ra - rb;
      if (ra !== undefined) return -1;
      if (rb !== undefined) return 1;
      return (b.device_count || 0) - (a.device_count || 0);
    });

    var top = sorted.slice(0, 18);
    brandChips.innerHTML = "";

    top.forEach(function (b) {
      var chip = el(
        '<button class="brand-chip" data-slug="' + escapeHTML(b.brand_slug) + '">' +
          escapeHTML(b.brand_name.trim()) +
          (b.device_count ? ' <span class="count">' + b.device_count + "</span>" : "") +
        "</button>"
      );
      chip.addEventListener("click", function () { selectBrand(b.brand_slug, b.brand_name.trim()); });
      brandChips.appendChild(chip);
    });
  }

  function setActiveChip(slug) {
    var chips = brandChips.querySelectorAll(".brand-chip");
    chips.forEach(function (c) {
      if (c.getAttribute("data-slug") === slug) c.classList.add("active");
      else c.classList.remove("active");
    });
  }

  // ---- Phone listings ----
  function loadLatest() {
    state.activeBrandSlug = null;
    state.searchQuery = "";
    state.currentPage = 1;
    setActiveChip(null);
    resultsTitle.textContent = "Latest Releases";
    resultsSubtitle.textContent = "Hand-picked newest devices from across the world.";
    paginationBar.hidden = true;
    paginationBar.innerHTML = "";
    showSkeletons(phoneGrid, 8);

    fetchJSON(API + "/latest")
      .then(function (res) {
        if (!res.status || !res.data || !Array.isArray(res.data.phones)) throw new Error("Bad response");
        renderPhones(res.data.phones);
      })
      .catch(function (err) {
        showError(phoneGrid, err.message || "Network error", loadLatest);
      });
  }

  function selectBrand(slug, displayName, page) {
    state.activeBrandSlug = slug;
    state.searchQuery = "";
    state.currentPage = page || 1;
    setActiveChip(slug);
    resultsTitle.textContent = displayName + " Phones";
    resultsSubtitle.textContent = "Browse all available models from " + displayName + ".";
    showSkeletons(phoneGrid, 12);
    paginationBar.hidden = true;

    var url = API + "/brands/" + encodeURIComponent(slug) + (state.currentPage > 1 ? "?page=" + state.currentPage : "");
    fetchJSON(url)
      .then(function (res) {
        if (!res.status || !res.data || !Array.isArray(res.data.phones)) throw new Error("Bad response");
        renderPhones(res.data.phones);
        var lastPage = res.data.last_page || 1;
        if (lastPage > 1) renderPagination(lastPage, state.currentPage, function (p) { selectBrand(slug, displayName, p); });
      })
      .catch(function (err) {
        showError(phoneGrid, err.message || "Network error", function () { selectBrand(slug, displayName, page); });
      });
  }

  // ---- Search (client-side across brand pages) ----
  // The upstream /search endpoint is broken (puppeteer error). We work around it by:
  // 1) Detecting the brand from the query (e.g. "samsung galaxy s24")
  // 2) Fetching that brand's pages (up to N) and filtering phone names
  // 3) If no brand match, scanning a curated set of popular brands' first pages
  function performSearch(rawQ) {
    var q = (rawQ || "").trim();
    if (!q) { loadLatest(); return; }
    state.searchQuery = q;
    state.activeBrandSlug = null;
    setActiveChip(null);
    resultsTitle.textContent = 'Results for "' + q + '"';
    resultsSubtitle.textContent = "Searching across smartphone brands…";
    showSkeletons(phoneGrid, 8);
    paginationBar.hidden = true;

    var qLower = q.toLowerCase();
    var matchedBrand = null;
    for (var i = 0; i < state.brands.length; i++) {
      var bn = (state.brands[i].brand_name || "").trim().toLowerCase();
      if (bn && qLower.indexOf(bn) !== -1) { matchedBrand = state.brands[i]; break; }
    }

    var brandsToScan = [];
    var maxPagesPerBrand = 1;
    if (matchedBrand) {
      brandsToScan = [matchedBrand];
      maxPagesPerBrand = 5; // exhaustive scan within the matched brand
    } else {
      // fall back to popular brands first pages
      var slugSet = {};
      FEATURED_BRAND_SLUGS.forEach(function (s) { slugSet[s] = true; });
      brandsToScan = state.brands.filter(function (b) { return slugSet[b.brand_slug]; });
      if (brandsToScan.length === 0) brandsToScan = state.brands.slice(0, 12);
      maxPagesPerBrand = 1;
    }

    var requests = [];
    brandsToScan.forEach(function (b) {
      for (var p = 1; p <= maxPagesPerBrand; p++) {
        var url = API + "/brands/" + encodeURIComponent(b.brand_slug) + (p > 1 ? "?page=" + p : "");
        requests.push(
          fetchJSON(url)
            .then(function (res) {
              if (res && res.status && res.data && Array.isArray(res.data.phones)) return res.data.phones;
              return [];
            })
            .catch(function () { return []; })
        );
      }
    });

    Promise.all(requests).then(function (chunks) {
      var all = [];
      chunks.forEach(function (c) { all = all.concat(c); });

      // dedupe by slug
      var seen = {};
      var dedup = [];
      all.forEach(function (p) {
        if (!p || !p.slug || seen[p.slug]) return;
        seen[p.slug] = true;
        dedup.push(p);
      });

      // score: name contains q > brand contains q; sort by score then name length
      var tokens = qLower.split(/\s+/).filter(Boolean);
      var scored = dedup
        .map(function (p) {
          var name = (p.phone_name || "").toLowerCase();
          var brand = (p.brand || "").toLowerCase();
          var score = 0;
          tokens.forEach(function (t) {
            if (name.indexOf(t) !== -1) score += 3;
            if (brand.indexOf(t) !== -1) score += 1;
          });
          return { p: p, score: score };
        })
        .filter(function (x) { return x.score > 0; })
        .sort(function (a, b) {
          if (b.score !== a.score) return b.score - a.score;
          return (a.p.phone_name || "").length - (b.p.phone_name || "").length;
        })
        .slice(0, 60)
        .map(function (x) { return x.p; });

      if (scored.length === 0) {
        phoneGrid.innerHTML = "";
        var empty = el(
          '<div class="empty-state" style="grid-column:1/-1">' +
            "<strong>No phones found for &ldquo;" + escapeHTML(q) + "&rdquo;</strong>" +
            "<p>Try a different brand or model name, e.g. &ldquo;iPhone 15&rdquo;, &ldquo;Galaxy S24&rdquo;, &ldquo;Redmi Note 13&rdquo;.</p>" +
          "</div>"
        );
        phoneGrid.appendChild(empty);
        resultsSubtitle.textContent = "No matches found.";
        return;
      }
      resultsSubtitle.textContent = "Found " + scored.length + " result" + (scored.length === 1 ? "" : "s") + ".";
      renderPhones(scored);
    });
  }

  // ---- Rendering ----
  function showSkeletons(container, n) {
    container.innerHTML = "";
    for (var i = 0; i < n; i++) container.appendChild(el('<div class="skeleton-card"></div>'));
  }

  function renderPhones(phones) {
    phoneGrid.innerHTML = "";
    if (!phones || phones.length === 0) {
      phoneGrid.appendChild(el('<div class="empty-state" style="grid-column:1/-1"><strong>No phones to show.</strong></div>'));
      return;
    }
    phones.forEach(function (p, idx) {
      var card = el(
        '<article class="phone-card" style="animation-delay:' + Math.min(idx * 30, 600) + 'ms" data-slug="' + escapeHTML(p.slug) + '">' +
          '<div class="img-wrap"><img loading="lazy" alt="' + escapeHTML(p.phone_name) + '" src="' + escapeHTML(fixUrl(p.image)) + '" onerror="this.style.display=\'none\'"></div>' +
          '<div class="pbrand">' + escapeHTML((p.brand || "").trim()) + "</div>" +
          '<h3 class="pname">' + escapeHTML(p.phone_name) + "</h3>" +
          '<span class="view">View full specs →</span>' +
        "</article>"
      );
      card.addEventListener("mousemove", function (e) {
        var r = card.getBoundingClientRect();
        card.style.setProperty("--mx", (e.clientX - r.left) + "px");
        card.style.setProperty("--my", (e.clientY - r.top) + "px");
      });
      card.addEventListener("click", function () { openPhoneDetail(p.slug); });
      phoneGrid.appendChild(card);
    });
  }

  function renderPagination(lastPage, currentPage, onPick) {
    paginationBar.hidden = false;
    paginationBar.innerHTML = "";

    function btn(label, page, opts) {
      opts = opts || {};
      var b = document.createElement("button");
      b.textContent = label;
      if (opts.current) b.classList.add("current");
      if (opts.disabled) b.disabled = true;
      else b.addEventListener("click", function () {
        onPick(page);
        window.scrollTo({ top: document.getElementById("resultsSection").offsetTop - 60, behavior: "smooth" });
      });
      return b;
    }

    paginationBar.appendChild(btn("‹ Prev", currentPage - 1, { disabled: currentPage <= 1 }));
    var start = Math.max(1, currentPage - 2);
    var end = Math.min(lastPage, start + 4);
    start = Math.max(1, end - 4);
    if (start > 1) {
      paginationBar.appendChild(btn("1", 1));
      if (start > 2) paginationBar.appendChild(el('<span style="color:var(--muted);padding:0 6px">…</span>'));
    }
    for (var p = start; p <= end; p++) paginationBar.appendChild(btn(String(p), p, { current: p === currentPage }));
    if (end < lastPage) {
      if (end < lastPage - 1) paginationBar.appendChild(el('<span style="color:var(--muted);padding:0 6px">…</span>'));
      paginationBar.appendChild(btn(String(lastPage), lastPage));
    }
    paginationBar.appendChild(btn("Next ›", currentPage + 1, { disabled: currentPage >= lastPage }));
  }

  // ---- Phone detail modal ----
  function openModal() {
    modal.hidden = false;
    document.body.style.overflow = "hidden";
  }
  function closeModal() {
    modal.hidden = true;
    document.body.style.overflow = "";
    modalContent.innerHTML = '<div class="loader"><div class="spinner"></div><p>Loading specifications…</p></div>';
  }
  modal.addEventListener("click", function (e) {
    if (e.target.dataset && e.target.dataset.close !== undefined) closeModal();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !modal.hidden) closeModal();
  });

  function openPhoneDetail(slug) {
    if (!slug) return;
    openModal();
    modalContent.innerHTML = '<div class="loader"><div class="spinner"></div><p>Loading specifications…</p></div>';
    fetchJSON(API + "/" + encodeURIComponent(slug))
      .then(function (res) {
        if (!res.status || !res.data) throw new Error("Bad response");
        renderPhoneDetail(res.data);
      })
      .catch(function (err) {
        showError(modalContent, err.message || "Failed to load phone details.", function () { openPhoneDetail(slug); });
      });
  }

  // Quick-glance fields parsed out of the spec sections
  function findSpec(specs, sectionTitle, keyMatchers) {
    if (!Array.isArray(specs)) return null;
    var section = null;
    for (var i = 0; i < specs.length; i++) {
      if ((specs[i].title || "").toLowerCase() === sectionTitle.toLowerCase()) { section = specs[i]; break; }
    }
    if (!section || !Array.isArray(section.specs)) return null;
    for (var j = 0; j < section.specs.length; j++) {
      var entry = section.specs[j];
      var k = (entry.key || "").toLowerCase();
      for (var m = 0; m < keyMatchers.length; m++) {
        if (k.indexOf(keyMatchers[m].toLowerCase()) !== -1) {
          return Array.isArray(entry.val) ? entry.val.join(" • ") : String(entry.val || "");
        }
      }
    }
    return null;
  }

  function renderPhoneDetail(d) {
    var specs = d.specifications || [];
    var quick = [
      { k: "Display", v: findSpec(specs, "Display", ["size", "type"]) || "—" },
      { k: "Processor", v: findSpec(specs, "Platform", ["chipset"]) || "—" },
      { k: "RAM / Storage", v: d.storage || findSpec(specs, "Memory", ["internal"]) || "—" },
      { k: "Main Camera", v: findSpec(specs, "Main Camera", ["triple", "quad", "dual", "single", "modules"]) || "—" },
      { k: "Battery", v: findSpec(specs, "Battery", ["type"]) || "—" },
      { k: "Charging", v: findSpec(specs, "Battery", ["charging"]) || "—" },
      { k: "OS", v: d.os || "—" },
      { k: "Network", v: findSpec(specs, "Network", ["technology"]) || "—" },
      { k: "Released", v: d.release_date || "—" },
      { k: "Body", v: d.dimension || "—" },
    ];

    var headHTML =
      '<div class="detail-head">' +
        '<div class="detail-img"><img alt="' + escapeHTML(d.phone_name) + '" src="' + escapeHTML(fixUrl(d.thumbnail || (d.phone_images && d.phone_images[0]) || "")) + '" onerror="this.style.display=\'none\'"></div>' +
        '<div class="detail-meta">' +
          '<span class="brand-tag">' + escapeHTML((d.brand || "").trim()) + "</span>" +
          "<h2 id=\"modalTitle\">" + escapeHTML(d.phone_name) + "</h2>" +
          '<div class="quick-grid">' +
            quick.map(function (q) {
              return '<div class="quick-cell"><div class="k">' + escapeHTML(q.k) + '</div><div class="v">' + escapeHTML(q.v) + "</div></div>";
            }).join("") +
          "</div>" +
        "</div>" +
      "</div>";

    var sectionsHTML = "";
    specs.forEach(function (sec, idx) {
      if (!sec || !Array.isArray(sec.specs) || sec.specs.length === 0) return;
      var rows = sec.specs.map(function (row) {
        var vals = Array.isArray(row.val) ? row.val : [row.val];
        var valHTML = vals.map(function (v) { return "<div>" + escapeHTML(v) + "</div>"; }).join("");
        return (
          '<div class="spec-row">' +
            '<div class="label">' + escapeHTML(row.key || "") + "</div>" +
            '<div class="value">' + valHTML + "</div>" +
          "</div>"
        );
      }).join("");
      sectionsHTML +=
        '<details class="spec-section"' + (idx < 3 ? " open" : "") + ' style="animation-delay:' + (idx * 40) + 'ms">' +
          "<summary>" + escapeHTML(sec.title || "Specifications") +
            '<span class="chev">▾</span>' +
          "</summary>" +
          '<div class="spec-list">' + rows + "</div>" +
        "</details>";
    });

    modalContent.innerHTML = headHTML + sectionsHTML;
    // scroll modal to top
    modalContent.parentElement.scrollTop = 0;
  }

  // ---- Events ----
  searchForm.addEventListener("submit", function (e) {
    e.preventDefault();
    performSearch(searchInput.value);
  });
  brandHome.addEventListener("click", function (e) {
    e.preventDefault();
    searchInput.value = "";
    loadLatest();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  // ---- Init ----
  loadBrands();
  loadLatest();
})();
