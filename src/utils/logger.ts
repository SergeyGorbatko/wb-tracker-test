import log4js from "log4js";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

log4js.configure({
    appenders: {
        console: {
            type: "console",
            layout: {
                type: "pattern",
                pattern: "%[[%d{yyyy-MM-dd hh:mm:ss.SSS}] [%p] [%c]%] %m",
            },
        },
        file: {
            type: "file",
            filename: path.join(__dirname, "../../logs/app.log"),
            maxLogSize: 10485760, // 10MB
            backups: 3,
            layout: {
                type: "pattern",
                pattern: "[%d{yyyy-MM-dd hh:mm:ss.SSS}] [%p] [%c] %m",
            },
        },
    },
    categories: {
        default: {
            appenders: ["console", "file"],
            level: process.env.LOG_LEVEL ?? "info",
        },
        job: {
            appenders: ["console", "file"],
            level: process.env.LOG_LEVEL ?? "info",
        },
        db: {
            appenders: ["console", "file"],
            level: process.env.LOG_LEVEL ?? "info",
        },
        api: {
            appenders: ["console", "file"],
            level: process.env.LOG_LEVEL ?? "info",
        },
        error: {
            appenders: ["console", "file"],
            level: "error",
        },
    },
});

const logger = log4js.getLogger();
export const jobLogger = log4js.getLogger("job");
export const dbLogger = log4js.getLogger("db");
export const apiLogger = log4js.getLogger("api");
export const errorLogger = log4js.getLogger("error");

export default logger;
