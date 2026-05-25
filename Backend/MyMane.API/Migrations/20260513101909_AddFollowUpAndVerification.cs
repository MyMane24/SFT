using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MyMane.API.Migrations
{
    /// <inheritdoc />
    public partial class AddFollowUpAndVerification : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTime>(
                name: "VerifiedAt",
                table: "Properties",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "VerifiedById",
                table: "Properties",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "FollowUpDate",
                table: "Leads",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Properties_VerifiedById",
                table: "Properties",
                column: "VerifiedById");

            migrationBuilder.AddForeignKey(
                name: "FK_Properties_Users_VerifiedById",
                table: "Properties",
                column: "VerifiedById",
                principalTable: "Users",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Properties_Users_VerifiedById",
                table: "Properties");

            migrationBuilder.DropIndex(
                name: "IX_Properties_VerifiedById",
                table: "Properties");

            migrationBuilder.DropColumn(
                name: "VerifiedAt",
                table: "Properties");

            migrationBuilder.DropColumn(
                name: "VerifiedById",
                table: "Properties");

            migrationBuilder.DropColumn(
                name: "FollowUpDate",
                table: "Leads");
        }
    }
}
