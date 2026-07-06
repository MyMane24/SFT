import subprocess
import re
import os
import sys

MYSQL_DUMP = r"C:\Program Files\MySQL\MySQL Server 8.0\bin\mysqldump.exe"
MYSQL_USER = "root"
MYSQL_PASS = "PrakashMN@321"
MYSQL_DB = "mymane"

PG_PSQL = r"C:\Program Files\PostgreSQL\18\bin\psql.exe"
PG_DB = "mymane_crm"
PG_USER = "postgres"

TEMP_DIR = r"C:\Users\hp\AppData\Local\Temp\opencode"

os.environ["PGPASSWORD"] = "postgress"

def run_psql(sql):
    r = subprocess.run([PG_PSQL, "-U", PG_USER, "-d", PG_DB, "-c", sql],
                       capture_output=True, text=True)
    if r.returncode != 0:
        print(f"  PSQL: {r.stderr[:200]}", file=sys.stderr)
        return False
    return True

def run_sql_file(filepath):
    r = subprocess.run([PG_PSQL, "-U", PG_USER, "-d", PG_DB, "-q", "-f", filepath],
                       capture_output=True, text=True)
    if r.returncode != 0:
        print(f"  PSQL: {r.stderr[:300]}", file=sys.stderr)
        return False
    return True

def run_mysqldump(table):
    cmd = [MYSQL_DUMP, "-u", MYSQL_USER, f"-p{MYSQL_PASS}",
           "--no-create-info", "--compact", "--skip-extended-insert",
           "--complete-insert", "--default-character-set=utf8mb4",
           MYSQL_DB, table]
    r = subprocess.run(cmd, capture_output=True)
    raw = r.stdout
    try:
        return raw.decode("utf-8")
    except:
        return raw.decode("latin-1", errors="replace")

def parse_insert(line):
    m = re.match(r"INSERT INTO\s+[`\"]?\w+[`\"]?\s*(\([^)]*\))?\s*VALUES\s*\((.*)\);\s*$", line, re.IGNORECASE | re.DOTALL)
    if not m:
        return None
    return parse_smart(m.group(2).strip())

def parse_smart(s):
    vals, cur = [], ""
    depth, in_sq, escaped = 0, False, False
    for ch in s:
        if escaped:
            cur += ch
            escaped = False
            continue
        if ch == "\\" and in_sq:
            escaped = True
            continue
        if ch == "'":
            in_sq = not in_sq
            cur += ch
            continue
        if ch in "()" and not in_sq:
            depth += 1 if ch == "(" else -1
            cur += ch
            continue
        if ch == "," and depth == 0 and not in_sq:
            vals.append(cur.strip())
            cur = ""
            continue
        cur += ch
    if cur.strip():
        vals.append(cur.strip())
    return vals

def to_bool(v):
    v = v.strip().upper()
    if v == "NULL":
        return "NULL"
    return "true" if v in ("1", "'1'", "TRUE", "'TRUE'") else "false"

def escape_sql(val):
    if val.upper() == "NULL":
        return "NULL"
    if val.startswith("'") and val.endswith("'"):
        inner = val[1:-1]
        inner = inner.replace("'", "''")
        return "'" + inner + "'"
    return val

PROP_TYPE_MAP = {1: "Flat", 2: "Shop", 3: "Land", 4: "PG"}
LIST_TYPE_MAP = {1: "Rent", 2: "Lease", 3: "Buy"}

def get_type_id(pg_table, name):
    r = subprocess.run(
        [PG_PSQL, "-U", PG_USER, "-d", PG_DB, "-t", "-A",
         "-c", f'SELECT "Id" FROM "{pg_table}" WHERE "Name" = \'{name}\''],
        capture_output=True, text=True)
    val = r.stdout.strip()
    return int(val) if val.isdigit() else None

def write_sql_file(filename, sql):
    path = os.path.join(TEMP_DIR, filename)
    with open(path, "w", encoding="utf-8") as f:
        f.write(sql)
    return path

print("=== MySQL -> PostgreSQL Migration ===\n")

role_ids = {
    "user": get_type_id("Roles", "SalesAssociate") or 2,
    "admin": get_type_id("Roles", "Founder") or 9,
    "owner": get_type_id("Roles", "CoreTeam") or 6,
}
print(f"Role mapping: user->{role_ids['user']}, admin->{role_ids['admin']}, owner->{role_ids['owner']}")

print("\n--- Truncating tables ---")
for t in ["amenities", "activity_logs", "notifications", "blogs", "pg_details", "properties", "user_refresh_tokens"]:
    run_psql(f"TRUNCATE TABLE {t} CASCADE;")

# ----- AMENITIES -----
print("\n--- amenities -> amenities ---")
out = run_mysqldump("amenities")
if out:
    rows = []
    for line in out.split("\n"):
        if not line or line.startswith("--") or line.startswith("/*"):
            continue
        vals = parse_insert(line)
        if vals:
            rows.append(f"({', '.join(vals)})")
    # For amenities, all values go through escape_sql for Name strings
    rows2 = []
    for line in out.split("\n"):
        if not line or line.startswith("--") or line.startswith("/*"):
            continue
        vals = parse_insert(line)
        if vals:
            rows2.append(f"({vals[0]}, {escape_sql(vals[1])})")
    if rows2:
        sql = "INSERT INTO amenities (\"Id\", \"Name\") VALUES\n" + ",\n".join(rows2) + ";\n"
        p = write_sql_file("migrate_amenities.sql", sql)
        ok = run_sql_file(p)
        print(f"  {len(rows2)} rows {'OK' if ok else 'FAILED'}")

# ----- USERS -----
print("\n--- users -> Users ---")
out = run_mysqldump("users")
if out:
    rows = []
    for line in out.split("\n"):
        if not line or line.startswith("--") or line.startswith("/*"):
            continue
        vals = parse_insert(line)
        if not vals or len(vals) < 13:
            continue
        fname = vals[1].strip("'") if vals[1].upper() != "NULL" else ""
        lname = vals[2].strip("'") if vals[2].upper() != "NULL" else ""
        fullname = f"'{fname} {lname}'".replace("  ", " ").replace("''", "'")
        if fullname == "' '":
            fullname = "NULL"
        email = escape_sql(vals[3])
        phone = escape_sql(vals[4])
        password = escape_sql(vals[6])
        mysql_role = vals[7].strip("'") if vals[7].upper() != "NULL" else "user"
        is_active = vals[8]
        created_at = escape_sql(vals[9])
        is_verified = vals[10]
        provider = vals[11] if len(vals) > 11 else "NULL"
        provider_id = vals[12] if len(vals) > 12 else "NULL"

        role_id = role_ids.get(mysql_role, role_ids["user"])
        rows.append(
            f"({fullname}, {phone}, {email}, {password}, {role_id}, "
            f"{to_bool(is_active)}, {to_bool(is_verified)}, {provider}, {provider_id}, {created_at})"
        )

    if rows:
        sql = ('INSERT INTO "Users" ("FullName", "MobileNumber", "Email", "PasswordHash", "RoleId", '
               '"IsActive", "IsVerified", "SocialProvider", "SocialProviderId", "CreatedAt") VALUES\n' +
               ",\n".join(rows) +
               '\nON CONFLICT ("MobileNumber") WHERE "MobileNumber" IS NOT NULL DO NOTHING;\n')
        p = write_sql_file("migrate_users.sql", sql)
        ok = run_sql_file(p)
        print(f"  {len(rows)} rows {'OK' if ok else 'FAILED'}")

# ----- PROPERTIES -----
print("\n--- properties -> properties ---")
out = run_mysqldump("properties")
if out:
    rows = []
    for line in out.split("\n"):
        if not line or line.startswith("--") or line.startswith("/*"):
            continue
        vals = parse_insert(line)
        if not vals or len(vals) < 7:
            continue
        mysql_pt_id = int(vals[2])
        mysql_lt_id = int(vals[3])
        pt_name = PROP_TYPE_MAP.get(mysql_pt_id, "Flat")
        lt_name = LIST_TYPE_MAP.get(mysql_lt_id, "Rent")
        new_pt = get_type_id("property_types", pt_name) or 1
        new_lt = get_type_id("listing_types", lt_name) or 1
        rows.append(f"({vals[0]}, {vals[1]}, {new_pt}, {new_lt}, {vals[5]}, {to_bool(vals[6])}, {vals[4]})")
    if rows:
        sql = ("INSERT INTO properties (\"Id\", \"OwnerId\", \"PropertyTypeId\", \"ListingTypeId\", "
               "\"Status\", \"IsFeatured\", \"CreatedAt\") VALUES\n" + ",\n".join(rows) + ";\n")
        p = write_sql_file("migrate_properties.sql", sql)
        ok = run_sql_file(p)
        print(f"  {len(rows)} rows {'OK' if ok else 'FAILED'}")

# ----- ACTIVITY LOGS -----
print("\n--- activity_logs -> activity_logs ---")
out = run_mysqldump("activity_logs")
if out:
    rows = []
    for line in out.split("\n"):
        if not line or line.startswith("--") or line.startswith("/*"):
            continue
        vals = parse_insert(line)
        if not vals or len(vals) < 8:
            continue
        rows.append(
            f"({vals[0]}, {escape_sql(vals[1])}, {escape_sql(vals[2])}, "
            f"{vals[3]}, {vals[4]}, {escape_sql(vals[6])}, "
            f"{to_bool(vals[7])}, {escape_sql(vals[5])})"
        )
    if rows:
        sql = ("INSERT INTO activity_logs (\"Id\", \"Type\", \"Message\", \"UserId\", \"PropertyId\", "
               "\"PhoneNumber\", \"IsRead\", \"CreatedAt\") VALUES\n" + ",\n".join(rows) + ";\n")
        p = write_sql_file("migrate_activity_logs.sql", sql)
        ok = run_sql_file(p)
        print(f"  {len(rows)} rows {'OK' if ok else 'FAILED'}")

# ----- NOTIFICATIONS -----
print("\n--- notifications -> notifications ---")
out = run_mysqldump("notifications")
if out:
    rows = []
    for line in out.split("\n"):
        if not line or line.startswith("--") or line.startswith("/*"):
            continue
        vals = parse_insert(line)
        if vals:
            rows.append(f"({vals[0]}, {vals[1]}, {escape_sql(vals[2])}, {escape_sql(vals[3])}, {escape_sql(vals[4])}, {vals[5]}, {to_bool(vals[6])}, {escape_sql(vals[7])})")
    if rows:
        sql = ("INSERT INTO notifications (\"Id\", \"UserId\", \"Title\", \"Message\", \"Type\", \"ReferenceId\", "
               "\"IsRead\", \"CreatedAt\") VALUES\n" + ",\n".join(rows) + ";\n")
        p = write_sql_file("migrate_notifications.sql", sql)
        ok = run_sql_file(p)
        print(f"  {len(rows)} rows {'OK' if ok else 'FAILED'}")

# ----- BLOGS -----
print("\n--- blogs -> blogs ---")
out = run_mysqldump("blogs")
if out:
    rows = []
    for line in out.split("\n"):
        if not line or line.startswith("--") or line.startswith("/*"):
            continue
        vals = parse_insert(line)
        if not vals or len(vals) < 9:
            continue
        rows.append(f"({vals[0]}, {escape_sql(vals[1])}, {escape_sql(vals[2])}, {escape_sql(vals[6])}, {escape_sql(vals[7])}, {escape_sql(vals[8])}, {vals[3]}, {escape_sql(vals[4])}, {escape_sql(vals[5])})")
    if rows:
        sql = ("INSERT INTO blogs (\"Id\", \"Title\", \"Content\", \"AuthorName\", \"HeroImageUrl\", \"PostDate\", "
               "\"AuthorId\", \"PublishDate\", \"LastUpdated\") VALUES\n" + ",\n".join(rows) + ";\n")
        p = write_sql_file("migrate_blogs.sql", sql)
        ok = run_sql_file(p)
        print(f"  {len(rows)} rows {'OK' if ok else 'FAILED'}")

# ----- PG DETAILS -----
print("\n--- pg_details -> pg_details ---")
out = run_mysqldump("pg_details")
if out:
    rows = []
    for line in out.split("\n"):
        if not line or line.startswith("--") or line.startswith("/*"):
            continue
        vals = parse_insert(line)
        if not vals or len(vals) < 11:
            continue
        # Set LocationId to NULL (locations table has no data from MySQL)
        loc_id = "NULL"
        rows.append(
            f"({vals[0]}, {loc_id}, {escape_sql(vals[2])}, {escape_sql(vals[3])}, "
            f"{escape_sql(vals[4])}, {escape_sql(vals[5])}, "
            f"{to_bool(vals[6])}, {escape_sql(vals[7])}, {escape_sql(vals[8])}, "
            f"{escape_sql(vals[9])}, {escape_sql(vals[10])})"
        )
    if rows:
        sql = ("INSERT INTO pg_details (\"PropertyId\", \"LocationId\", \"Category\", \"RentForType\", "
               "\"SharingTypes\", \"WashroomType\", \"FoodIncluded\", \"GateClosingTime\", \"Title\", "
               "\"AvailableFrom\", \"Description\") VALUES\n" + ",\n".join(rows) + ";\n")
        p = write_sql_file("migrate_pg_details.sql", sql)
        ok = run_sql_file(p)
        print(f"  {len(rows)} rows {'OK' if ok else 'FAILED'}")

# ----- USER REFRESH TOKENS -----
print("\n--- userrefreshtokens -> user_refresh_tokens ---")
out = run_mysqldump("userrefreshtokens")
if out:
    rows = []
    for line in out.split("\n"):
        if not line or line.startswith("--") or line.startswith("/*"):
            continue
        vals = parse_insert(line)
        if vals:
            rows.append(f"({vals[0]}, {escape_sql(vals[1])}, {escape_sql(vals[2])}, {escape_sql(vals[3])}, {to_bool(vals[4])}, {vals[5]})")
    if rows:
        sql = ("INSERT INTO user_refresh_tokens (\"Id\", \"Token\", \"ExpiresAt\", \"CreatedAt\", "
               "\"IsRevoked\", \"UserId\") VALUES\n" + ",\n".join(rows) + ";\n")
        p = write_sql_file("migrate_tokens.sql", sql)
        ok = run_sql_file(p)
        print(f"  {len(rows)} rows {'OK' if ok else 'FAILED'}")

# Reset sequences
print("\n--- Resetting sequences ---")
for t, c in [("amenities","Id"), ("activity_logs","Id"), ("notifications","Id"),
             ("blogs","Id"), ("properties","Id"), ("user_refresh_tokens","Id")]:
    run_psql(f"SELECT setval(pg_get_serial_sequence('{t}', '{c}'), COALESCE(MAX(\"{c}\"), 1)) FROM {t};")

print("\n=== Migration Complete ===")
