"use strict";

(function initializeBrandGuard() {
  const forbiddenPatterns = [
    /coca[\s-]*cola hbc/i,
    /cchbc/i,
    /cch[\s_-]*logo/i,
    /coca-cola\.com/i,
    /#e41e2b/i,
    /bressay display/i,
  ];

  function findings(value, source = "content") {
    const text = String(value ?? "");
    return forbiddenPatterns
      .filter((pattern) => pattern.test(text))
      .map((pattern) => ({ source, pattern: String(pattern) }));
  }

  function assertNeutral(value, source = "content") {
    const matches = findings(value, source);
    if (matches.length) {
      throw new Error(`CCH branding is forbidden in ${source}: ${matches[0].pattern}`);
    }
  }

  window.OntologyBrandGuard = Object.freeze({ assertNeutral, findings });
})();
