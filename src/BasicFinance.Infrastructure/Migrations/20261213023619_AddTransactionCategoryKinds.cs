using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace BasicFinance.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddTransactionCategoryKinds : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "TransactionCategoryKinds",
                columns: table => new
                {
                    TransactionCategoryKindId = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    TransactionCategoryKindCode = table.Column<string>(type: "character varying(25)", maxLength: 25, nullable: false),
                    TransactionCategoryKindName = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    SystemCreatedDate = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    SystemModifiedDate = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    IsActive = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_TransactionCategoryKinds", x => x.TransactionCategoryKindId);
                });

            // The kinds are inserted here, not only by the migration worker, so existing category rows have a valid
            // foreign key the moment the column is added. The worker then assigns each category its real kind.
            migrationBuilder.InsertData(
                table: "TransactionCategoryKinds",
                columns: ["TransactionCategoryKindId", "TransactionCategoryKindCode", "TransactionCategoryKindName", "SystemCreatedDate", "IsActive"],
                values: new object[,]
                {
                    { 1, "SPEND", "Spending", DateTimeOffset.UtcNow, true },
                    { 2, "INCOME", "Income", DateTimeOffset.UtcNow, true },
                    { 3, "TRANSFER", "Transfer", DateTimeOffset.UtcNow, true },
                    { 4, "IGNORE", "Ignored", DateTimeOffset.UtcNow, true },
                });

            migrationBuilder.Sql(
                """SELECT setval(pg_get_serial_sequence('"TransactionCategoryKinds"', 'TransactionCategoryKindId'), 4)""");

            migrationBuilder.AddColumn<int>(
                name: "TransactionCategoryKindId",
                table: "TransactionCategories",
                type: "integer",
                nullable: false,
                defaultValue: 1);

            migrationBuilder.CreateIndex(
                name: "IX_TransactionCategories_TransactionCategoryKindId",
                table: "TransactionCategories",
                column: "TransactionCategoryKindId");

            migrationBuilder.AddForeignKey(
                name: "FK_TransactionCategories_TransactionCategoryKinds_TransactionC~",
                table: "TransactionCategories",
                column: "TransactionCategoryKindId",
                principalTable: "TransactionCategoryKinds",
                principalColumn: "TransactionCategoryKindId",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_TransactionCategories_TransactionCategoryKinds_TransactionC~",
                table: "TransactionCategories");

            migrationBuilder.DropIndex(
                name: "IX_TransactionCategories_TransactionCategoryKindId",
                table: "TransactionCategories");

            migrationBuilder.DropColumn(
                name: "TransactionCategoryKindId",
                table: "TransactionCategories");

            migrationBuilder.DropTable(
                name: "TransactionCategoryKinds");
        }
    }
}
