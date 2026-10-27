const origin = process.env.PERFORMANCE_ORIGIN ?? "http://127.0.0.1:3100";
for (const route of ["services", "portfolio", "about", "blog", "contact"]) {
  process.env.PERFORMANCE_URL = new URL(`/${route}`, origin).href;
  process.env.PERFORMANCE_REPORT_PREFIX = `pages/${route}-`;
  await import(`./performance.mjs?route=${route}`);
}
