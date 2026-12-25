// The gtag.js bootstrap. It reads the measurement ID from the gtag.js <script>
// URL in index.html, the one place scripts/inject-env.js has to substitute it.
window.dataLayer = window.dataLayer || [];
function gtag() {
  dataLayer.push(arguments);
}
gtag("js", new Date());

gtag(
  "config",
  new URL(
    document.querySelector('script[src*="/gtag/js?id="]').src,
  ).searchParams.get("id"),
);
