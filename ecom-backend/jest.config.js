/** @type {import('jest').Config} */
module.exports = {
  preset: "ts-jest",
  testEnvironment: "node",
  roots: ["<rootDir>/src"],
  testMatch: ["**/__tests__/**/*.test.ts", "**/*.test.ts"],
  setupFiles: ["<rootDir>/src/test/setup.ts"],
  modulePathIgnorePatterns: ["<rootDir>/dist"],
  collectCoverageFrom: ["src/**/*.ts", "!src/**/*.d.ts", "!src/test/**"],
  coverageDirectory: "coverage",
  verbose: true,
};
