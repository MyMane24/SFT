using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace MyMane.API.Migrations
{
    /// <inheritdoc />
    public partial class AddSOPEntities : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "DocumentSubmissionId",
                table: "Properties",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "FeePaymentDate",
                table: "Properties",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "IsCrystalClearTitle",
                table: "Properties",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<decimal>(
                name: "ListingFee",
                table: "Properties",
                type: "numeric",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "ListingFeePaid",
                table: "Properties",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<DateTime>(
                name: "OwnerOfficeVisitCompletedAt",
                table: "Properties",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "OwnerOfficeVisitScheduledAt",
                table: "Properties",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "LeadType",
                table: "Leads",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<int>(
                name: "Quality",
                table: "Leads",
                type: "integer",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "DocumentSubmissions",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    PropertyId = table.Column<int>(type: "integer", nullable: false),
                    SaleDeedCollected = table.Column<bool>(type: "boolean", nullable: false),
                    KhataCertificateCollected = table.Column<bool>(type: "boolean", nullable: false),
                    TaxReceiptsCollected = table.Column<bool>(type: "boolean", nullable: false),
                    OtherDocumentsCollected = table.Column<bool>(type: "boolean", nullable: false),
                    OtherDocumentNotes = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: true),
                    Status = table.Column<int>(type: "integer", nullable: false),
                    CollectedById = table.Column<int>(type: "integer", nullable: true),
                    CollectedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    VerifiedById = table.Column<int>(type: "integer", nullable: true),
                    VerifiedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    VerificationNotes = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_DocumentSubmissions", x => x.Id);
                    table.ForeignKey(
                        name: "FK_DocumentSubmissions_Properties_PropertyId",
                        column: x => x.PropertyId,
                        principalTable: "Properties",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_DocumentSubmissions_Users_CollectedById",
                        column: x => x.CollectedById,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "FK_DocumentSubmissions_Users_VerifiedById",
                        column: x => x.VerifiedById,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "Escalations",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    Title = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    Description = table.Column<string>(type: "character varying(4000)", maxLength: 4000, nullable: true),
                    EntityType = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: true),
                    EntityId = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: true),
                    RaisedById = table.Column<int>(type: "integer", nullable: false),
                    AssignedToId = table.Column<int>(type: "integer", nullable: true),
                    Priority = table.Column<int>(type: "integer", nullable: false),
                    Status = table.Column<int>(type: "integer", nullable: false),
                    Resolution = table.Column<string>(type: "character varying(4000)", maxLength: 4000, nullable: true),
                    ResolvedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Escalations", x => x.Id);
                    table.ForeignKey(
                        name: "FK_Escalations_Users_AssignedToId",
                        column: x => x.AssignedToId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "FK_Escalations_Users_RaisedById",
                        column: x => x.RaisedById,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "PropertyEvaluations",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    PropertyId = table.Column<int>(type: "integer", nullable: false),
                    EvaluatedById = table.Column<int>(type: "integer", nullable: false),
                    LocationConnectivityScore = table.Column<int>(type: "integer", nullable: false),
                    LocalityDemandScore = table.Column<int>(type: "integer", nullable: false),
                    PropertyTypeMarketFitScore = table.Column<int>(type: "integer", nullable: false),
                    PricingVsMarketRateScore = table.Column<int>(type: "integer", nullable: false),
                    ConstructionQualityScore = table.Column<int>(type: "integer", nullable: false),
                    FloorFacingScore = table.Column<int>(type: "integer", nullable: false),
                    ConfigurationScore = table.Column<int>(type: "integer", nullable: false),
                    AmenitiesFacilitiesScore = table.Column<int>(type: "integer", nullable: false),
                    LegalStatusPotentialScore = table.Column<int>(type: "integer", nullable: false),
                    RentalYieldPotentialScore = table.Column<int>(type: "integer", nullable: false),
                    NeighbourhoodProfileScore = table.Column<int>(type: "integer", nullable: false),
                    DealSpeedPotentialScore = table.Column<int>(type: "integer", nullable: false),
                    UniqueSellingPointsScore = table.Column<int>(type: "integer", nullable: false),
                    CompetitionInAreaScore = table.Column<int>(type: "integer", nullable: false),
                    Notes = table.Column<string>(type: "character varying(4000)", maxLength: 4000, nullable: true),
                    Recommendation = table.Column<int>(type: "integer", nullable: false),
                    ReviewedById = table.Column<int>(type: "integer", nullable: true),
                    ReviewedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    ReviewNotes = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_PropertyEvaluations", x => x.Id);
                    table.ForeignKey(
                        name: "FK_PropertyEvaluations_Properties_PropertyId",
                        column: x => x.PropertyId,
                        principalTable: "Properties",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_PropertyEvaluations_Users_EvaluatedById",
                        column: x => x.EvaluatedById,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_PropertyEvaluations_Users_ReviewedById",
                        column: x => x.ReviewedById,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateIndex(
                name: "IX_DocumentSubmissions_CollectedById",
                table: "DocumentSubmissions",
                column: "CollectedById");

            migrationBuilder.CreateIndex(
                name: "IX_DocumentSubmissions_PropertyId",
                table: "DocumentSubmissions",
                column: "PropertyId",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_DocumentSubmissions_VerifiedById",
                table: "DocumentSubmissions",
                column: "VerifiedById");

            migrationBuilder.CreateIndex(
                name: "IX_Escalations_AssignedToId",
                table: "Escalations",
                column: "AssignedToId");

            migrationBuilder.CreateIndex(
                name: "IX_Escalations_RaisedById",
                table: "Escalations",
                column: "RaisedById");

            migrationBuilder.CreateIndex(
                name: "IX_PropertyEvaluations_EvaluatedById",
                table: "PropertyEvaluations",
                column: "EvaluatedById");

            migrationBuilder.CreateIndex(
                name: "IX_PropertyEvaluations_PropertyId",
                table: "PropertyEvaluations",
                column: "PropertyId");

            migrationBuilder.CreateIndex(
                name: "IX_PropertyEvaluations_ReviewedById",
                table: "PropertyEvaluations",
                column: "ReviewedById");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "DocumentSubmissions");

            migrationBuilder.DropTable(
                name: "Escalations");

            migrationBuilder.DropTable(
                name: "PropertyEvaluations");

            migrationBuilder.DropColumn(
                name: "DocumentSubmissionId",
                table: "Properties");

            migrationBuilder.DropColumn(
                name: "FeePaymentDate",
                table: "Properties");

            migrationBuilder.DropColumn(
                name: "IsCrystalClearTitle",
                table: "Properties");

            migrationBuilder.DropColumn(
                name: "ListingFee",
                table: "Properties");

            migrationBuilder.DropColumn(
                name: "ListingFeePaid",
                table: "Properties");

            migrationBuilder.DropColumn(
                name: "OwnerOfficeVisitCompletedAt",
                table: "Properties");

            migrationBuilder.DropColumn(
                name: "OwnerOfficeVisitScheduledAt",
                table: "Properties");

            migrationBuilder.DropColumn(
                name: "LeadType",
                table: "Leads");

            migrationBuilder.DropColumn(
                name: "Quality",
                table: "Leads");
        }
    }
}
