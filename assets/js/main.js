/* サイト共通スクリプト（外部ライブラリなし）
   - スマートフォン用メニュー（960px未満。ページの中へ移るリンクを押したら閉じる）
   - PC のドロップダウン（∨ ボタン・マウス・キーボード）
   - スクロール時のヘッダーの影
   - スライドショー（.slideshow）
   - 画像の拡大表示（a[data-lightbox]）
   - コピーライトの年（.js-year）
   - フォームの入力の誤りを、欄の下に文で知らせる（form.contact-form。文は各欄の data-error-required・data-error-type）
   ページに <script>…</script> を増やさず、新しい処理はこのファイルに書く（CSP で止められるため）。
   fetch などで外部と通信しない（CSP の default-src 'none' で止められる）。 */
(function () {
  "use strict";

  var root = document.documentElement;
  var body = document.body;
  var each = function (list, fn) { Array.prototype.forEach.call(list, fn); };

  // PC表示（横並びのメニュー）になる画面幅。style.css の「960px」と必ず同じ値にする
  var NAV_BREAKPOINT = 960;
  var pcQuery = window.matchMedia ? window.matchMedia("(min-width: " + NAV_BREAKPOINT + "px)") : null;
  var isPC = function () { return !!(pcQuery && pcQuery.matches); };
  var onPCChange = function (fn) {
    if (!pcQuery) return;
    if (pcQuery.addEventListener) { pcQuery.addEventListener("change", fn); }
    else if (pcQuery.addListener) { pcQuery.addListener(fn); }
  };

  // 直前の操作がキーボードか、マウス・タッチかを覚えておく
  var usingKeyboard = false;
  var isNavKey = function (e) {
    return !(e.ctrlKey || e.altKey || e.metaKey) && ["Shift", "Control", "Alt", "Meta"].indexOf(e.key) < 0;
  };
  document.addEventListener("keydown", function (e) { if (isNavKey(e)) usingKeyboard = true; }, true);
  document.addEventListener("mousedown", function () { usingKeyboard = false; }, true);
  document.addEventListener("touchstart", function () { usingKeyboard = false; }, { capture: true, passive: true });

  /* ---------- スマートフォン用メニュー（960px未満：右上のボタン） ---------- */
  var toggle = document.querySelector(".nav-toggle");
  // メニューを開いている間は、裏にある部分（ロゴ・本文・お問い合わせ帯・フッターなど）へ
  // キーボード操作が移らないようにする（メニューボタンを含むものは除く）
  var behind = [];
  if (toggle) {
    each(document.querySelectorAll("body > *, .site-header__inner > *"), function (el) {
      if (!el.contains(toggle) && el.tagName !== "SCRIPT") behind.push(el);
    });
  }

  var navPanel = toggle ? document.getElementById(toggle.getAttribute("aria-controls")) : null;
  var navHeader = toggle ? toggle.closest(".site-header") : null;

  // 文字を大きくする設定などでヘッダーが高くなっても、メニューの面がヘッダー（メニューボタン）を覆わないよう、
  // 開いている間は面の上端をヘッダーの下端に合わせる（画面の向きを変えたときも合わせ直す。閉じたら CSS の --header-h に戻す）
  function placePanel(open) {
    if (navPanel && navHeader) {
      navPanel.style.top = open ? Math.max(0, Math.round(navHeader.getBoundingClientRect().bottom)) + "px" : "";
    }
  }
  if (navPanel && navHeader) {
    window.addEventListener("resize", function () {
      if (body.classList.contains("nav-open")) placePanel(true);
    });
  }

  function setMenu(open) {
    if (!toggle) return;
    placePanel(open);
    body.classList.toggle("nav-open", open);
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    each(behind, function (el) {
      if (open) { el.setAttribute("inert", ""); } else { el.removeAttribute("inert"); }
    });
  }

  if (toggle) {
    toggle.addEventListener("click", function () {
      setMenu(!body.classList.contains("nav-open"));
    });
  }

  /* ---------- 子メニュー ----------
     PC：ドロップダウン。∨ ボタンで開閉（同時に開くのは1つ）。マウスを乗せても開く（CSS）。
         フォーカスが外へ出る・外側をクリック・Esc で閉じる。
     スマホ：メニューの中の ∨ ボタンで開閉（初めは閉じている） */
  var subItems = document.querySelectorAll(".global-nav__item.has-sub");
  var hovered = function (item) { return item.matches && item.matches(":hover"); };

  function setSub(item, open) {
    item.classList.toggle("is-open", open);
    var btn = item.querySelector(".global-nav__expand");
    if (btn) btn.setAttribute("aria-expanded", open ? "true" : "false");
    // .is-dismissed（Esc でマウスオーバーの表示を消した印）はマウスが乗っている間だけ残す
    if (open || !hovered(item)) item.classList.remove("is-dismissed");
  }

  function closeSubs(except) {
    each(subItems, function (item) {
      if (item !== except && item.classList.contains("is-open")) setSub(item, false);
    });
  }

  each(subItems, function (item) {
    var btn = item.querySelector(".global-nav__expand");
    if (!btn) return;
    btn.addEventListener("click", function () {
      var open = !item.classList.contains("is-open");
      if (isPC()) closeSubs(item);
      setSub(item, open);
      // マウスを乗せたまま ∨ で閉じたときは、ホバーの表示も消す
      if (!open && isPC() && hovered(item)) item.classList.add("is-dismissed");
    });
    item.addEventListener("pointerleave", function () { item.classList.remove("is-dismissed"); });
    // PC：フォーカスが項目の外へ移ったら閉じる
    item.addEventListener("focusout", function (e) {
      if (isPC() && e.relatedTarget && !item.contains(e.relatedTarget)) setSub(item, false);
    });
  });

  // PC：ドロップダウンの外側をクリックしたら閉じる
  document.addEventListener("click", function (e) {
    if (isPC() && !(e.target.closest && e.target.closest(".global-nav__item.has-sub"))) closeSubs();
  });

  // Esc：スマホのメニューを閉じてボタンへ戻る／PCのドロップダウンを閉じて ∨ ボタンへ戻る
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape" && e.key !== "Esc") return;
    if (body.classList.contains("nav-open")) {
      setMenu(false);
      toggle.focus();
      return;
    }
    if (!isPC()) return;
    each(subItems, function (item) {
      var isHovered = hovered(item);
      if (!item.classList.contains("is-open") && !isHovered) return;
      var hadFocus = item.contains(document.activeElement);
      setSub(item, false);
      if (isHovered) item.classList.add("is-dismissed");
      var btn = item.querySelector(".global-nav__expand");
      if (hadFocus && btn) btn.focus();
    });
  });

  // メニューの中の、同じページの中へ移るリンク（1ページ型の「#services」など）を押したら、メニューを閉じる
  each(document.querySelectorAll(".global-nav a[href*='#']"), function (a) {
    a.addEventListener("click", function () {
      if (a.pathname === location.pathname && body.classList.contains("nav-open")) setMenu(false);
    });
  });

  // 404.html は <base href="/"> なので、「#main」などのリンクがトップページへ移ってしまう。
  // このページの中に行き先があるときだけ、ページの中で移る（無ければトップページの同じ場所へ移る）
  if (document.querySelector("base[href]")) {
    each(document.querySelectorAll('a[href^="#"]'), function (a) {
      a.addEventListener("click", function (e) {
        var target = document.getElementById(decodeURIComponent(a.getAttribute("href").slice(1)));
        if (!target) return;
        e.preventDefault();
        if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
        target.scrollIntoView();
        target.focus({ preventScroll: true });
      });
    });
  }

  // PC表示とスマホ表示が切り替わったら、開いているメニューを閉じる
  onPCChange(function () { setMenu(false); closeSubs(); });

  // 「戻る」でキャッシュから表示し直したときは、開いたままのメニューを閉じる
  window.addEventListener("pageshow", function (e) {
    if (e.persisted) { setMenu(false); closeSubs(); }
  });

  /* ---------- ヘッダー：スクロールしたら影を付ける（.site-header.is-scrolled） ---------- */
  var header = document.querySelector(".site-header");
  if (header) {
    var onScroll = function () { header.classList.toggle("is-scrolled", window.pageYOffset > 4); };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  /* ---------- スライドショー ----------
     <div class="slideshow" data-autoplay="6000"> の中に .slideshow__slide を並べる。
     マウスが乗っている・キーボードで操作中・拡大表示中・「動きを減らす」設定では自動で切り替えない */
  each(document.querySelectorAll(".slideshow"), function (show) {
    var slides = show.querySelectorAll(".slideshow__slide");
    var dots = show.querySelectorAll(".slideshow__dot");
    var delay = parseInt(show.getAttribute("data-autoplay"), 10) || 0;
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var index = 0;
    var timer = null;
    var pointerOver = false;
    var focused = false;
    var viewing = false;
    if (slides.length < 2) return;

    function go(n) {
      index = (n + slides.length) % slides.length;
      for (var i = 0; i < slides.length; i++) {
        var on = i === index;
        slides[i].classList.toggle("is-active", on);
        slides[i].setAttribute("aria-hidden", on ? "false" : "true");
        slides[i].tabIndex = on ? 0 : -1;
        if (dots[i]) {
          dots[i].classList.toggle("is-active", on);
          dots[i].setAttribute("aria-current", on ? "true" : "false");
        }
      }
    }

    function stop() {
      if (timer) { clearInterval(timer); timer = null; }
    }

    function start() {
      stop();
      if (!delay || reduce || pointerOver || focused || viewing || document.hidden) return;
      timer = setInterval(function () { go(index + 1); }, delay);
    }

    var prev = show.querySelector(".slideshow__prev");
    var next = show.querySelector(".slideshow__next");
    if (prev) prev.addEventListener("click", function () { go(index - 1); start(); });
    if (next) next.addEventListener("click", function () { go(index + 1); start(); });
    each(dots, function (d, i) {
      d.addEventListener("click", function () { go(i); start(); });
    });
    show.addEventListener("pointerenter", function (e) {
      if (e.pointerType === "mouse") { pointerOver = true; stop(); }
    });
    show.addEventListener("pointerleave", function (e) {
      if (e.pointerType === "mouse") { pointerOver = false; start(); }
    });
    show.addEventListener("focusin", function () {
      focused = usingKeyboard;
      if (focused) { stop(); } else { start(); }
    });
    show.addEventListener("keydown", function (e) { if (isNavKey(e)) { focused = true; stop(); } });
    show.addEventListener("mousedown", function () { focused = false; });
    show.addEventListener("touchstart", function () { focused = false; }, { passive: true });
    show.addEventListener("focusout", function (e) {
      if (!show.contains(e.relatedTarget)) { focused = false; start(); }
    });
    document.addEventListener("visibilitychange", start);
    document.addEventListener("lightbox:open", function () { viewing = true; stop(); });
    document.addEventListener("lightbox:close", function () { viewing = false; start(); });

    go(0);
    start();
  });

  /* ---------- 画像の拡大表示（ライトボックス） ----------
     <a href="大きい画像" data-lightbox="グループ名"> を押すと拡大。同じグループは ← → で切り替え。
     書類・スキャン画像は data-doc を付けると、幅いっぱいで縦にスクロールして読める */
  var links = document.querySelectorAll("a[data-lightbox]");
  if (links.length && typeof HTMLDialogElement === "function") {
    var dialog = document.createElement("dialog");
    dialog.className = "lightbox";
    dialog.setAttribute("aria-label", "拡大画像");
    dialog.innerHTML =
      '<div class="lightbox__stage"><img alt=""></div>' +
      '<button type="button" class="lightbox__prev" aria-label="前へ"></button>' +
      '<button type="button" class="lightbox__next" aria-label="次へ"></button>' +
      '<button type="button" class="lightbox__close" aria-label="閉じる"></button>';
    body.appendChild(dialog);
    var stage = dialog.querySelector(".lightbox__stage");
    var img = dialog.querySelector("img");
    var prevBtn = dialog.querySelector(".lightbox__prev");
    var nextBtn = dialog.querySelector(".lightbox__next");
    var group = [];
    var pos = 0;

    var show = function (n) {
      pos = (n + group.length) % group.length;
      img.src = group[pos].getAttribute("href");
      var thumb = group[pos].querySelector("img");
      img.alt = thumb ? thumb.alt : "";
      stage.scrollTop = 0;
    };

    each(links, function (a) {
      a.addEventListener("click", function (e) {
        e.preventDefault();
        var name = a.getAttribute("data-lightbox");
        group = Array.prototype.filter.call(links, function (x) { return x.getAttribute("data-lightbox") === name; });
        dialog.classList.toggle("lightbox--doc", a.hasAttribute("data-doc"));
        prevBtn.hidden = nextBtn.hidden = group.length < 2;
        show(group.indexOf(a));
        var bar = window.innerWidth - root.clientWidth;
        if (bar > 0) root.style.paddingRight = bar + "px";
        root.classList.add("lightbox-open");
        document.dispatchEvent(new CustomEvent("lightbox:open"));
        dialog.showModal();
      });
    });

    prevBtn.addEventListener("click", function () { show(pos - 1); });
    nextBtn.addEventListener("click", function () { show(pos + 1); });
    dialog.querySelector(".lightbox__close").addEventListener("click", function () { dialog.close(); });
    dialog.addEventListener("click", function (e) {
      if (e.target === dialog || e.target === stage) dialog.close();
    });
    dialog.addEventListener("keydown", function (e) {
      // 書類の画像：上下の矢印・PageUp/PageDown・Home/End で縦にスクロールする
      if (dialog.classList.contains("lightbox--doc") && e.target !== stage && !(e.altKey || e.ctrlKey || e.metaKey)) {
        var top = stage.scrollTop;
        var pageH = stage.clientHeight * 0.9;
        if (e.key === "ArrowDown" || e.key === "Down") { top += 40; }
        else if (e.key === "ArrowUp" || e.key === "Up") { top -= 40; }
        else if (e.key === "PageDown") { top += pageH; }
        else if (e.key === "PageUp") { top -= pageH; }
        else if (e.key === "Home") { top = 0; }
        else if (e.key === "End") { top = stage.scrollHeight; }
        else { top = null; }
        if (top !== null) {
          stage.scrollTop = top;
          e.preventDefault();
          return;
        }
      }
      if (group.length < 2) return;
      if (e.key === "ArrowLeft") show(pos - 1);
      if (e.key === "ArrowRight") show(pos + 1);
    });
    dialog.addEventListener("close", function () {
      img.removeAttribute("src");
      root.classList.remove("lightbox-open");
      root.style.paddingRight = "";
      document.dispatchEvent(new CustomEvent("lightbox:close"));
    });
  }

  /* ---------- フォームの入力の誤りを、欄の下に文で知らせる（form.contact-form） ----------
     ブラウザ自身の吹き出しは、ブラウザによって出方が違い、数秒で消えるので、送るときに足りない欄の下へ文を出し、
     最初の欄へ移る（JIS X 8341-3 の 3.3.1・3.3.3）。文は各欄の data-error-required（空のとき）・data-error-type
     （メールアドレスの形などが違うとき）。無ければブラウザの文を使う。JavaScript が動かないときは、今までどおりブラウザが知らせる。 */
  each(document.querySelectorAll("form.contact-form"), function (form) {
    var fields = Array.prototype.filter.call(form.querySelectorAll("input, textarea, select"), function (el) {
      return el.name && el.willValidate && !el.closest(".form-trap") && el.type !== "hidden";
    });
    if (!fields.length) return;
    form.noValidate = true;
    // 入力の途中で誤りの文が替わったときに読み上げるための、見えない知らせの場所（JIS X 8341-3 の 4.1.3）
    var live = document.createElement("p");
    live.className = "visually-hidden";
    live.setAttribute("role", "status");
    form.appendChild(live);
    var errId = function (el) { return (el.id || el.name) + "-error"; };
    var describe = function (el, id, on) {
      var ids = (el.getAttribute("aria-describedby") || "").split(/\s+/).filter(function (x) { return x && x !== id; });
      if (on) ids.push(id);
      if (ids.length) el.setAttribute("aria-describedby", ids.join(" ")); else el.removeAttribute("aria-describedby");
    };
    var messageFor = function (el) {
      var v = el.validity;
      if (v.valid) return "";
      if (v.valueMissing && el.getAttribute("data-error-required")) return el.getAttribute("data-error-required");
      if ((v.typeMismatch || v.patternMismatch) && el.getAttribute("data-error-type")) return el.getAttribute("data-error-type");
      return el.getAttribute("data-error-required") || el.validationMessage;
    };
    var show = function (el, msg) {
      var id = errId(el);
      var box = document.getElementById(id);
      if (!msg) {
        if (box) box.parentNode.removeChild(box);
        el.removeAttribute("aria-invalid");
        describe(el, id, false);
        return;
      }
      if (!box) {
        box = document.createElement("p");
        box.id = id;
        box.className = "form-error";
        var wrap = el.closest(".form-check");
        if (wrap) wrap.parentNode.insertBefore(box, wrap.nextSibling);
        else (el.closest(".form-field") || el.parentNode).appendChild(box);
      }
      box.textContent = msg;
      el.setAttribute("aria-invalid", "true");
      describe(el, id, true);
    };
    form.addEventListener("submit", function (e) {
      var first = null;
      live.textContent = "";
      fields.forEach(function (el) {
        var msg = messageFor(el);
        show(el, msg);
        if (msg && !first) first = el;
      });
      if (first) {
        e.preventDefault();
        first.focus();
      }
    });
    // 一度知らせた欄は、直したらすぐに文を消す（まだ違えば文を入れ替え、替わった文を読み上げる）
    fields.forEach(function (el) {
      var update = function () {
        if (el.getAttribute("aria-invalid") !== "true") return;
        var box = document.getElementById(errId(el));
        var before = box ? box.textContent : "";
        var msg = messageFor(el);
        show(el, msg);
        if (msg && msg !== before) live.textContent = msg;
      };
      el.addEventListener("input", update);
      el.addEventListener("change", update);
    });
  });


  /* ---------- 動く見出し（トップ。data-motion の付いた所） ---------- */
  // 動きは、JavaScript が動いて、「動きを減らす」設定でないときだけ始める。ボタンで止める・再開する。画面の外にあるときも止める
  each(document.querySelectorAll("[data-motion]"), function (area) {
    var button = area.querySelector(".motion-toggle");
    var video = area.querySelector("video");
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    var stopped = false; // 見ている方がボタンで止めた
    var hidden = false;  // 画面の外にある
    if (!button) return;
    var update = function () {
      var off = reduce.matches;
      var run = !off && !stopped && !hidden;
      button.hidden = off;
      area.classList.toggle("has-motion", !off);
      area.classList.toggle("is-stopped", !run);
      button.classList.toggle("is-stopped", stopped);
      button.setAttribute("aria-label", stopped ? "動きを再開する" : "動きを止める");
      if (!video) return;
      if (run) {
        if (!video.currentSrc && video.preload === "none") video.load();
        var p = video.play();
        // 端末が自動の再生を止めたとき（省電力など）は、止まった絵のまま、ボタンで始められるようにする
        if (p && p.catch) p.catch(function (e) {
          if (e && e.name === "NotAllowedError" && !stopped) { stopped = true; update(); }
        });
      } else {
        video.pause();
      }
    };
    button.addEventListener("click", function () {
      stopped = !stopped;
      update();
    });
    if (reduce.addEventListener) reduce.addEventListener("change", update);
    if (video) video.addEventListener("playing", function () { area.classList.add("is-video-on"); });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (list) {
        hidden = !list[list.length - 1].isIntersecting;
        update();
      }).observe(area);
    }
    update();
  });

  /* ---------- 頼み方を選ぶ見本（.try）：JavaScript が動くときだけ、1つずつ切り替える形にする ---------- */
  each(document.querySelectorAll(".try"), function (box) {
    var list = box.querySelector(".try__tabs");
    var tabs = Array.prototype.slice.call(box.querySelectorAll(".try__tab"));
    var items = Array.prototype.slice.call(box.querySelectorAll(".try__item"));
    var select = function (n, focus) {
      tabs.forEach(function (t, i) {
        var on = i === n;
        t.setAttribute("aria-selected", on ? "true" : "false");
        if (on) t.removeAttribute("tabindex"); else t.setAttribute("tabindex", "-1");
        items[i].hidden = !on;
        items[i].classList.toggle("is-shown", on && focus !== null);
      });
      if (focus) tabs[n].focus();
    };
    box.querySelector(".try__side").hidden = false;
    list.setAttribute("role", "tablist");
    list.setAttribute("aria-labelledby", "try-hint");
    tabs.forEach(function (t) { t.setAttribute("role", "tab"); t.setAttribute("aria-controls", t.getAttribute("data-for")); });
    box.classList.add("is-tabs");
    items.forEach(function (it, i) {
      it.setAttribute("role", "tabpanel");
      it.setAttribute("aria-labelledby", tabs[i].id);
      it.setAttribute("tabindex", "0");
    });
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { select(i, false); });
      t.addEventListener("keydown", function (e) {
        var to = { ArrowDown: i + 1, ArrowRight: i + 1, ArrowUp: i - 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
        if (to === undefined) return;
        e.preventDefault();
        select((to + tabs.length) % tabs.length, true);
      });
    });
    select(0, null);
  });

  var yen = function (v) { return String(v).replace(/\B(?=(\d{3})+$)/g, ",") + "円"; };

  /* ---------- 「2つ一緒に相談する」：フォームの、相手の係に印を付ける ---------- */
  each(document.querySelectorAll("a[data-kk]"), function (a) {
    a.addEventListener("click", function () { document.getElementById("f-kk-" + a.getAttribute("data-kk")).checked = true; });
  });

  /* ---------- 料金シミュレーター：選ぶと、作るときに1回だけかかる金額と、毎月かかる金額が出る（金額は、ページの data-… に書いてある） ---------- */
  var RYO = "uchino-ryokin";
  each(document.querySelectorAll(".ryo"), function (ryo) {
    var id = function (n) { return document.getElementById("ryo-" + n); };
    var list = function (sel, box) { return Array.prototype.slice.call((box || ryo).querySelectorAll(sel)); };
    var num = function (n) { return Number(ryo.getAttribute("data-" + n)); };
    var from = function (v, more) { return yen(v) + (more ? "〜" : ""); };
    var add = function (box, tag, cls, t) { var e = document.createElement(tag); if (cls) e.className = cls; e.textContent = t; box.appendChild(e); return e; };
    var kks = list(".ryo-kk"), bar = ryo.querySelector(".ryo-bar"), go = ryo.querySelector(".ryo-out__go"), care = id("care-yes"), last = null;
    var way = function (box) { return box.querySelector(".ryo-seg input:checked").value; };

    /* いま選んでいるものから、明細・合計・毎月を出す */
    var count = function () {
      var r = { items: [], once: 0, more: false, n: 0, month: 0, web: false, first: "", ticks: [], hints: [], empty: [] };
      var put = function (name, v, more) { r.items.push([name, v, more]); r.once += v; r.more = r.more || more; };
      var web = ryo.querySelector("#ryo-web input:checked");
      if (web.value !== "none") { put(web.getAttribute("data-name"), Number(web.getAttribute("data-yen")), true); r.web = true; r.n = 1; }
      var all_ = r.n + kks.filter(function (b) { return way(b) === "set"; }).length;   /* 6つすべてを頼む係と、ホームページの数。メニューだけの係は数えない */
      kks.forEach(function (box) {
        var name = box.getAttribute("data-name"), slug = box.getAttribute("data-slug"), menu = list(".ryo-menus input", box);
        var on = menu.filter(function (b) { return b.checked; }), sum = 0, set = num(all_ ? "next" : "set");
        if (way(box) === "none") return;
        r.first = r.first || slug;
        r.ticks.push([slug, (way(box) === "set" ? menu : on).map(function (b) { return b.getAttribute("data-name"); })]);
        if (way(box) === "set") { put(name + "（6つすべて）", num(r.n++ ? "next" : "set"), false); return; }
        if (!on.length) r.empty.push(name);
        on.forEach(function (b) { var v = Number(b.getAttribute("data-yen")); sum += v; put(name + "：" + b.getAttribute("data-name"), v, b.hasAttribute("data-more")); });
        if (sum >= set) r.hints.push([box, name + "は、" + (sum > set ? "6つすべてを頼むほうが安く、" + yen(set) + "です。" : "同じ" + yen(set) + "で、6つすべてを頼めます。")]);
      });
      r.care = r.n > 1 && care.checked;
      r.month = r.care ? num("care") + num("care-add") * (r.n - 2) : 0;
      return r;
    };

    var show = function () {
      kks.forEach(function (box) { box.querySelector(".ryo-menus").hidden = way(box) !== "pick"; });
      var r = count(), can = r.n > 1, any = r.items.length > 0;
      care.disabled = !can;
      if (!can && care.checked) id("care-no").checked = true;
      care.parentNode.classList.toggle("is-off", !can);
      care.parentNode.querySelector(".ryo-opt__yen").textContent = "月" + yen(num("care") + num("care-add") * Math.max(0, r.n - 2)) + (can ? "（" + r.n + "つの係）" : "から");
      ryo.querySelector(".ryo-out__empty").hidden = any;
      ryo.querySelector(".ryo-out__empty").textContent = r.empty.length ? "メニューを選ぶと、ここに金額が出ます。" : "頼みたいものを選ぶと、ここに金額が出ます。";
      ryo.querySelector(".ryo-out__body").hidden = !any;
      bar.hidden = !any;
      id("once").textContent = from(r.once, r.more);
      id("items").textContent = "";
      r.items.forEach(function (x) { var li = add(id("items"), "li", "", ""); add(li, "span", "", x[0]); add(li, "span", "ryo-sum__each", from(x[1], x[2])); });
      id("hint").textContent = "";
      r.hints.forEach(function (h) {
        add(id("hint"), "p", "", h[1]);
        add(id("hint"), "button", "ryo-hint__do", "6つすべてに替える").addEventListener("click", function () {
          var set = h[0].querySelector('.ryo-seg input[value="set"]');
          set.checked = true;
          show();
          set.focus();
        });
      });
      each(id("hint").querySelectorAll("button"), function (b) { b.type = "button"; });
      id("month").textContent = yen(r.month);
      id("month-text").textContent = r.care ? "月々のお手入れ（" + r.n + "つの係）。前の月の末日までにお知らせいただければ、次の月からやめられます。"
        : "毎月の費用はかかりません。作ったものは、そのままお使いいただけます。";
      id("other").textContent = (r.web ? "ドメイン・メールなどの費用" : "") + (r.web && r.first ? "と、" : "") + (r.first ? "お使いのAIの利用料" : "") + "。金額は、各社とのご契約によります。当方は受け取りません。";
      bar.querySelector(".ryo-bar__text").textContent = "";
      add(bar.querySelector(".ryo-bar__text"), "span", "", "1回だけ " + from(r.once, r.more));
      add(bar.querySelector(".ryo-bar__text"), "span", "", "毎月 " + yen(r.month));
      var say = any ? "作るときに1回だけ、" + yen(r.once) + (r.more ? "から" : "") + "。毎月、" + yen(r.month) + "。" : "";
      if (last !== null && say !== last) id("say").textContent = say;   /* 開いたときは読み上げない */
      last = say;
      go.setAttribute("href", (r.web || !r.first ? "../" : "../" + r.first + "/") + "#contact");
      return r;
    };

    /* 相談のフォームへ、選んだ内容を渡す（ブラウザの中だけ。渡したら消す） */
    go.addEventListener("click", function () {
      var r = count(), t = ["料金シミュレーターで選んだ内容"];
      r.items.forEach(function (x) { t.push("・" + x[0] + "：" + from(x[1], x[2])); });
      if (r.care) t.push("・月々のお手入れ（" + r.n + "つの係）：月" + yen(r.month));
      t.push("作るときに1回だけ：" + from(r.once, r.more), "毎月：" + yen(r.month), "", "");
      try { sessionStorage.setItem(RYO, JSON.stringify({ text: t.join("\n"), ticks: r.ticks })); } catch (e) { /* 使えない設定のときは渡さない */ }
    });

    /* 狭い画面：下に出る合計の帯に、キーボードで移った欄が隠れないようにする */
    ryo.addEventListener("focusin", function (e) {
      if (bar.hidden || bar.contains(e.target) || !e.target.matches("input:focus-visible")) return;
      var over = e.target.closest("label").getBoundingClientRect().bottom - bar.getBoundingClientRect().top;
      if (over > 0 && bar.offsetHeight) window.scrollBy(0, over + 16);
    });
    ryo.addEventListener("change", show);
    window.addEventListener("pageshow", show);
    document.querySelector(".ryo-nojs").hidden = true;
    ryo.hidden = false;
    show();
  });
  if (document.getElementById("contact-form")) {
    try {
      var chosen = JSON.parse(sessionStorage.getItem(RYO) || "null"), message = document.getElementById("f-message");
      sessionStorage.removeItem(RYO);
      if (chosen && !message.value) message.value = chosen.text;
      each(chosen ? chosen.ticks : [], function (t) {
        var with_ = document.getElementById("f-kk-" + t[0]);
        if (with_) with_.checked = true;
        else each(document.querySelectorAll('#contact-form [name^="メニュー："]'), function (b) { if (t[1].indexOf(b.name.replace("メニュー：", "")) >= 0) b.checked = true; });
      });
    } catch (e) { /* 使えない設定のときは、空のまま */ }
  }

  /* ---------- お品書き：「相談に入れる」を押すと、フォームの同じメニューに印が付く ---------- */
  (function () {
    var adds = Array.prototype.slice.call(document.querySelectorAll(".dish__add"));
    var bar = document.querySelector(".picked");
    if (!adds.length || !bar) return;
    var text = bar.querySelector(".picked__text");
    var show = function () {
      var n = 0, sum = 0, more = false, set = Number(bar.getAttribute("data-set"));
      adds.forEach(function (b) {
        var on = document.getElementById(b.getAttribute("data-menu")).checked;
        if (on) { n++; sum += Number(b.getAttribute("data-yen")); more = more || b.hasAttribute("data-more"); }
        b.setAttribute("aria-pressed", on ? "true" : "false");
        b.closest(".dish").classList.toggle("is-picked", on);
      });
      bar.hidden = !n;
      var hint = n === adds.length ? "まるごとなら" + yen(set) + "です。"
        : sum > set ? "6つまるごとのほうが安く、" + yen(set) + "です。"
        : sum === set ? "同じ金額で、6つまるごと頼めます。"
        : set - sum <= 10000 ? "あと" + yen(set - sum) + "で、6つまるごと頼めます。" : "";
      text.textContent = n ? n + "つ選びました。" + (n === adds.length ? "" : "合わせて" + yen(sum) + (more ? "〜" : "") + "です。") + hint : "";
    };
    adds.forEach(function (b) {
      var box = document.getElementById(b.getAttribute("data-menu"));
      b.hidden = false;
      b.addEventListener("click", function () { box.checked = !box.checked; show(); });
      box.addEventListener("change", show);
    });
    show();
  })();

  /* ---------- 係のタブ：横に長くて見切れる画面では、いま見ている係が見える所まで寄せておく ---------- */
  each(document.querySelectorAll(".tabs__list"), function (list) {
    var me = list.querySelector("[aria-current]");
    if (me && list.scrollWidth > list.clientWidth) {
      list.scrollLeft += me.getBoundingClientRect().left - list.getBoundingClientRect().left - (list.clientWidth - me.offsetWidth) / 2;
    }
  });

  /* ---------- キーボードで移った部品の上の端が、固定ヘッダーに隠れないようにする ----------
     画面の中にもう見えている部品へ移るときは、ブラウザがページを動かさないことがあり、CSS の余白の指定だけでは足りない */
  document.addEventListener("focusin", function (e) {
    var bar = document.querySelector(".site-header");
    if (!bar || bar.contains(e.target) || !e.target.matches(":focus-visible")) return;
    var gap = e.target.getBoundingClientRect().top - bar.getBoundingClientRect().bottom;
    if (gap < 0) window.scrollBy(0, gap - 16);
  });

  /* ---------- コピーライトの年 ---------- */
  each(document.querySelectorAll(".js-year"), function (el) {
    var y = new Date().getFullYear();
    if (y > parseInt(el.textContent, 10)) el.textContent = String(y);
  });
})();
