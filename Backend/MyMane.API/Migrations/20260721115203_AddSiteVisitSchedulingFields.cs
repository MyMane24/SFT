using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MyMane.API.Migrations
{
    /// <inheritdoc />
    public partial class AddSiteVisitSchedulingFields : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "CancellationReason",
                table: "SiteVisits",
                type: "character varying(500)",
                maxLength: 500,
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "CancelledAt",
                table: "SiteVisits",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "DurationMinutes",
                table: "SiteVisits",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<int>(
                name: "RescheduledFromId",
                table: "SiteVisits",
                type: "integer",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_SiteVisits_RescheduledFromId",
                table: "SiteVisits",
                column: "RescheduledFromId");

            migrationBuilder.AddForeignKey(
                name: "FK_SiteVisits_SiteVisits_RescheduledFromId",
                table: "SiteVisits",
                column: "RescheduledFromId",
                principalTable: "SiteVisits",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_SiteVisits_SiteVisits_RescheduledFromId",
                table: "SiteVisits");

            migrationBuilder.DropIndex(
                name: "IX_SiteVisits_RescheduledFromId",
                table: "SiteVisits");

            migrationBuilder.DropColumn(
                name: "CancellationReason",
                table: "SiteVisits");

            migrationBuilder.DropColumn(
                name: "CancelledAt",
                table: "SiteVisits");

            migrationBuilder.DropColumn(
                name: "DurationMinutes",
                table: "SiteVisits");

            migrationBuilder.DropColumn(
                name: "RescheduledFromId",
                table: "SiteVisits");
        }
    }
}
