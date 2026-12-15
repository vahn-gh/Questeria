module.exports = {
  preset: '@react-native/jest-preset',
  // MobX resolves to its ESM builds under the react-native export condition; uuid ships only ESM.
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?|mobx(-react-lite)?|uuid)/)',
  ],
  testMatch: ['<rootDir>/{__tests__,src}/**/*.{spec,test}.{js,jsx,ts,tsx}'],
  moduleNameMapper: {
    '^@types(.*)$': ['src/@types/*'],
    '^assets(.*)$': '<rootDir>/src/assets$1',
    '^shared(.*)$': '<rootDir>/src/shared$1',
    '^tests(.*)$': '<rootDir>/__tests__$1',
    '^src(.*)$': '<rootDir>/src$1',
  },
  setupFilesAfterEnv: ['<rootDir>/__tests__/setup-tests.ts'],
}
