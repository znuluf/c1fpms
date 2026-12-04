# Setting up FPMS on a Windows laptop as the farm server

This guide installs FPMS on one Windows laptop that acts as the farm's server. Phones and tablets on the same Wi-Fi open it in their browser. It needs no Internet once it is set up (DEC-01, DEC-22).

It is written for a capstone trial run at home that can be moved to the farm unchanged. [runbook.md](runbook.md) covers running the server afterwards: backups, the health page, certificate renewal, releases and restores.

> **Status:** these steps follow the project's settings and scripts, but they have not yet been run end to end on a Windows machine. Write down anything that differs when you do it, and fix this guide.

## 1. Why a web app on a local server

- **One install.** The server is the only place software is installed. Phones and tablets only need a browser, and every device sees the same records immediately.
- **No app store.** There is no Android or iOS app to build, sign or update on each phone.
- **No Internet needed.** The phones talk to the laptop over the farm's Wi-Fi, so an Internet outage does not stop logging.
- **The trade-off:** a device must be on the farm Wi-Fi to use the system. Remote access from town is a later phase.

## 2. Equipment

### For the capstone at home

| Item | Why | Notes |
| :---- | :---- | :---- |
| Windows 10 or 11 laptop, 8 GB RAM or more, SSD, 20 GB free | Runs SQL Server Express, the API and the web app | 16 GB is more comfortable. The laptop's battery covers short power cuts. |
| Your home Wi-Fi router | Connects the phones to the laptop | Internet is not needed after installation. |
| One or two phones or tablets | Act as the technicians' devices | Any recent Android or iPhone with Chrome or Safari |
| USB flash drive or external drive, 32 GB or more | Backups (DEC-36) | Can be skipped for a short demo |

### For a real farm

| Item | Why | Notes |
| :---- | :---- | :---- |
| Laptop or small PC as above, used only for FPMS | Always-on server | A laptop's battery acts as a small UPS. A desktop needs a UPS. |
| UPS (650 VA or more) for the router, plus an AVR or surge protector | Brownouts and power cuts | Without power to the router, the phones lose the server. |
| Wi-Fi router that can reserve an IP address (DHCP reservation) | Keeps the server's address fixed | Most home routers can. |
| Outdoor (weatherproof) access point, if the ponds are out of the router's reach | Wi-Fi at the pond banks | Walk the dikes with a phone first and check the signal at each pond. |
| Ethernet cable from the laptop to the router | More reliable than Wi-Fi for the server | |
| Two external drives | Daily backups and a weekly off-site copy (runbook section 3) | One stays at the farm, the other with the Owner |
| Rugged or waterproof-cased Android tablets or phones | Logging at the pond | One per technician on duty |
| Printer (optional) | Printable log sheets, tally sheets and dispatch receipts | For days the system is down |

## 3. Choose the server's address

Phones reach the server by its IP address on the Wi-Fi, for example `https://192.168.1.10`. The examples below use `192.168.1.10`; replace it with your address everywhere.

1. Connect the laptop to the router.
2. In the router's admin page, reserve an IP address for the laptop (often under *DHCP reservation*, *Address reservation* or *Static lease*).
3. Restart the laptop. In PowerShell, run `ipconfig` and confirm the laptop has that address.
4. In Windows, open *Settings › Network & Internet › the connection*. Set the network profile to **Private**. The firewall rule in step 9 only applies to private networks.

## 4. Prepare the laptop

- **Power:** set *Sleep* to **Never** when plugged in, and *When I close the lid* to **Do nothing**.
- **Updates:** in Windows Update, set *Active hours* to cover the working day, so Windows does not restart during feeding rounds.
- **Account:** use an administrator account for the installation.
- **Folders:** create `C:\FPMS\app`, `C:\FPMS\migrator`, `C:\FPMS\cert` and `C:\FPMS\scripts`.

## 5. Install the software

Install these on the laptop:

| Software | Where | Notes |
| :---- | :---- | :---- |
| SQL Server 2022 Express | Microsoft's SQL Server downloads page | Choose **Basic**. The instance is named `SQLEXPRESS`. |
| `sqlcmd` | `winget install Microsoft.Sqlcmd` | Used below and by the backup scripts |
| ASP.NET Core Runtime 9.0 (Hosting Bundle) | Microsoft's .NET 9.0 downloads page | Runs the API and the migrator |
| mkcert | `winget install FiloSottile.mkcert` | Makes the HTTPS certificate (step 8) |
| 7-Zip (for the off-site backup) | `winget install 7zip.7zip` | Needed by `fpms-jobs.ps1 -Job Offsite` |

To build the release package on the same laptop (step 6), also install:

- the .NET 9 SDK;
- Node.js 22;
- Git;
- Yarn: run `npm install -g yarn` after installing Node.js.

## 6. Build the release package

Run this on the laptop, or on your development computer and copy the folders across. In PowerShell, from the repository folder:

```powershell
# The web app
cd angular
yarn install --frozen-lockfile
npx ng build --configuration production
cd ..

# The API and the migrator
dotnet publish aspnet-core\src\Capstone.Web.Host -c Release -o C:\FPMS\app
dotnet publish aspnet-core\src\Capstone.Migrator -c Release -o C:\FPMS\migrator

# The API serves the web app from its wwwroot folder
Copy-Item angular\dist\browser\* C:\FPMS\app\wwwroot -Recurse -Force

# The backup scripts
Copy-Item scripts\backup\windows\* C:\FPMS\scripts -Force
```

Now tell the web app where the server is. Edit `C:\FPMS\app\wwwroot\assets\appconfig.production.json` and set both addresses to the server's address:

```json
"remoteServiceBaseUrl": "https://192.168.1.10",
"appBaseUrl": "https://192.168.1.10",
```

Repeat this edit after every new build.

## 7. Create the database

In PowerShell as the administrator who installed SQL Server:

```powershell
$env:ConnectionStrings__Default = 'Server=.\SQLEXPRESS;Database=CapstoneDb;Trusted_Connection=True;TrustServerCertificate=True'
$env:SystemAdmin__InitialPassword = 'Write-a-strong-password-here-1!'
cd C:\FPMS\migrator
dotnet Capstone.Migrator.dll -q
```

This creates `CapstoneDb`, the System Administrator (`admin`), the roles and the reference data.

- **Capstone demo only:** add `--sample` to also load the sample farms (`rkabubba-aqua` and `sarangani-aqualand`, password `Fpms@2026`). Never use `--sample` for a real farm.
- **Keep the password safe:** keep the `admin` password in a sealed note with the Farm Owner (runbook section 6).

Then switch on the database setting the app expects, and give the server's own Windows account (`SYSTEM`) access. The API and the backup tasks run as `SYSTEM`:

```powershell
sqlcmd -S .\SQLEXPRESS -E -b -Q "ALTER DATABASE [CapstoneDb] SET READ_COMMITTED_SNAPSHOT ON WITH ROLLBACK IMMEDIATE"
sqlcmd -S .\SQLEXPRESS -E -b -Q "IF SUSER_ID('NT AUTHORITY\SYSTEM') IS NULL CREATE LOGIN [NT AUTHORITY\SYSTEM] FROM WINDOWS; ALTER SERVER ROLE dbcreator ADD MEMBER [NT AUTHORITY\SYSTEM];"
sqlcmd -S .\SQLEXPRESS -E -b -d CapstoneDb -Q "IF USER_ID('NT AUTHORITY\SYSTEM') IS NULL CREATE USER [NT AUTHORITY\SYSTEM] FOR LOGIN [NT AUTHORITY\SYSTEM]; ALTER ROLE db_owner ADD MEMBER [NT AUTHORITY\SYSTEM];"
```

Using Windows sign-in means there is no database password to store. `dbcreator` is needed by the restore test in the runbook.

## 8. Make the HTTPS certificate

Browsers only allow sign-in over HTTPS. mkcert creates a small certificate authority on the laptop and a certificate for the server's address:

```powershell
mkcert -install
mkcert -pkcs12 -p12-file C:\FPMS\cert\fpms.pfx 192.168.1.10 fpms.local
mkcert -CAROOT
```

- **Certificate password:** the `.pfx` password is `changeit` (mkcert's default).
- **Root certificate:** the last command prints a folder. Copy `rootCA.pem` from it to a USB drive or send it to each phone; step 11 installs it there.
- **Expiry:** this certificate lasts about two years. DEC-22 asks for a one-year certificate, so renew it yearly (runbook section 5).
- **Keep private:** never share `rootCA-key.pem`, the file in the same folder, and never put it in the repository.

## 9. Configure and start the API

Set the settings once, as machine environment variables, in PowerShell **as Administrator**. Generate the token key first:

```powershell
$key = -join ((48..57) + (65..90) + (97..122) | Get-Random -Count 48 | ForEach-Object { [char]$_ })
setx /M Authentication__JwtBearer__SecurityKey $key
setx /M ASPNETCORE_ENVIRONMENT "Production"
setx /M ConnectionStrings__Default "Server=.\SQLEXPRESS;Database=CapstoneDb;Trusted_Connection=True;TrustServerCertificate=True"
setx /M App__ServerRootAddress "https://192.168.1.10/"
setx /M App__ClientRootAddress "https://192.168.1.10/"
setx /M App__CorsOrigins "https://192.168.1.10"
setx /M Kestrel__Endpoints__Http__Url "https://0.0.0.0:443"
setx /M Kestrel__Certificates__Default__Path "C:\FPMS\cert\fpms.pfx"
setx /M Kestrel__Certificates__Default__Password "changeit"
setx /M FPMS_CERT_PATH "C:\FPMS\cert\fpms.pfx"
setx /M FPMS_CERT_PASSWORD "changeit"
```

`docs/api-and-keys.md` section 6 explains each setting.

Allow phones to reach the server:

```powershell
New-NetFirewallRule -DisplayName "FPMS HTTPS" -Direction Inbound -Protocol TCP -LocalPort 443 -Action Allow -Profile Private
```

Start the API when Windows starts, and restart it if it stops. The API has no Windows-service mode, so a startup task runs it:

```powershell
$action   = New-ScheduledTaskAction -Execute "C:\Program Files\dotnet\dotnet.exe" -Argument "C:\FPMS\app\Capstone.Web.Host.dll" -WorkingDirectory "C:\FPMS\app"
$trigger  = New-ScheduledTaskTrigger -AtStartup
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -ExecutionTimeLimit ([TimeSpan]::Zero) -RestartCount 999 -RestartInterval (New-TimeSpan -Minutes 1)
Register-ScheduledTask -TaskName "FPMS API" -Action $action -Trigger $trigger -Settings $settings -User "SYSTEM" -RunLevel Highest -Force
Start-ScheduledTask -TaskName "FPMS API"
```

The working directory must be `C:\FPMS\app`, or the API will not find the web app in `wwwroot`. Restart the laptop once, so the startup task and the new environment variables are tested together.

## 10. First check on the laptop

1. Open `https://192.168.1.10/health` in a browser. It should show `Healthy`.
2. Open `https://192.168.1.10`. Sign in with farm code blank (host), user `admin` and the password from step 7. Change the password when asked.
3. Open **System health**. On a new install, the only alerts should be the backup alerts. These alerts clear after step 12.
4. Create the farm and its Owner, or with `--sample`, sign in as `emesyu` (farm code `rkabubba-aqua`).

## 11. Phones and tablets

Do this once on each device:

1. Join the farm Wi-Fi.
2. Install `rootCA.pem` as a trusted certificate:
   - **Android:** *Settings › Security › Encryption & credentials › Install a certificate › CA certificate*. The wording varies by brand.
   - **iPhone or iPad:** open the file to install the profile, then turn it on under *Settings › General › About › Certificate Trust Settings*.
3. Open `https://192.168.1.10` in Chrome or Safari. The padlock should show no warning.
4. Add the page to the home screen. It then opens like an app.
5. Sign in with the farm code, user name and password.

## 12. Backups

Plug in the backup drive (shown here as `E:`) and register the schedule (runbook section 3, DEC-36):

```powershell
setx /M FPMS_OFFSITE_PASSPHRASE "a-long-passphrase-kept-in-a-sealed-note"
powershell -File C:\FPMS\scripts\register-tasks.ps1 -ScriptPath C:\FPMS\scripts\fpms-jobs.ps1 -BackupRoot E:\FPMS-backups -OffsiteDir F:\FPMS-offsite
powershell -File C:\FPMS\scripts\fpms-jobs.ps1 -Job Full -BackupRoot E:\FPMS-backups
```

- **Folder access:** the SQL Server service account must be able to write to `E:\FPMS-backups`. Give it *Modify* on the folder's Security tab; the account is usually `NT SERVICE\MSSQL$SQLEXPRESS`.
- **Check:** after the first full backup, **System health** should show it as OK.
- **For a short demo:** a single manual full backup is enough.

## 13. Daily use and shutdown

- **Starting up:** turn on the router first, then the laptop. The API starts by itself in about a minute.
- **Shutting down:** use *Start › Shut down*. Do not just close the lid or pull the plug.
- **Checks:** look at **System health** once a day. The runbook explains each alert.
- **Updates:** for a new version, follow runbook section 7. Rebuild (step 6), redo the `appconfig.production.json` edit, run the migrator **without** `--sample`, and restart the "FPMS API" task.

## 14. Troubleshooting

| Problem | Check |
| :---- | :---- |
| A phone cannot open the page | Is it on the same Wi-Fi? Does `ping 192.168.1.10` answer from another computer? Is the network profile set to Private (step 3)? Does the firewall rule exist? |
| A certificate warning on a phone | `rootCA.pem` is not installed as trusted (step 11), or the address typed is not one the certificate covers (step 8) |
| The page loads but sign-in fails with a network error | `appconfig.production.json` does not point to the server's address (step 6) |
| `/health` does not answer | In Task Scheduler, open "FPMS API" and read *Last run result*. To see the error, run `dotnet C:\FPMS\app\Capstone.Web.Host.dll` from `C:\FPMS\app` in an Administrator PowerShell. Logs are in `C:\FPMS\app\App_Data\Logs`. |
| `/health` reports the database as unhealthy | Is the *SQL Server (SQLEXPRESS)* service running? Was the `SYSTEM` access in step 7 granted? |
| The red "backups or storage" banner | No backup has run yet, or a backup task failed. See step 12 and runbook section 2. |
