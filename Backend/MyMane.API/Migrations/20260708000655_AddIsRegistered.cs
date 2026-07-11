using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MyMane.API.Migrations
{
    /// <inheritdoc />
    public partial class AddIsRegistered : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Column may already exist from earlier SeedData raw SQL.
            // Use an exception block so the migration is idempotent
            // on both fresh and existing databases.
            migrationBuilder.Sql(@"
                DO $$
                BEGIN
                    ALTER TABLE ""Users"" ADD COLUMN ""IsRegistered"" boolean NOT NULL DEFAULT false;
                EXCEPTION WHEN duplicate_column THEN
                    NULL;
                END;
                $$;
            ");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(@"ALTER TABLE ""Users"" DROP COLUMN IF EXISTS ""IsRegistered"";");
        }
    }
}
