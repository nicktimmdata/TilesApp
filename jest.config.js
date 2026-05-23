// Pure-logic unit tests only. Critical Rule #9 — covers cycleCheck and any
// other framework-free logic. We don't run RN component tests or hit
// expo-sqlite from Jest yet; DAOs are verified by dogfooding.
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  testMatch: ['<rootDir>/src/**/*.test.ts'],
  moduleFileExtensions: ['ts', 'js'],
  setupFiles: ['<rootDir>/jest.setup.js'],
};
