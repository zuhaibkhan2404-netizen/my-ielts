export default {
  serverExternalPackages: ["@electric-sql/pglite", "pg"],
  // The first request seeds the database from content/, so ship those files with the server functions.
  outputFileTracingIncludes: { "/**": ["./content/**/*"] },
};
