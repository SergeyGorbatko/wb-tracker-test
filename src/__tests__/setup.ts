// @ts-nocheck
import { jest } from "@jest/globals";

// Set test environment variables before any imports
process.env.NODE_ENV = "test";
process.env.POSTGRES_DB = "test_db";
process.env.POSTGRES_USER = "test_user";
process.env.POSTGRES_PASSWORD = "test_password";
process.env.POSTGRES_PORT = "5432";

// Mock axios globally
global.mockAxiosGet = jest.fn();
jest.unstable_mockModule("axios", () => ({
    default: { get: global.mockAxiosGet },
    get: global.mockAxiosGet,
}));

// Mock dayjs to return fixed date - dayjs is a default export
const mockDayjsInstance = {
    format: () => "2026-02-24",
};
const mockDayjs = () => mockDayjsInstance;
mockDayjs.format = () => "2026-02-24";

jest.unstable_mockModule("dayjs", () => ({
    default: mockDayjs,
    __esModule: true,
}));
