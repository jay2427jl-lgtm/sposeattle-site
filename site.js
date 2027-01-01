(function () {
  document.documentElement.classList.add("js");

  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");

  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  if (document.querySelector("[data-hero-scene]")) {
    var loadHero = function () {
      import("/hero.js").catch(function () {});
    };
    var scheduleHero = function () {
      if ("requestIdleCallback" in window) {
        requestIdleCallback(loadHero, { timeout: 1600 });
      } else {
        setTimeout(loadHero, 1);
      }
    };
    if (document.readyState === "complete") {
      scheduleHero();
    } else {
      window.addEventListener("load", scheduleHero);
    }
  }

  var form = document.getElementById("inquiry-form");
  if (!form) return;

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    if (!form.reportValidity()) return;

    var data = new FormData(form);
    var lines = [
      "Name: " + (data.get("name") || ""),
      "Email: " + (data.get("email") || ""),
      "Phone: " + (data.get("phone") || ""),
      "Company / Organization: " + (data.get("company") || ""),
      "I am a...: " + (data.get("role") || ""),
      "Building City or County: " + (data.get("location") || ""),
      "",
      "Project Details & Timeline:",
      data.get("details") || ""
    ];

    var subject = "SPO inquiry from " + (data.get("name") || "website visitor");
    window.location.href =
      "mailto:jason@sposeattle.com?subject=" +
      encodeURIComponent(subject) +
      "&body=" +
      encodeURIComponent(lines.join("\n"));

    var status = document.getElementById("form-status");
    if (status) {
      status.hidden = false;
      status.textContent =
        "Your email app should open with this inquiry addressed to jason@sposeattle.com. If it does not, email jason@sposeattle.com or call (425) 470-3197.";
    }
  });
})();
