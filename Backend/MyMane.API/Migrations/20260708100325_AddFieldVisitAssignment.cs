using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MyMane.API.Migrations
{
    /// <inheritdoc />
    public partial class AddFieldVisitAssignment : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Add columns to SiteVisits (idempotent)
            migrationBuilder.Sql(@"
                ALTER TABLE ""SiteVisits"" ADD COLUMN IF NOT EXISTS ""MeetingPoint"" character varying(500) NULL;
                ALTER TABLE ""SiteVisits"" ADD COLUMN IF NOT EXISTS ""AssignedById"" integer NULL;
                ALTER TABLE ""SiteVisits"" ADD COLUMN IF NOT EXISTS ""AssignedAt"" timestamp with time zone NULL;
            ");

            // Create SiteVisitProperties join table (idempotent)
            migrationBuilder.Sql(@"
                CREATE TABLE IF NOT EXISTS ""SiteVisitProperties"" (
                    ""SiteVisitId"" integer NOT NULL,
                    ""PropertyId"" integer NOT NULL,
                    CONSTRAINT ""PK_SiteVisitProperties"" PRIMARY KEY (""SiteVisitId"", ""PropertyId""),
                    CONSTRAINT ""FK_SiteVisitProperties_SiteVisits_SiteVisitId""
                        FOREIGN KEY (""SiteVisitId"") REFERENCES ""SiteVisits"" (""Id"") ON DELETE CASCADE,
                    CONSTRAINT ""FK_SiteVisitProperties_Properties_PropertyId""
                        FOREIGN KEY (""PropertyId"") REFERENCES ""Properties"" (""Id"") ON DELETE CASCADE
                );
            ");

            // Create indexes (idempotent)
            migrationBuilder.Sql(@"
                CREATE INDEX IF NOT EXISTS ""IX_SiteVisitProperties_PropertyId""
                    ON ""SiteVisitProperties"" (""PropertyId"");
                CREATE INDEX IF NOT EXISTS ""IX_SiteVisits_AssignedById""
                    ON ""SiteVisits"" (""AssignedById"");
            ");

            // Add FK for AssignedById only if constraint does not already exist
            migrationBuilder.Sql(@"
                DO $$
                BEGIN
                    IF NOT EXISTS (
                        SELECT 1 FROM pg_constraint
                        WHERE conname = 'FK_SiteVisits_Users_AssignedById'
                    ) THEN
                        ALTER TABLE ""SiteVisits""
                            ADD CONSTRAINT ""FK_SiteVisits_Users_AssignedById""
                            FOREIGN KEY (""AssignedById"")
                            REFERENCES ""Users"" (""Id"")
                            ON DELETE SET NULL;
                    END IF;
                END;
                $$;
            ");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // Non-destructive: drop indexes, constraints, and new table only
            // Columns AssignedById / AssignedAt / MeetingPoint are NOT dropped
            // because they may contain data after the migration runs.
            migrationBuilder.Sql(@"
                DROP INDEX IF EXISTS ""IX_SiteVisitProperties_PropertyId"";
                DROP INDEX IF EXISTS ""IX_SiteVisits_AssignedById"";
                ALTER TABLE ""SiteVisitProperties"" DROP CONSTRAINT IF EXISTS ""FK_SiteVisitProperties_SiteVisits_SiteVisitId"";
                ALTER TABLE ""SiteVisitProperties"" DROP CONSTRAINT IF EXISTS ""FK_SiteVisitProperties_Properties_PropertyId"";
                ALTER TABLE ""SiteVisits"" DROP CONSTRAINT IF EXISTS ""FK_SiteVisits_Users_AssignedById"";
                DROP TABLE IF EXISTS ""SiteVisitProperties"";
            ");
        }
    }
}
