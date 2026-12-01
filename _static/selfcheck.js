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
