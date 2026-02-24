/**
 * @param {import("knex").Knex} knex
 * @returns {Promise<void>}
 */
export async function up(knex) {
    return knex.schema.createTable("tariffs", (table) => {
        table.increments("id").primary();
        table.timestamp("created_at").defaultTo(knex.fn.now());
        table.timestamp("updated_at").defaultTo(knex.fn.now());
        table.date("record_date").notNullable();
        table.string("dt_next_box").notNullable();
        table.string("dt_till_max").notNullable();
        table.string("box_delivery_base").notNullable();
        table.string("box_delivery_coef_expr").notNullable();
        table.string("box_delivery_liter").notNullable();
        table.string("box_delivery_marketplace_base").notNullable();
        table.string("box_delivery_marketplace_coef_expr").notNullable();
        table.string("box_delivery_marketplace_liter").notNullable();
        table.string("box_storage_base").notNullable();
        table.string("box_storage_coef_expr").notNullable();
        table.string("box_storage_liter").notNullable();
        table.string("geo_name").notNullable();
        table.string("warehouse_name").notNullable();

        table.unique(["record_date", "geo_name", "warehouse_name"]);
    });
}

/**
 * @param {import("knex").Knex} knex
 * @returns {Promise<void>}
 */
export async function down(knex) {
    return knex.schema.dropTable("tariffs");
}
