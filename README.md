# Tier List Maker

A desktop tier list maker. You can import your own textures for the tier labels, the rows and the page background, and change the tier letter font (Inter Bold by default, or import any .ttf/.otf/.woff).

## Install

Download `Tier-List-Maker-Setup-x.y.z.exe` from the [latest release](https://github.com/Contraption8or/tier-list-maker/releases/latest) and run it. Each time the app starts, it checks this repo for a newer release. If it finds one, it downloads it and asks whether to restart and install.

The installer isn't code-signed, so Windows SmartScreen may warn the first time you run it. Choose **More info → Run anyway**.

## Develop

```powershell
npm install
npm start
```

The whole app lives in `app/tierlist.html`. `main.js` is the Electron shell and handles update checks.

## Release an update

1. Bump `version` in `package.json`.
2. Commit and push.
3. Run `.\release.ps1`. It builds the installer and creates the GitHub release that installed copies update from.

## Credits

The Inter typeface is by Rasmus Andersson and is licensed under the SIL Open Font License 1.1 (https://github.com/rsms/inter).
