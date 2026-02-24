// @ts-nocheck
import { jest } from "@jest/globals";

describe("TariffService", () => {
    let saveTariffs;
    let exportToGoogleSheets;
    let runTariffJob;
    let fetchTariffs;
    let mockInsert;
    let mockOnConflict;
    let mockMerge;
    let mockWhere;
    let mockSelect;
    let mockUpdateStocksCoefs;
    let mockAxiosGet;

    beforeAll(async () => {
        // Get mocks from mocked modules
        const knexModule = await import("#postgres/knex.js");
        const sheetsModule = await import("#services/google-sheets.js");
        const service = await import("#services/tariff-service.js");
        
        mockInsert = knexModule.mocks.mockInsert;
        mockOnConflict = knexModule.mocks.mockOnConflict;
        mockMerge = knexModule.mocks.mockMerge;
        mockWhere = knexModule.mocks.mockWhere;
        mockSelect = knexModule.mocks.mockSelect;
        mockUpdateStocksCoefs = sheetsModule.updateStocksCoefs;
        
        saveTariffs = service.saveTariffs;
        exportToGoogleSheets = service.exportToGoogleSheets;
        runTariffJob = service.runTariffJob;
        fetchTariffs = service.fetchTariffs;
        
        // Get axios mock from global
        mockAxiosGet = global.mockAxiosGet;
    });

    beforeEach(() => {
        jest.clearAllMocks();
        mockInsert.mockClear().mockReturnThis();
        mockOnConflict.mockClear().mockReturnThis();
        mockMerge.mockClear().mockResolvedValue({});
    });

    describe("fetchTariffs", () => {
        const mockResponse = {
            response: {
                data: {
                    dtNextBox: "2026-02-25",
                    dtTillMax: "2026-03-01",
                    warehouseList: [],
                },
            },
        };

        it("should fetch tariffs from API", async () => {
            mockAxiosGet.mockResolvedValue({ data: mockResponse });

            const result = await fetchTariffs();

            expect(mockAxiosGet).toHaveBeenCalledWith(
                "https://common-api.wildberries.ru/api/v1/tariffs/box",
                { params: { date: "2026-02-24" }, timeout: 30000, headers: {} }
            );
            expect(result).toEqual(mockResponse);
        });

        it("should use provided date parameter", async () => {
            mockAxiosGet.mockResolvedValue({ data: mockResponse });

            await fetchTariffs({ date: "2026-02-20" });

            expect(mockAxiosGet).toHaveBeenCalledWith(
                "https://common-api.wildberries.ru/api/v1/tariffs/box",
                { params: { date: "2026-02-20" }, timeout: 30000, headers: {} }
            );
        });
    });

    describe("saveTariffs", () => {
        const mockWarehouses = [
            {
                boxDeliveryBase: "100",
                boxDeliveryCoefExpr: "1.5",
                boxDeliveryLiter: "0.5",
                boxDeliveryMarketplaceBase: "50",
                boxDeliveryMarketplaceCoefExpr: "1.2",
                boxDeliveryMarketplaceLiter: "0.3",
                boxStorageBase: "10",
                boxStorageCoefExpr: "0.1",
                boxStorageLiter: "0.05",
                geoName: "Москва",
                warehouseName: "Москва основной",
            },
            {
                boxDeliveryBase: "150",
                boxDeliveryCoefExpr: "1.8",
                boxDeliveryLiter: "0.7",
                boxDeliveryMarketplaceBase: "75",
                boxDeliveryMarketplaceCoefExpr: "1.4",
                boxDeliveryMarketplaceLiter: "0.4",
                boxStorageBase: "15",
                boxStorageCoefExpr: "0.15",
                boxStorageLiter: "0.08",
                geoName: "Санкт-Петербург",
                warehouseName: "СПб склад",
            },
        ];

        it("should save tariffs to database", async () => {
            const result = await saveTariffs("2026-02-25", "2026-03-01", mockWarehouses);

            expect(result).toBe(2);
            expect(mockInsert).toHaveBeenCalledTimes(2);
            expect(mockOnConflict).toHaveBeenCalledWith(["record_date", "geo_name", "warehouse_name"]);
        });

        it("should use upsert with onConflict merge", async () => {
            await saveTariffs("2026-02-25", "2026-03-01", mockWarehouses);

            expect(mockOnConflict).toHaveBeenCalledWith(["record_date", "geo_name", "warehouse_name"]);
            expect(mockMerge).toHaveBeenCalled();
        });

        it("should save correct data structure for each warehouse", async () => {
            await saveTariffs("2026-02-25", "2026-03-01", mockWarehouses);

            // Check the first insert call
            expect(mockInsert).toHaveBeenCalledTimes(2);
            const firstCallData = mockInsert.mock.calls[0][0];
            
            expect(firstCallData).toEqual({
                record_date: "2026-02-24",
                dt_next_box: "2026-02-25",
                dt_till_max: "2026-03-01",
                box_delivery_base: "100",
                box_delivery_coef_expr: "1.5",
                box_delivery_liter: "0.5",
                box_delivery_marketplace_base: "50",
                box_delivery_marketplace_coef_expr: "1.2",
                box_delivery_marketplace_liter: "0.3",
                box_storage_base: "10",
                box_storage_coef_expr: "0.1",
                box_storage_liter: "0.05",
                geo_name: "Москва",
                warehouse_name: "Москва основной",
                updated_at: expect.any(String),
            });
        });
    });

    describe("exportToGoogleSheets", () => {
        const mockSpreadsheets = [{ spreadsheet_id: "spreadsheet-1" }, { spreadsheet_id: "spreadsheet-2" }];
        const mockTariffs = [
            {
                record_date: "2026-02-24",
                dt_next_box: "2026-02-25",
                dt_till_max: "2026-03-01",
                geo_name: "Москва",
                warehouse_name: "Москва основной",
                box_delivery_base: "100",
                box_delivery_coef_expr: "1.5",
                box_delivery_liter: "0.5",
                box_delivery_marketplace_base: "50",
                box_delivery_marketplace_coef_expr: "1.2",
                box_delivery_marketplace_liter: "0.3",
                box_storage_base: "10",
                box_storage_coef_expr: "0.1",
                box_storage_liter: "0.05",
            },
        ];

        it("should export tariffs to all spreadsheets", async () => {
            // First call: knex("spreadsheets").select("spreadsheet_id")
            // Second call: knex("tariffs").where(...).select()
            const mockSelect2 = jest.fn().mockResolvedValueOnce(mockTariffs);
            mockSelect.mockResolvedValueOnce(mockSpreadsheets);
            mockWhere.mockReturnValue({ select: mockSelect2 });
            mockUpdateStocksCoefs.mockResolvedValue(undefined);

            const result = await exportToGoogleSheets();

            expect(result.exported).toEqual(["spreadsheet-1", "spreadsheet-2"]);
            expect(result.failed).toEqual([]);
            expect(mockUpdateStocksCoefs).toHaveBeenCalledTimes(2);
        });

        it("should handle export failures gracefully", async () => {
            const mockSelect2 = jest.fn().mockResolvedValueOnce(mockTariffs);
            mockSelect.mockResolvedValueOnce(mockSpreadsheets);
            mockWhere.mockReturnValue({ select: mockSelect2 });
            mockUpdateStocksCoefs
                .mockResolvedValueOnce(undefined)
                .mockRejectedValueOnce(new Error("API error"));

            const result = await exportToGoogleSheets();

            expect(result.exported).toEqual(["spreadsheet-1"]);
            expect(result.failed).toHaveLength(1);
            expect(result.failed[0].spreadsheetId).toBe("spreadsheet-2");
        });

        it("should handle empty spreadsheets list", async () => {
            const mockSelect2 = jest.fn().mockResolvedValueOnce([]);
            mockSelect.mockResolvedValueOnce([]);
            mockWhere.mockReturnValue({ select: mockSelect2 });

            const result = await exportToGoogleSheets();

            expect(result.exported).toEqual([]);
            expect(result.failed).toEqual([]);
        });
    });

    describe("runTariffJob", () => {
        const mockResponse = {
            response: {
                data: {
                    dtNextBox: "2026-02-25",
                    dtTillMax: "2026-03-01",
                    warehouseList: [
                        {
                            boxDeliveryBase: "100",
                            boxDeliveryCoefExpr: "1.5",
                            boxDeliveryLiter: "0.5",
                            boxDeliveryMarketplaceBase: "50",
                            boxDeliveryMarketplaceCoefExpr: "1.2",
                            boxDeliveryMarketplaceLiter: "0.3",
                            boxStorageBase: "10",
                            boxStorageCoefExpr: "0.1",
                            boxStorageLiter: "0.05",
                            geoName: "Москва",
                            warehouseName: "Москва основной",
                        },
                    ],
                },
            },
        };

        it("should run complete tariff job", async () => {
            mockAxiosGet.mockResolvedValue({ data: mockResponse });
            mockUpdateStocksCoefs.mockResolvedValue(undefined);

            const result = await runTariffJob();

            expect(result.savedCount).toBe(1);
            expect(result.exportedSpreadsheets).toEqual([]);
            expect(result.failedSpreadsheets).toEqual([]);
        });

        it("should return failed spreadsheets in result", async () => {
            mockAxiosGet.mockResolvedValue({ data: mockResponse });
            const mockSelect2 = jest.fn().mockResolvedValueOnce([]);
            mockSelect.mockResolvedValueOnce([{ spreadsheet_id: "bad-sheet" }]);
            mockWhere.mockReturnValue({ select: mockSelect2 });
            mockUpdateStocksCoefs.mockRejectedValue(new Error("API error"));

            const result = await runTariffJob();

            expect(result.failedSpreadsheets).toHaveLength(1);
            expect(result.failedSpreadsheets[0].spreadsheetId).toBe("bad-sheet");
        });
    });
});
