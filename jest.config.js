const nextJest = require('next/jest')

const createJestConfig = nextJest({
  dir: './',
})

// Custom test environment that switches based on test file
const customJestConfig = {
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  testEnvironment: '<rootDir>/jest.environment.js', // Custom environment
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/$1',
    '^@prisma/(.*)$': '<rootDir>/node_modules/@prisma/$1',
    '^@prisma/client$': '<rootDir>/node_modules/@prisma/client',
  },
  testMatch: [
    '**/__tests__/**/*.[jt]s?(x)',
    '**/?(*.)+(spec|test).[jt]s?(x)',
  ],
  collectCoverageFrom: [
    'app/**/*.{js,jsx,ts,tsx}',
    'components/**/*.{js,jsx,ts,tsx}',
    'lib/**/*.{js,jsx,ts,tsx}',
    'middleware.ts',
    '!**/*.d.ts',
    '!**/node_modules/**',
    '!**/.next/**',
  ],
  testTimeout: 10000,
  // Use a custom test environment resolver
  testEnvironmentOptions: {
    customExportConditions: [''],
  },
}

module.exports = createJestConfig(customJestConfig)

