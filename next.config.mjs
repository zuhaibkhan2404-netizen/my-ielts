/** The API route reads test files at runtime, so ship them with the serverless function. */
export default { outputFileTracingIncludes: { "/api/evaluate": ["./content/**/*"] } };
