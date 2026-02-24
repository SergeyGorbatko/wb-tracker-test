/**
 * @param {import("knex").Knex} knex
 * @returns {Promise<void>}
 */
export async function seed(knex) {
    await knex("spreadsheets")
        .insert([{ spreadsheet_id: "1y4rumGIqT147fhcHcL2oOU5OKqgEoAEi8NjbYXNVF0Y" }])
        .onConflict(["spreadsheet_id"])
        .ignore();
}
