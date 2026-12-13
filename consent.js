/**
 * GDPR consent gate + deferred analytics.
 *
 * The problem this fixes: every site loads Google Analytics on first paint,
 * before the visitor can consent. GA sets _ga/_ga_* cookies immediately, which
 * is a straightforward UK GDPR / PECR breach (PECR reg 6: non-essential cookies
 * need prior consent).
 *
 * What this does:
 *   - Blocks GA entirely until consent is given.
 *   - Shows a small, non-annoying banner with Accept / Decline.
 *   - Decline means GA never loads at all (no cookies, no requests).
 *   - Accept loads gtag with Consent Mode v2 defaults set to granted.
 *   - AdSense is treated the same way, since it also sets ad cookies.
 *
 * Usage: put this in <head> BEFORE any gtag/adsbygoogle script, and remove
 * the hard-coded GA loader. Set the measurement ID in data-ga-id on the tag.
 */
(function () {
  "use strict";

  var KEY = "smeddum-consent-v1";
  var GA_ID = document.currentScript && document.currentScript.getAttribute("data-ga-id");
  var ADSENSE = document.currentScript && document.currentScript.getAttribute("data-adsense");

  function stored() {
    try { return localStorage.getItem(KEY); } catch (e) { return null; }
  }
  function save(v) {
    try { localStorage.setItem(KEY, v); } catch (e) {}
  }

  function loadGA() {
    if (!GA_ID) return;
    var s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + GA_ID;
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    gtag("js", new Date());
    gtag("consent", "default", {
      ad_storage: "granted",
      analytics_storage: "granted",
      ad_user_data: "granted",
      ad_personalization: "granted"
    });
    gtag("config", GA_ID, { anonymize_ip: true });
  }

  function loadAdSense() {
    if (!ADSENSE) return;
    var s = document.createElement("script");
    s.async = true;
    s.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=" + ADSENSE;
    s.crossOrigin = "anonymous";
    document.head.appendChild(s);
  }

  function apply(v) {
    if (v === "yes") { loadGA(); loadAdSense(); }
    // "no" loads nothing at all.
  }

  // Consent already given on a previous visit.
  var prior = stored();
  if (prior === "yes" || prior === "no") {
    apply(prior);
    return;
  }

  // Otherwise: default everything to DENIED until told otherwise, then ask.
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
  gtag("consent", "default", {
    ad_storage: "denied",
    analytics_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied"
  });

  function banner() {
    var bar = document.createElement("div");
    bar.setAttribute("role", "dialog");
    bar.setAttribute("aria-label", "Cookie consent");
    bar.style.cssText = [
      "position:fixed", "left:0", "right:0", "bottom:0", "z-index:2147483646",
      "background:#1a1a17", "color:#f6f3ec", "padding:14px 18px",
      "font:14px/1.5 system-ui,-apple-system,Segoe UI,Roboto,sans-serif",
      "display:flex", "flex-wrap:wrap", "gap:12px", "align-items:center",
      "justify-content:center", "box-shadow:0 -2px 12px rgba(0,0,0,.25)"
    ].join(";");

    var text = document.createElement("span");
    text.style.cssText = "flex:1 1 260px;max-width:640px";
    text.textContent = "This site uses cookies to measure traffic. Nothing loads until you choose.";
    bar.appendChild(text);

    function button(label, value, primary) {
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = label;
      b.style.cssText = [
        "cursor:pointer", "padding:8px 16px", "border-radius:6px",
        "border:1px solid " + (primary ? "#2f7d5b" : "#4a4a45"),
        "background:" + (primary ? "#2f7d5b" : "transparent"),
        "color:#f6f3ec", "font:inherit", "font-weight:600"
      ].join(";");
      b.addEventListener("click", function () {
        save(value);
        apply(value);
        bar.remove();
      });
      return b;
    }

    bar.appendChild(button("Decline", "no", false));
    bar.appendChild(button("Accept", "yes", true));
    document.body.appendChild(bar);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", banner);
  } else {
    banner();
  }
})();
