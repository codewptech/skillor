# Browser verification

Run these commands from the repository root.

    npm ci
    npm exec --no -- prisma generate
    npm run typecheck
    npm run build
    npm exec --no -- playwright install chromium
    npm run test:browser
    npm run test:a11y

Set PLAYWRIGHT_CHROMIUM_EXECUTABLE to a compatible installed Chromium if using
a system browser. The runner starts its own built server on loopback port 3010
with synthetic Auth0 settings and a loopback PostgreSQL URL.

Browser smoke verifies the health response, homepage rendering, reflow and
console errors. The separate accessibility command reports WCAG 2.0 and 2.1
A/AA axe violations on the homepage. Sign-in and database operations require
separate tests.
