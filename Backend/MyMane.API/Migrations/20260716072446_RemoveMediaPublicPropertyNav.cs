using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MyMane.API.Migrations
{
    /// <inheritdoc />
    public partial class RemoveMediaPublicPropertyNav : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_media_properties_PropertyId",
                table: "media");

            migrationBuilder.DropIndex(
                name: "IX_media_PropertyId",
                table: "media");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateIndex(
                name: "IX_media_PropertyId",
                table: "media",
                column: "PropertyId");

            migrationBuilder.AddForeignKey(
                name: "FK_media_properties_PropertyId",
                table: "media",
                column: "PropertyId",
                principalTable: "properties",
                principalColumn: "Id");
        }
    }
}
