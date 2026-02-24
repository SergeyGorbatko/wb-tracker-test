export class TariffFetchError extends Error {
    public readonly code: string;
    public readonly originalError?: unknown;
    public readonly url?: string;

    constructor(message: string, options?: { code?: string; originalError?: unknown; url?: string }) {
        super(message);
        this.name = "TariffFetchError";
        this.code = options?.code ?? "TARIFF_FETCH_ERROR";
        this.originalError = options?.originalError;
        this.url = options?.url;
    }
}

export class TariffSaveError extends Error {
    public readonly code: string;
    public readonly originalError?: unknown;
    public readonly warehouseData?: unknown;

    constructor(message: string, options?: { code?: string; originalError?: unknown; warehouseData?: unknown }) {
        super(message);
        this.name = "TariffSaveError";
        this.code = options?.code ?? "TARIFF_SAVE_ERROR";
        this.originalError = options?.originalError;
        this.warehouseData = options?.warehouseData;
    }
}

export class GoogleSheetsExportError extends Error {
    public readonly code: string;
    public readonly originalError?: unknown;
    public readonly spreadsheetId?: string;

    constructor(message: string, options?: { code?: string; originalError?: unknown; spreadsheetId?: string }) {
        super(message);
        this.name = "GoogleSheetsExportError";
        this.code = options?.code ?? "GOOGLE_SHEETS_EXPORT_ERROR";
        this.originalError = options?.originalError;
        this.spreadsheetId = options?.spreadsheetId;
    }
}

export class DatabaseError extends Error {
    public readonly code: string;
    public readonly originalError?: unknown;

    constructor(message: string, options?: { code?: string; originalError?: unknown }) {
        super(message);
        this.name = "DatabaseError";
        this.code = options?.code ?? "DATABASE_ERROR";
        this.originalError = options?.originalError;
    }
}
