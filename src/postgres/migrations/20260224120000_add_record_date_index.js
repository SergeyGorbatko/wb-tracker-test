/**
 * @param {import("knex").Knex} knex
 * @returns {Promise<void>}
 */
export async function up(knex) {
    // Add index on record_date for faster date-based queries
    return knex.schema.alterTable("tariffs", (table) => {
        table.index("record_date", "idx_tariffs_record_date");
    });
}

/**
 * @param {import("knex").Knex} knex
 * @returns {Promise<void>}
 */
export async function down(knex) {
    return knex.schema.alterTable("tariffs", (table) => {
        table.dropIndex(["record_date"], "idx_tariffs_record_date");
    });
}
