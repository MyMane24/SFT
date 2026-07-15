using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MyMane.API.Migrations
{
    /// <inheritdoc />
    public partial class FixRefreshTokenIdentity : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("ALTER TABLE media ALTER COLUMN \"MediaType\" TYPE integer USING \"MediaType\"::integer");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AlterColumn<string>(
                name: "MediaType",
                table: "media",
                type: "text",
                nullable: false,
                oldClrType: typeof(int),
                oldType: "integer");
        }
    }
}
