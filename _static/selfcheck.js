/*
 * Nittany Español self-checks.
 *
 * Three block types, all keyboard operable, with feedback in aria-live regions:
 *   .sc-mc    multiple choice: buttons; one has data-correct; each may carry data-fb
 *   .sc-poll  opinion items: no right answer; the block's data-fb is shown after a choice
 *   .sc-fill  text inputs or selects with data-answer="a|b" and optional data-hint
 *
 * Fill-in scoring follows SBLP exam rules: 1 point per blank, 0.75 when the only
 * problem is a missing or misplaced written accent (á é í ó ú ü). The tilde on ñ is
 * treated as a letter, not an accent.
 */
(function () {
  "use strict";

  var SPANISH = ".es, .c-s, .c-v, .c-e, .c-q";

  function tagSpanish(root) {
    (root || document).querySelectorAll(SPANISH).forEach(function (el) {
      if (!el.hasAttribute("lang")) el.setAttribute("lang", "es");
    });
  }

  function norm(text, dropAccents) {
    var s = (text || "").normalize("NFC").toLowerCase().trim();
    s = s.replace(/^[¿¡"'\s]+/, "").replace(/[?!.,;:"'\s]+$/, "").replace(/\s+/g, " ");
    if (dropAccents) {
      s = s.normalize("NFD").replace(/[́̈]/g, "").normalize("NFC");
    }
    return s;
  }

  function gradeOne(field) {
    var answers = (field.getAttribute("data-answer") || "").split("|");
    var value = field.value;
    if (!norm(value)) return { score: 0, state: "empty", answer: answers[0] };
    for (var i = 0; i < answers.length; i++) {
      if (norm(value) === norm(answers[i])) return { score: 1, state: "correct", answer: answers[i] };
    }
    for (var j = 0; j < answers.length; j++) {
      if (norm(value, true) === norm(answers[j], true)) return { score: 0.75, state: "accent", answer: answers[j] };
    }
    return { score: 0, state: "wrong", answer: answers[0] };
  }

  function feedbackFor(field) {
    var fb = field._scFeedback;
    if (!fb) {
      fb = document.createElement("span");
      fb.className = "sc-fb";
      fb.setAttribute("aria-live", "polite");
      var item = field.closest("li") || field.parentNode;
      item.appendChild(fb);
      field._scFeedback = fb;
    }
    return fb;
  }

  function label(field, fields) {
    var item = field.closest("li");
    if (!item) return "";
    var inItem = Array.prototype.filter.call(fields, function (f) { return item.contains(f); });
    return inItem.length > 1 ? "Blank " + (inItem.indexOf(field) + 1) + ": " : "";
  }

  function fmt(n) { return (Math.round(n * 100) / 100).toString(); }

  function checkFill(block) {
    var fields = block.querySelectorAll("[data-answer]");
    var total = 0;
    fields.forEach(function (field) {
      var r = gradeOne(field);
      var fb = feedbackFor(field);
      var prefix = label(field, fields);
      field.classList.remove("is-correct", "is-accent", "is-wrong");
      if (r.state === "correct") {
        field.classList.add("is-correct");
        fb.textContent = prefix + "✓ Correct.";
      } else if (r.state === "accent") {
        field.classList.add("is-accent");
        fb.textContent = prefix + "◐ Right word, check the accent: " + r.answer + ". On the exam: 0.75 of 1 point.";
      } else {
        field.classList.add("is-wrong");
        var hint = field.getAttribute("data-hint");
        fb.textContent = prefix + (r.state === "empty" ? "✗ Blank. " : "✗ Not yet. ") + (hint || "Reread the rule above and try again.");
      }
      fb.className = "sc-fb sc-fb-" + r.state;
      total += r.score;
    });
    var out = block.querySelector(".sc-score");
    if (out) {
      out.textContent = "Score: " + fmt(total) + " of " + fields.length + (fields.length === 1 ? " point" : " points") +
        " (exam scoring: 1 per blank, 0.75 with a missing or misplaced accent).";
    }
  }

  function showFill(block) {
    var fields = block.querySelectorAll("[data-answer]");
    fields.forEach(function (field) {
      var fb = feedbackFor(field);
      var answers = field.getAttribute("data-answer").split("|");
      fb.textContent = label(field, fields) + "Answer: " + answers.join(" or ") + ".";
      fb.className = "sc-fb sc-fb-shown";
    });
  }

  function resetFill(block) {
    block.querySelectorAll("[data-answer]").forEach(function (field) {
      if (field.tagName === "SELECT") field.selectedIndex = 0; else field.value = "";
      field.classList.remove("is-correct", "is-accent", "is-wrong");
      if (field._scFeedback) { field._scFeedback.textContent = ""; field._scFeedback.className = "sc-fb"; }
    });
    var out = block.querySelector(".sc-score");
    if (out) out.textContent = "";
    var first = block.querySelector("[data-answer]");
    if (first) first.focus();
  }

  function chooseMC(btn) {
    var q = btn.closest(".sc-q");
    var fb = q.querySelector(".sc-fb");
    var correct = btn.hasAttribute("data-correct");
    btn.setAttribute("aria-pressed", "true");
    btn.classList.add(correct ? "is-correct" : "is-wrong");
    var msg = btn.getAttribute("data-fb") || "";
    fb.textContent = (correct ? "✓ Correct. " : "✗ Not quite. ") + msg;
    fb.className = "sc-fb " + (correct ? "sc-fb-correct" : "sc-fb-wrong");
    if (correct) {
      q.querySelectorAll(".sc-opt").forEach(function (b) { b.disabled = true; });
    }
  }

  function choosePoll(btn) {
    var q = btn.closest(".sc-q");
    q.querySelectorAll(".sc-opt").forEach(function (b) { b.setAttribute("aria-pressed", b === btn ? "true" : "false"); });
    var block = btn.closest(".sc-poll");
    var fb = q.querySelector(".sc-fb");
    fb.textContent = q.getAttribute("data-fb") || block.getAttribute("data-fb") || "Gracias.";
    fb.className = "sc-fb sc-fb-shown";
  }

  document.addEventListener("click", function (e) {
    var t = e.target.closest("button");
    if (!t) return;
    var block = t.closest(".sc");
    if (!block) return;
    if (t.classList.contains("sc-opt")) {
      if (block.classList.contains("sc-poll")) choosePoll(t); else chooseMC(t);
    } else if (t.classList.contains("sc-check")) {
      checkFill(block);
    } else if (t.classList.contains("sc-show")) {
      showFill(block);
    } else if (t.classList.contains("sc-reset")) {
      resetFill(block);
    }
  });

  document.addEventListener("keydown", function (e) {
    if (e.key !== "Enter") return;
    var field = e.target;
    if (!field.matches || !field.matches(".sc-fill input[data-answer]")) return;
    e.preventDefault();
    checkFill(field.closest(".sc"));
  });

  function landmarks() {
    // Theme fix: the sidebar's book title sits outside any landmark.
    var side = document.querySelector(".bd-sidebar-primary");
    if (side && !side.hasAttribute("role")) {
      side.setAttribute("role", "complementary");
      side.setAttribute("aria-label", "Book navigation");
    }
  }

  function init() { tagSpanish(); landmarks(); }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

/* ===== Number builder and gender sort ===== */
(function () {
  "use strict";
  var U = ["cero","uno","dos","tres","cuatro","cinco","seis","siete","ocho","nueve","diez","once","doce","trece","catorce","quince","dieciséis","diecisiete","dieciocho","diecinueve","veinte","veintiuno","veintidós","veintitrés","veinticuatro","veinticinco","veintiséis","veintisiete","veintiocho","veintinueve"];
  var T = ["","","","treinta","cuarenta","cincuenta","sesenta","setenta","ochenta","noventa"];
  var H = ["","ciento","doscientos","trescientos","cuatrocientos","quinientos","seiscientos","setecientos","ochocientos","novecientos"];

  function below100(n, apoc) {
    var w = n < 30 ? U[n] : T[Math.floor(n / 10)] + (n % 10 ? " y " + U[n % 10] : "");
    if (apoc) w = w.replace(/veintiuno$/, "veintiún").replace(/(^| )uno$/, "$1un");
    return w;
  }
  function hundreds(n) { return n === 100 ? "cien" : H[Math.floor(n / 100)]; }
  function below1000(n, apoc) {
    if (n === 100) return "cien";
    var parts = [];
    if (n >= 100) parts.push(H[Math.floor(n / 100)]);
    if (n % 100) parts.push(below100(n % 100, apoc));
    return parts.join(" ");
  }
  function blocks(n) {
    if (n === 0) return [{ k: "k-diez", l: "ones", w: "cero" }];
    var out = [], m = Math.floor(n / 1e6), th = Math.floor((n % 1e6) / 1000), r = n % 1000;
    if (m) out.push({ k: "k-mill", l: "millions", w: m === 1 ? "un millón" : below1000(m, true) + " millones" });
    if (th) out.push({ k: "k-mil", l: "thousands", w: th === 1 ? "mil" : below1000(th, true) + " mil" });
    if (r >= 100) out.push({ k: "k-cien", l: "hundreds", w: r === 100 ? "cien" : H[Math.floor(r / 100)] });
    if (r % 100) out.push({ k: "k-diez", l: "tens and ones", w: below100(r % 100, false) });
    return out;
  }
  function notes(n, text) {
    var list = [], m;
    if ((m = text.match(/quinientos|setecientos|novecientos/g))) list.push("Irregular hundreds: " + m.join(", ") + ".");
    if ((m = text.match(/dieciséis|veintidós|veintitrés|veintiséis|veintiún|millón/g))) list.push("Written accent: " + m.join(", ") + ".");
    if (/veintiún mil|(^| )un mil/.test(text)) list.push("Uno shortens to un before mil.");
    if (/millones/.test(text)) list.push("Millones is plural and has no accent.");
    if (n % 1000 === 100) list.push("Cien is exactly 100.");
    else if (/ciento/.test(text)) list.push("Ciento is used for 101 to 199.");
    if (/ y /.test(text)) list.push("Y joins tens and ones only, never hundreds and tens.");
    if (n >= 1000 && Math.floor((n % 1e6) / 1000) === 1) list.push("Mil never takes un: 1.000 is mil.");
    return list;
  }
  function esc(t) { return String(t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  function runTool(tool) {
    var inp = tool.querySelector("input"), err = tool.querySelector(".nt-err"), words = tool.querySelector(".nt-words"),
        bl = tool.querySelector(".nt-blocks"), nt = tool.querySelector(".nt-notes");
    var raw = inp.value.replace(/[\s.,]/g, "");
    if (raw === "") { err.textContent = "Enter a number first."; words.textContent = ""; bl.innerHTML = ""; nt.innerHTML = ""; return; }
    if (!/^\d+$/.test(raw) || Number(raw) > 2000000) { err.textContent = "Use digits only, from 0 to 2,000,000."; words.textContent = ""; bl.innerHTML = ""; nt.innerHTML = ""; return; }
    err.textContent = "";
    var n = Number(raw), b = blocks(n), text = b.map(function (x) { return x.w; }).join(" ");
    words.textContent = String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".") + " = " + text;
    bl.innerHTML = b.map(function (x) { return '<span class="blk ' + x.k + '"><small>' + x.l + "</small>" + esc(x.w) + "</span>"; }).join('<span class="eq">+</span>');
    nt.innerHTML = notes(n, text).map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("");
  }

  function sortPick(btn) {
    var li = btn.closest("li"), box = btn.closest("[data-sort]"), fb = box.querySelector(".sort-fb");
    var pick = btn.getAttribute("data-pick"), g = li.getAttribute("data-g"), w = li.querySelector(".w").textContent, why = li.getAttribute("data-why");
    if (pick === g) {
      var next = li.nextElementSibling;
      var done = document.createElement("li");
      done.setAttribute("lang", "es"); done.textContent = g + " " + w;
      box.querySelector(".bin-" + g).appendChild(done);
      li.remove();
      fb.textContent = "✓ " + g + " " + w + ". " + why; fb.className = "sort-fb ok";
      var focusBtn = (next || box.querySelector(".sort-pool li")) ? (next || box.querySelector(".sort-pool li")).querySelector("button") : box.querySelector(".sort-reset");
      if (focusBtn) focusBtn.focus();
    } else {
      li.classList.add("is-wrong");
      fb.textContent = "✗ Not " + pick + " " + w + ". " + why; fb.className = "sort-fb bad";
    }
    var left = box.querySelectorAll(".sort-pool li").length, total = Number(box.getAttribute("data-total"));
    box.querySelector(".sort-score").textContent = (total - left) + " of " + total + " sorted" + (left === 0 ? ". ¡Excelente!" : ".");
  }

  function init() {
    document.querySelectorAll("[data-numtool]").forEach(function (tool) {
      var inp = tool.querySelector("input");
      inp.addEventListener("input", function () { runTool(tool); });
      runTool(tool);
    });
    document.querySelectorAll("[data-sort]").forEach(function (box) {
      box._initial = box.querySelector(".sort-pool").innerHTML;
      box.setAttribute("data-total", box.querySelectorAll(".sort-pool li").length);
      box.addEventListener("click", function (e) {
        var b = e.target.closest("button"); if (!b) return;
        if (b.hasAttribute("data-pick")) sortPick(b);
        else if (b.classList.contains("sort-reset")) {
          box.querySelector(".sort-pool").innerHTML = box._initial;
          box.querySelector(".bin-el").innerHTML = ""; box.querySelector(".bin-la").innerHTML = "";
          box.querySelector(".sort-fb").textContent = ""; box.querySelector(".sort-score").textContent = "";
          var f = box.querySelector(".sort-pool button"); if (f) f.focus();
        }
      });
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
