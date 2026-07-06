using Npgsql;

const string connectionString = "Host=localhost;Port=5432;Database=mymane_crm;Username=postgres;Password=postgress";

await using var connection = new NpgsqlConnection(connectionString);
await connection.OpenAsync();
await using var transaction = await connection.BeginTransactionAsync();

async Task ExecuteAsync(string sql)
{
    await using var command = connection.CreateCommand();
    command.Transaction = transaction;
    command.CommandText = sql;
    await command.ExecuteNonQueryAsync();
}

try
{
    await ExecuteAsync("DROP TABLE IF EXISTS blog_id_map CASCADE");
    await ExecuteAsync("""
        CREATE TEMPORARY TABLE blog_id_map (
            old_id INT NOT NULL PRIMARY KEY,
            new_id INT NOT NULL UNIQUE
        )
        """);
    await ExecuteAsync("""
        INSERT INTO blog_id_map (old_id, new_id)
        SELECT id, ROW_NUMBER() OVER (ORDER BY COALESCE("Post_Date", publish_date), id)
        FROM blogs
        """);
    await ExecuteAsync("""
        UPDATE blogs b
        SET id = -b.id
        FROM blog_id_map m
        WHERE b.id = m.old_id AND m.old_id <> m.new_id
        """);

    await ExecuteAsync("""
        UPDATE media
        SET "Blog_Id" = m.new_id
        FROM blog_id_map m
        WHERE media."Blog_Id" = m.old_id
        """);
    await ExecuteAsync("""
        UPDATE saved_items
        SET "Blog_Id" = m.new_id
        FROM blog_id_map m
        WHERE saved_items."Blog_Id" = m.old_id
        """);
    await ExecuteAsync("""
        UPDATE blogs b
        SET id = m.new_id
        FROM blog_id_map m
        WHERE b.id = -m.old_id
        """);
    await ExecuteAsync("SELECT setval('blogs_id_seq', COALESCE((SELECT MAX(id) FROM blogs), 0) + 1)");

    await transaction.CommitAsync();
}
catch
{
    await transaction.RollbackAsync();
    throw;
}

await using var verifyCommand = connection.CreateCommand();
verifyCommand.CommandText = "SELECT id, title FROM blogs ORDER BY id";
await using var reader = await verifyCommand.ExecuteReaderAsync();

while (await reader.ReadAsync())
{
    Console.WriteLine($"{reader.GetInt32(0)} | {reader.GetString(1)}");
}
