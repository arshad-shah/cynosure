// The page's own key handling: counts plain keys it hears, so a test can prove the extension does not swallow them.
let heard = 0;
document.addEventListener("keydown", (event) => {
  if (event.key === "j") document.documentElement.dataset.pageKeys = String(++heard);
});

// Every CSP violation on the page, the extension's included: the test expects none.
const violations = [];
document.addEventListener("securitypolicyviolation", (event) => {
  violations.push(`${event.violatedDirective} ${event.blockedURI}`);
  document.documentElement.dataset.cspViolations = violations.join("\n");
});
