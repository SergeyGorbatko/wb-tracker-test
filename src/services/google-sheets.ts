import { google, Auth } from "googleapis";
import env from "#config/env/env.js";
import dayjs from "dayjs";

const sheets = google.sheets("v4");

export interface TariffData {
    record_date: string;
    dt_next_box: string;
    dt_till_max: string;
    geo_name: string;
    warehouse_name: string;
    box_delivery_base: string;
    box_delivery_coef_expr: string;
    box_delivery_liter: string;
    box_delivery_marketplace_base: string;
    box_delivery_marketplace_coef_expr: string;
    box_delivery_marketplace_liter: string;
    box_storage_base: string;
    box_storage_coef_expr: string;
    box_storage_liter: string;
}

interface ExistingRecord {
    record_date: string;
    geo_name: string;
    warehouse_name: string;
}

async function getAuth() {
    const { GOOGLE_SERVICE_ACCOUNT_EMAIL, GOOGLE_PRIVATE_KEY } = env;

    if (!GOOGLE_SERVICE_ACCOUNT_EMAIL || !GOOGLE_PRIVATE_KEY) {
        throw new Error("Google credentials not configured");
    }

    return new google.auth.GoogleAuth({
        credentials: {
            client_email: GOOGLE_SERVICE_ACCOUNT_EMAIL,
            private_key: GOOGLE_PRIVATE_KEY,
        },
        scopes: ["https://www.googleapis.com/auth/spreadsheets"],
    });
}

function createRecordKey(tariff: TariffData | ExistingRecord): string {
    return `${dayjs(tariff.record_date).format("YYYY-MM-DD")}|${tariff.geo_name}|${tariff.warehouse_name}`;
}

function parseExistingRecord(row: string[]): ExistingRecord | null {
    if (row.length < 5) return null;
    return {
        record_date: row[0],
        geo_name: row[3],
        warehouse_name: row[4],
    };
}

async function getExistingRecords(auth: Auth.GoogleAuth, spreadsheetId: string, sheetName: string): Promise<Set<string>> {
    try {
        const response = await sheets.spreadsheets.values.get({
            auth,
            spreadsheetId,
            range: `${sheetName}!A2:E`,
        });

        const existingKeys = new Set<string>();
        const rows = response.data.values || [];

        for (const row of rows) {
            const record = parseExistingRecord(row);
            if (record) {
                existingKeys.add(createRecordKey(record));
            }
        }

        return existingKeys;
    } catch (error) {
        return new Set<string>();
    }
}

async function getNextEmptyRow(auth: Auth.GoogleAuth, spreadsheetId: string, sheetName: string): Promise<number> {
    try {
        const response = await sheets.spreadsheets.values.get({
            auth,
            spreadsheetId,
            range: `${sheetName}!A:A`,
        });

        const rows = response.data.values || [];
        return rows.length + 1;
    } catch (error) {
        return 2;
    }
}

export async function updateStocksCoefs(spreadsheetId: string, tariffs: TariffData[]) {
    const auth = await getAuth();
    const sheetName = "stocks_coefs";

    const headers = [
        "record_date",
        "dt_next_box",
        "dt_till_max",
        "geo_name",
        "warehouse_name",
        "box_delivery_base",
        "box_delivery_coef_expr",
        "box_delivery_liter",
        "box_delivery_marketplace_base",
        "box_delivery_marketplace_coef_expr",
        "box_delivery_marketplace_liter",
        "box_storage_base",
        "box_storage_coef_expr",
        "box_storage_liter",
    ];

    const headersRow = [headers];

    if (tariffs.length === 0) {
        return;
    }

    const existingKeys = await getExistingRecords(auth, spreadsheetId, sheetName);

    const newTariffs = tariffs.filter((tariff) => {
        const key = createRecordKey(tariff);
        return !existingKeys.has(key);
    });

    if (newTariffs.length === 0) {
        return;
    }

    const newValues = newTariffs.map((t) => [
        `'${dayjs(t.record_date).format("YYYY-MM-DD")}`,
        `'${t.dt_next_box}`,
        `'${t.dt_till_max}`,
        t.geo_name,
        t.warehouse_name,
        t.box_delivery_base,
        t.box_delivery_coef_expr,
        t.box_delivery_liter,
        t.box_delivery_marketplace_base,
        t.box_delivery_marketplace_coef_expr,
        t.box_delivery_marketplace_liter,
        t.box_storage_base,
        t.box_storage_coef_expr,
        t.box_storage_liter,
    ]);

    const nextRow = await getNextEmptyRow(auth, spreadsheetId, sheetName);

    // If table is empty (only header or no data), use update() to write headers + data
    // nextRow === 2 means only header exists or empty sheet
    if (nextRow <= 2) {
        await sheets.spreadsheets.values.update({
            auth,
            spreadsheetId,
            range: `${sheetName}!A1`,
            valueInputOption: "USER_ENTERED",
            requestBody: {
                values: [...headersRow, ...newValues],
            },
        });
    } else {
        await sheets.spreadsheets.values.append({
            auth,
            spreadsheetId,
            range: `${sheetName}!A${nextRow}`,
            valueInputOption: "USER_ENTERED",
            insertDataOption: "INSERT_ROWS",
            requestBody: {
                values: newValues,
            },
        });
    }
}
