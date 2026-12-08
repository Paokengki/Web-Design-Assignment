# Free hosting (InfinityFree, no domain needed)

InfinityFree gives free PHP 8 + MySQL hosting on a free subdomain such as `cafedash.infinityfreeapp.com`.

## 1. Export the database (on your PC)

```powershell
C:\xampp\php\php.exe tools\export_for_hosting.php
```

This writes `backups\cafedash_hosting.sql`. Use this file, **not** phpMyAdmin's own export. XAMPP saves table names in lowercase, but the code uses `Payment`, `Order_Tracking`, … and Linux hosts treat those as different tables.

## 2. Create the hosting account

1. Sign up at infinityfree.com → **Create Account** → pick **Free subdomain** and type a name (e.g. `cafedash`).
2. Open the account's **Control Panel** → **MySQL Databases** → create a database (e.g. `cafedash`).
3. Note the four values it shows: **MySQL host** (`sqlXXX.infinityfree.com`), **username** (`if0_…`), **database name** (`if0_…_cafedash`) and the **password** (the account's panel password, shown on the account page).

## 3. Import the database

Control Panel → **phpMyAdmin** → click your database on the left → **Import** → choose `backups\cafedash_hosting.sql` → **Go**.

## 4. Point the site at the host's database

Copy `config\db.sample.php` to `config\db.php` and fill in the four values from step 2.
`config\db.php` is gitignored. Without it, the site uses local XAMPP as before.

## 5. Upload the files

Use the **File Manager** in the panel, or FileZilla with the FTP details from the account page. Upload into **`htdocs/`**:

- every project folder and file, **including** `vendor/`, `config/stripe.php` and `config/db.php`
- **skip** `.git/`, `.claude/`, `backups/`, and `material/images/coffee login.mp4` (24 MB is over the 10 MB file limit; the old login pages just lose their background video)

## 6. Open the site

`https://<your-subdomain>.infinityfreeapp.com`. If the panel offers a free SSL certificate for the subdomain, turn it on.

## Limits of the free plan

- **Email (SMTP) is blocked**, so "Forgot password" and café-application emails won't send.
- The first visit shows a short browser check from InfinityFree. That is normal.
- After changing data locally, run step 1 again and re-import to update the live database. Importing replaces every table.
