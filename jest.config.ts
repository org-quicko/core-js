import type { Config } from "jest";

const sharedConfig: Config = {
	preset: "ts-jest/presets/default-esm",
	testEnvironment: "node",
	coveragePathIgnorePatterns: ["node_modules", "dist"],
	modulePathIgnorePatterns: ["./node_modules", "./dist/"],
	extensionsToTreatAsEsm: [".ts"],
	moduleNameMapper: {
		"^(\\.{1,2}/.*)\\.js$": "$1",
	},
	transform: {
		"^.+\\.tsx?$": ["ts-jest", { useESM: true }],
	},
	moduleFileExtensions: ["ts", "js", "json"],
};

const config: Config = {
	collectCoverage: true,
	watchAll: false,
	testTimeout: 30000,
	projects: [
		{
			...sharedConfig,
			displayName: "core",
			testPathIgnorePatterns: ["[/\\\\]tests[/\\\\]cache[/\\\\]"],
		},
		{
			...sharedConfig,
			displayName: "cache",
			testMatch: ["<rootDir>/tests/cache/**/*.test.ts"],
			transform: {
				"^.+\\.tsx?$": ["ts-jest", {
					useESM: true,
					tsconfig: { experimentalDecorators: false, emitDecoratorMetadata: false },
				}],
			},
		},
	],
};

export default config;
