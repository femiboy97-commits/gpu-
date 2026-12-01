# MyKiwi Browser

Your own fork of [Kiwi Browser](https://github.com/kiwibrowser/src) (Chromium for Android), plus a website, a fork dashboard and a **Cloud Tools** extension that lets you edit any website and keep the changes.

Everything for the website and extension lives in this `mybrowser/` folder. The rest of the repository is the untouched Kiwi/Chromium source.

```
mybrowser/
├── site/            Website: /  ·  /my-browser  ·  /dashboard  (dark purple + neon green, Motion animations)
├── server/          Zero-dependency Node server (port 3000), GitHub status API, downloads
├── extension/       MyKiwi Cloud Tools (Manifest V3 Chrome extension)
├── cloud/schema.sql Database table for cloud-saved edits (Lovable Cloud / Supabase)
├── branding/        brand.env + rebrand.sh to rename the Android app
├── Dockerfile, docker-compose.yml
└── package.json
```

## 1. Run the website (one URL)

Needs Node 18+.

```bash
git clone https://github.com/femiboy97-commits/gpu-.git mykiwi   # 2.7 GB, use --depth 1 to save time
cd mykiwi/mybrowser
npm start
```

Open **http://localhost:3000/my-browser**. No `npm install` is needed.

| URL | What it shows |
|---|---|
| `/` | Homepage: hero animation, phone mockup with splash screen, animated extensions grid |
| `/my-browser` | Download APK, Cloud Tools download, features, extensions + live status, screenshots, install guide |
| `/dashboard` | Repo status, builds from `.github/workflows/build_apk.yml`, version, last build, live extension status |
| `/download/apk` | Serves `site/downloads/mykiwi.apk` if present, otherwise your latest GitHub Release APK, otherwise the Releases page |
| `/download/extension` | The Cloud Tools extension as a .zip |
| `/api/status` | JSON used by the dashboard (cached 60 s) |

Optional environment variables: `PORT`, `GITHUB_REPO` (default `femiboy97-commits/gpu-`), `GITHUB_TOKEN` (raises the GitHub API limit from 60 to 5,000 requests/hour), `APP_VERSION`.

### With Docker

```bash
cd mybrowser
docker build -t mykiwi-site .
docker run -p 3000:3000 mykiwi-site
# or: docker compose up -d
```

## 2. Cloud Tools extension

Five modules, each shown with its purpose and a live on/off dot in the popup and on the website:

| Module | Purpose |
|---|---|
| Cloud Element Editor | Click any text or number on a site, change it, keep it permanently |
| Words & Numbers Injector | Add new words or numbers next to any element, restored on every visit |
| Session Tracker | Records which sites you open, when and for how long |
| Endpoint Monitor | Lists the API endpoints (fetch/XHR) each site calls |
| Realtime Sync | Re-pulls edits every 5 s so changes from other devices appear live |

**Install:** download the zip from `/my-browser` (or use the `extension/` folder) → `chrome://extensions` → Developer mode → **Load unpacked** (Kiwi/MyKiwi: **+ (from .zip)**).

**Use:** visit any website → open the extension → **Edit text** or **Add words/numbers** → click the element. Edits are tied to the page URL and come back every time you open it.

**Connect the cloud:** edits are saved on the device until you connect a backend.
1. Create a Supabase project, or a Lovable Cloud project (its database is Supabase-compatible).
2. Run `cloud/schema.sql` in its SQL editor.
3. Open the extension's **Cloud settings**, paste the project URL and the public anon key, and press **Save & test**.

The included policies are for personal use: anyone with your anon key can read and write edits. Keep the key private, or switch to login-based policies before sharing the extension with other people.

## 3. Rebrand the Android app

Edit `branding/brand.env` (name, package, colours), then from the repo root:

```bash
bash mybrowser/branding/rebrand.sh --dry-run   # list files that mention Kiwi
bash mybrowser/branding/rebrand.sh             # apply name, package, icon, colours
git checkout -b mybrand && git commit -am "Rebrand to MyKiwi"
```

Chrome Web Store extension support, Adblock, Night mode, bottom address bar, desktop mode, downloads and the rest of Kiwi's features stay, because the script only renames strings, the package, icons and colours.

## 4. Build the APK

Kiwi is Chromium: building needs Linux, ~100 GB free disk and 16 GB+ RAM. Android Studio is used for editing and installing, not for compiling Chromium.

### Local (Ubuntu)

```bash
git clone https://chromium.googlesource.com/chromium/tools/depot_tools.git
export PATH="$PWD/depot_tools:$PATH"
cd mykiwi
git clone https://github.com/kiwibrowser/dependencies.git ../.cipd
cp ../.cipd/.gclient ../.cipd/.gclient_entries ..
sudo bash install-build-deps.sh --no-chromeos-fonts
keytool -genkey -v -keystore keystore.jks -alias dev -keyalg RSA -keysize 2048 -validity 10000 \
  -storepass public_password -keypass public_password -dname "cn=MyKiwi Browser"
mkdir -p out/android_arm64 && sed 's/target_cpu = "arm"/target_cpu = "arm64"/' .build/android_arm/args.gn > out/android_arm64/args.gn
gn gen out/android_arm64
ninja -C out/android_arm64 chrome_public_apk
# APK: out/android_arm64/apks/ChromePublic.apk
```

### Android Studio

1. File → Open → the repo folder (Java sources in `chrome/android/java`).
2. Build with the commands above, then install via **Run → Edit Configurations → APK from disk**, or `adb install -r out/android_arm64/apks/ChromePublic.apk`.

### GitHub Actions

1. GitHub → **Actions** → enable workflows on your fork.
2. Open **build apk** → **Run workflow**.
3. The existing workflow uses Kiwi's cache server (`secrets.STORAGE_HOST` etc.) and the retired `ubuntu-20.04` runner. Change `runs-on` to `ubuntu-22.04` and add your own storage secrets, or remove the rclone cache steps (builds then take many hours and may exceed GitHub's free runner limits).
4. When a run succeeds, attach the APK to a **Release**. The website's Download APK button picks up the latest release automatically, and the dashboard shows every run.

You can also drop a built APK at `site/downloads/mykiwi.apk` and the download button serves it directly.

## Licence

Kiwi Browser and Chromium are BSD-licensed. Keep `LICENSE` and the Chromium notices when distributing your fork.
