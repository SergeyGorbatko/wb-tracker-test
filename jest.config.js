/** @type {import('jest').Config} */
export default {
    preset: "ts-jest/presets/default-esm",
    testEnvironment: "node",
    extensionsToTreatAsEsm: [".ts"],
    setupFiles: ["<rootDir>/src/__tests__/setup.ts"],
    moduleNameMapper: {
        "^#postgres/knex\\.js$": "<rootDir>/src/__mocks__/knex.ts",
        "^#services/google-sheets\\.js$": "<rootDir>/src/__mocks__/google-sheets.ts",
        "^#services/tariff-service\\.js$": "<rootDir>/src/services/tariff-service.ts",
        "^#types/(.*)\\.js$": "<rootDir>/src/types/$1.ts",
        "^#config/(.*)\\.js$": "<rootDir>/src/config/$1.ts",
        "^#errors/(.*)\\.js$": "<rootDir>/src/errors/$1.ts",
        "^#utils/(.*)\\.js$": "<rootDir>/src/utils/$1.ts",
        "^#(.*)$": "<rootDir>/src/$1",
    },
    transform: {
        "^.+\\.tsx?$": [
            "ts-jest",
            {
                useESM: true,
                tsconfig: {
                    module: "esnext",
                    moduleResolution: "node",
                    strict: false,
                    noImplicitAny: false,
                    skipLibCheck: true,
                },
            },
        ],
    },
    testMatch: ["**/__tests__/**/*.test.ts"],
    moduleFileExtensions: ["ts", "js", "json"],
    collectCoverageFrom: ["src/**/*.ts", "!src/**/*.d.ts", "!src/**/__tests__/**"],
};
