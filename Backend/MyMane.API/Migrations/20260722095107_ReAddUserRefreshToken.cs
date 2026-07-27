using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace MyMane.API.Migrations
{
    /// <inheritdoc />
    public partial class ReAddUserRefreshToken : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_SiteVisits_SiteVisits_RescheduledFromId",
                table: "SiteVisits");

            migrationBuilder.AddColumn<int>(
                name: "PricingPropertyId",
                table: "properties",
                type: "integer",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "user_refresh_tokens",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    Token = table.Column<string>(type: "text", nullable: false),
                    ExpiresAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    IsRevoked = table.Column<bool>(type: "boolean", nullable: false),
                    UserId = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_user_refresh_tokens", x => x.Id);
                    table.ForeignKey(
                        name: "FK_user_refresh_tokens_Users_UserId",
                        column: x => x.UserId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_properties_PricingPropertyId",
                table: "properties",
                column: "PricingPropertyId");

            migrationBuilder.CreateIndex(
                name: "IX_user_refresh_tokens_UserId",
                table: "user_refresh_tokens",
                column: "UserId");

            migrationBuilder.AddForeignKey(
                name: "FK_properties_property_pricing_PricingPropertyId",
                table: "properties",
                column: "PricingPropertyId",
                principalTable: "property_pricing",
                principalColumn: "PropertyId");

            migrationBuilder.AddForeignKey(
                name: "FK_SiteVisits_SiteVisits_RescheduledFromId",
                table: "SiteVisits",
                column: "RescheduledFromId",
                principalTable: "SiteVisits",
                principalColumn: "Id");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_properties_property_pricing_PricingPropertyId",
                table: "properties");

            migrationBuilder.DropForeignKey(
                name: "FK_SiteVisits_SiteVisits_RescheduledFromId",
                table: "SiteVisits");

            migrationBuilder.DropTable(
                name: "user_refresh_tokens");

            migrationBuilder.DropIndex(
                name: "IX_properties_PricingPropertyId",
                table: "properties");

            migrationBuilder.DropColumn(
                name: "PricingPropertyId",
                table: "properties");

            migrationBuilder.AddForeignKey(
                name: "FK_SiteVisits_SiteVisits_RescheduledFromId",
                table: "SiteVisits",
                column: "RescheduledFromId",
                principalTable: "SiteVisits",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);
        }
    }
}
