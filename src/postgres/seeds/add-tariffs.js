/**
 * @param {import("knex").Knex} knex
 * @returns {Promise<void>}
 */
export async function seed(knex) {
    const recordDates = [];
    const now = new Date();

    // Generate last 7 days
    for (let i = 6; i >= 0; i--) {
        const date = new Date(now);
        date.setDate(date.getDate() - i);
        recordDates.push(date.toISOString().split("T")[0]);
    }

    // Sample tariff data for different warehouses
    const warehouses = [
        {
            dt_next_box: "2026-02-25",
            dt_till_max: "2026-03-01",
            box_delivery_base: "100",
            box_delivery_coef_expr: "0,5",
            box_delivery_liter: "0,5",
            box_delivery_marketplace_base: "50",
            box_delivery_marketplace_coef_expr: "0,2",
            box_delivery_marketplace_liter: "0,3",
            box_storage_base: "10",
            box_storage_coef_expr: "0,1",
            box_storage_liter: "0,05",
            geo_name: "Москва",
            warehouse_name: "Москва основной",
        },
        {
            dt_next_box: "2026-02-26",
            dt_till_max: "2026-03-02",
            box_delivery_base: "150",
            box_delivery_coef_expr: "0,8",
            box_delivery_liter: "0,7",
            box_delivery_marketplace_base: "75",
            box_delivery_marketplace_coef_expr: "0,4",
            box_delivery_marketplace_liter: "0,4",
            box_storage_base: "15",
            box_storage_coef_expr: "0,15",
            box_storage_liter: "0,08",
            geo_name: "Санкт-Петербург",
            warehouse_name: "СПб склад",
        },
        {
            dt_next_box: "2026-02-27",
            dt_till_max: "2026-03-03",
            box_delivery_base: "120",
            box_delivery_coef_expr: "0,6",
            box_delivery_liter: "0,6",
            box_delivery_marketplace_base: "60",
            box_delivery_marketplace_coef_expr: "0,3",
            box_delivery_marketplace_liter: "0,35",
            box_storage_base: "12",
            box_storage_coef_expr: "0,12",
            box_storage_liter: "0,06",
            geo_name: "Екатеринбург",
            warehouse_name: "Екб склад",
        },
    ];

    // Build insert data for all 7 days and all warehouses
    const tariffsData = [];

    for (const recordDate of recordDates) {
        for (const warehouse of warehouses) {
            tariffsData.push({
                record_date: recordDate,
                dt_next_box: warehouse.dt_next_box,
                dt_till_max: warehouse.dt_till_max,
                box_delivery_base: warehouse.box_delivery_base,
                box_delivery_coef_expr: warehouse.box_delivery_coef_expr,
                box_delivery_liter: warehouse.box_delivery_liter,
                box_delivery_marketplace_base: warehouse.box_delivery_marketplace_base,
                box_delivery_marketplace_coef_expr: warehouse.box_delivery_marketplace_coef_expr,
                box_delivery_marketplace_liter: warehouse.box_delivery_marketplace_liter,
                box_storage_base: warehouse.box_storage_base,
                box_storage_coef_expr: warehouse.box_storage_coef_expr,
                box_storage_liter: warehouse.box_storage_liter,
                geo_name: warehouse.geo_name,
                warehouse_name: warehouse.warehouse_name,
            });
        }
    }

    // Insert with upsert to avoid duplicates on re-run
    for (const tariff of tariffsData) {
        await knex("tariffs").insert(tariff).onConflict(["record_date", "geo_name", "warehouse_name"]).merge();
    }

    console.log(`Seeded ${tariffsData.length} tariff records for ${recordDates.length} days`);
}
