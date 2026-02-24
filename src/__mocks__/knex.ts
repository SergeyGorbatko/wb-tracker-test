// @ts-nocheck
import { jest } from "@jest/globals";

const mockInsert = jest.fn();
const mockOnConflict = jest.fn();
const mockMerge = jest.fn();
const mockWhere = jest.fn();
const mockSelect = jest.fn();

const mockKnex = jest.fn((table) => {
    const chain = {
        insert: mockInsert.mockReturnThis(),
        onConflict: mockOnConflict.mockReturnThis(),
        merge: mockMerge.mockResolvedValue({}),
        where: mockWhere.mockReturnThis(),
        select: mockSelect.mockResolvedValue([]),
    };
    return chain;
});

// Mock transaction function - trx needs to be callable as trx("table")
const mockTransaction = jest.fn(async (callback) => {
    const mockTrx = jest.fn((table) => ({
        insert: mockInsert.mockReturnThis(),
        onConflict: mockOnConflict.mockReturnThis(),
        merge: mockMerge.mockResolvedValue({}),
        where: mockWhere.mockReturnThis(),
        select: mockSelect.mockResolvedValue([]),
    }));
    return callback(mockTrx);
});

mockKnex.transaction = mockTransaction;

// Export mocks for test access
export const mocks = {
    mockInsert,
    mockOnConflict,
    mockMerge,
    mockWhere,
    mockSelect,
    mockTransaction,
};

export default mockKnex;
