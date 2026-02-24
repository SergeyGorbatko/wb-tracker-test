import knex from "#postgres/knex.js";
import dayjs from "dayjs";
import { TariffsBoxResponse, TariffsBoxWarehouse } from "#types/tariffs-box.js";
import { updateStocksCoefs } from "#services/google-sheets.js";
import axios from "axios";
import env from "#config/env/env.js";
import { TariffFetchError, TariffSaveError, GoogleSheetsExportError, DatabaseError } from "#errors/index.js";
import { apiLogger, dbLogger, jobLogger, errorLogger } from "#utils/logger.js";

const AxiosError = axios.AxiosError;

export interface TariffJobResult {
    savedCount: number;
    exportedSpreadsheets: string[];
    failedSpreadsheets: { spreadsheetId: string; error: unknown }[];
    errors?: Array<{ type: string; message: string; code?: string }>;
}

export interface FetchTariffsParams {
    date?: string;
    retryCount?: number;
}

const DEFAULT_RETRY_COUNT = 3;
const RETRY_DELAY_MS = 1000;
const RATE_LIMIT_DELAY_MS = 5000; // 5 seconds for rate limit

async function delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchWithRetry<T>(fetchFn: () => Promise<T>, retryCount: number, operationName: string): Promise<T> {
    let lastError: unknown;

    for (let attempt = 1; attempt <= retryCount; attempt++) {
        try {
            apiLogger.info(`Attempting ${operationName} (attempt ${attempt}/${retryCount})`);
            const result = await fetchFn();
            apiLogger.info(`${operationName} succeeded on attempt ${attempt}`);
            return result;
        } catch (error) {
            lastError = error;
            const isAxiosError = error instanceof AxiosError;
            const status = isAxiosError ? error.response?.status : "unknown";
            const isRateLimit = status === 429;

            errorLogger.error(`${operationName} failed (attempt ${attempt}/${retryCount}):`, {
                message: error instanceof Error ? error.message : String(error),
                status,
                attempt,
            });

            if (attempt < retryCount) {
                // For rate limit (429), use longer delay
                const delayMs = isRateLimit ? RATE_LIMIT_DELAY_MS : RETRY_DELAY_MS * Math.pow(2, attempt - 1);

                apiLogger.warn(`Retrying ${operationName} in ${delayMs}ms... ${isRateLimit ? "(Rate limit detected)" : ""}`);
                await delay(delayMs);
            }
        }
    }

    throw lastError;
}

export async function fetchTariffs(params?: FetchTariffsParams): Promise<TariffsBoxResponse> {
    const date = params?.date ?? dayjs().format("YYYY-MM-DD");
    const retryCount = params?.retryCount ?? DEFAULT_RETRY_COUNT;
    const url = "https://common-api.wildberries.ru/api/v1/tariffs/box";

    try {
        apiLogger.info(`Fetching tariffs for date: ${date}`);

        const headers = env.WB_API_KEY
            ? { Authorization: `Bearer ${env.WB_API_KEY}` }
            : {};

        const response = await fetchWithRetry(
            async () =>
                axios.get<TariffsBoxResponse>(url, {
                    params: { date },
                    timeout: 30000,
                    headers,
                }),
            retryCount,
            "fetch tariffs",
        );

        apiLogger.info(`Successfully fetched tariffs for ${response.data.response.data.warehouseList.length} warehouses`);
        return response.data;
    } catch (error) {
        const fetchError = new TariffFetchError(`Failed to fetch tariffs from ${url}`, {
            code: "TARIFF_API_ERROR",
            originalError: error,
            url,
        });
        errorLogger.error("Tariff fetch error:", fetchError);
        throw fetchError;
    }
}

export async function saveTariffs(dtNextBox: string, dtTillMax: string, data: TariffsBoxWarehouse[]): Promise<number> {
    const recordDate = dayjs().format("YYYY-MM-DD");
    const now = new Date().toISOString();

    try {
        dbLogger.info(`Starting to save ${data.length} warehouse tariffs for ${recordDate}`);

        const tariffsData = data.map((warehouse) => ({
            record_date: recordDate,
            dt_next_box: dtNextBox,
            dt_till_max: dtTillMax,
            box_delivery_base: warehouse.boxDeliveryBase,
            box_delivery_coef_expr: warehouse.boxDeliveryCoefExpr,
            box_delivery_liter: warehouse.boxDeliveryLiter,
            box_delivery_marketplace_base: warehouse.boxDeliveryMarketplaceBase,
            box_delivery_marketplace_coef_expr: warehouse.boxDeliveryMarketplaceCoefExpr,
            box_delivery_marketplace_liter: warehouse.boxDeliveryMarketplaceLiter,
            box_storage_base: warehouse.boxStorageBase,
            box_storage_coef_expr: warehouse.boxStorageCoefExpr,
            box_storage_liter: warehouse.boxStorageLiter,
            geo_name: warehouse.geoName,
            warehouse_name: warehouse.warehouseName,
            updated_at: now,
        }));

        await knex.transaction(async (trx) => {
            for (const tariff of tariffsData) {
                await trx("tariffs")
                    .insert(tariff)
                    .onConflict(["record_date", "geo_name", "warehouse_name"])
                    .merge({
                        ...tariff,
                        updated_at: now,
                    });
            }
        });

        dbLogger.info(`Successfully saved ${data.length} warehouse tariffs`);
        return data.length;
    } catch (error) {
        const saveError = new TariffSaveError("Failed to save tariffs to database", {
            code: "TARIFF_DB_ERROR",
            originalError: error,
            warehouseData: { count: data.length, recordDate },
        });
        errorLogger.error("Tariff save error:", saveError);
        throw saveError;
    }
}

export async function exportToGoogleSheets(): Promise<{
    exported: string[];
    failed: { spreadsheetId: string; error: unknown }[];
}> {
    const recordDate = dayjs().format("YYYY-MM-DD");
    const exported: string[] = [];
    const failed: { spreadsheetId: string; error: unknown }[] = [];

    try {
        dbLogger.info(`Exporting tariffs for ${recordDate} to Google Sheets`);

        const spreadsheets = await knex("spreadsheets").select("spreadsheet_id");
        const tariffs = await knex("tariffs").where("record_date", recordDate);

        dbLogger.info(`Found ${spreadsheets.length} spreadsheets and ${tariffs.length} tariff records`);

        if (tariffs.length === 0) {
            dbLogger.warn("No tariff records found for export");
            return { exported, failed };
        }

        for (const { spreadsheet_id } of spreadsheets) {
            try {
                dbLogger.info(`Exporting to spreadsheet: ${spreadsheet_id}`);
                await updateStocksCoefs(spreadsheet_id, tariffs);
                exported.push(spreadsheet_id);
                dbLogger.info(`Successfully exported to spreadsheet: ${spreadsheet_id}`);
            } catch (error) {
                const exportError = new GoogleSheetsExportError(`Failed to export to spreadsheet ${spreadsheet_id}`, {
                    code: "GOOGLE_SHEETS_EXPORT_FAILED",
                    originalError: error,
                    spreadsheetId: spreadsheet_id,
                });
                errorLogger.error("Google Sheets export error:", exportError);
                failed.push({ spreadsheetId: spreadsheet_id, error });
            }
        }

        dbLogger.info(`Export completed: ${exported.length} succeeded, ${failed.length} failed`);
        return { exported, failed };
    } catch (error) {
        const dbError = new DatabaseError("Failed to fetch data for Google Sheets export", {
            code: "EXPORT_DB_ERROR",
            originalError: error,
        });
        errorLogger.error("Export preparation error:", dbError);
        throw dbError;
    }
}

export async function runTariffJob(): Promise<TariffJobResult> {
    const startTime = Date.now();
    jobLogger.info("Starting tariff job");

    const errors: Array<{ type: string; message: string; code?: string }> = [];
    let savedCount = 0;
    const exportedSpreadsheets: string[] = [];
    const failedSpreadsheets: { spreadsheetId: string; error: unknown }[] = [];

    try {
        // Fetch tariffs
        const response = await fetchTariffs();
        const { dtNextBox, dtTillMax, warehouseList } = response.response.data;

        jobLogger.info(`Fetched tariffs: dtNextBox=${dtNextBox}, dtTillMax=${dtTillMax}, warehouses=${warehouseList.length}`);

        // Save to database
        savedCount = await saveTariffs(dtNextBox, dtTillMax, warehouseList);
        jobLogger.info(`Saved ${savedCount} tariff records to database`);

        // Export to Google Sheets
        const exportResult = await exportToGoogleSheets();
        exportedSpreadsheets.push(...exportResult.exported);
        failedSpreadsheets.push(...exportResult.failed);

        const duration = Date.now() - startTime;
        jobLogger.info(`Tariff job completed in ${duration}ms`);

        return {
            savedCount,
            exportedSpreadsheets,
            failedSpreadsheets,
            errors,
        };
    } catch (error) {
        const duration = Date.now() - startTime;
        jobLogger.error(`Tariff job failed after ${duration}ms`);

        if (error instanceof TariffFetchError) {
            errors.push({ type: "fetch", message: error.message, code: error.code });
        } else if (error instanceof TariffSaveError) {
            errors.push({ type: "save", message: error.message, code: error.code });
        } else if (error instanceof DatabaseError) {
            errors.push({ type: "database", message: error.message, code: error.code });
        } else {
            errors.push({ type: "unknown", message: error instanceof Error ? error.message : String(error) });
        }

        errorLogger.error("Job error:", {
            errors,
            stack: error instanceof Error ? error.stack : undefined,
        });

        return {
            savedCount,
            exportedSpreadsheets,
            failedSpreadsheets,
            errors,
        };
    }
}
