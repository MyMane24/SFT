using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MyMane.API.Migrations
{
    /// <inheritdoc />
    public partial class AddSiteVisitFeedback : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "ClientRating",
                table: "SiteVisits",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ClientReaction",
                table: "SiteVisits",
                type: "character varying(500)",
                maxLength: 500,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Feedback",
                table: "SiteVisits",
                type: "character varying(2000)",
                maxLength: 2000,
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "FeedbackSubmittedAt",
                table: "SiteVisits",
                type: "timestamp with time zone",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "ClientRating",
                table: "SiteVisits");

            migrationBuilder.DropColumn(
                name: "ClientReaction",
                table: "SiteVisits");

            migrationBuilder.DropColumn(
                name: "Feedback",
                table: "SiteVisits");

            migrationBuilder.DropColumn(
                name: "FeedbackSubmittedAt",
                table: "SiteVisits");
        }
    }
}
