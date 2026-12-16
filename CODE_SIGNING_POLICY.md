# Code signing policy

Free code signing provided by [SignPath.io](https://about.signpath.io), certificate by
[SignPath Foundation](https://signpath.org).

**Status:** application to SignPath Foundation to be submitted (not yet accepted). Releases
published so far are **not** signed. The release workflow already contains the signing step, left
commented out until the application is accepted; the SHA-256 checksum published with each release
will then be computed on the signed executable.

## What is signed

Only the Windows executable of this project, `tarkov-tracker-windows-x64.exe`, built from the
source code of this repository by GitHub Actions
([release workflow](.github/workflows/release.yml)) when a `vX.Y.Z` tag is pushed. Executables
built on a personal computer are never signed.

## Team roles

| Role                     | Members                                                         |
| ------------------------ | --------------------------------------------------------------- |
| Committers (authors)     | [RobinGraffinWebDevJr](https://github.com/RobinGraffinWebDevJr) |
| Reviewers                | [RobinGraffinWebDevJr](https://github.com/RobinGraffinWebDevJr) |
| Approvers (each release) | [RobinGraffinWebDevJr](https://github.com/RobinGraffinWebDevJr) |

Changes proposed by anyone else are reviewed by a reviewer before being merged. Every signing
request is approved manually. Team members use multi-factor authentication on GitHub and
SignPath.

## Privacy policy

Tarkov Tracker has no account, no telemetry and no analytics. It does not send your progress,
screenshots or game logs anywhere. Screen captures (price shortcut, disabled by default) keep only
the small area around the cursor, on your disk, and are never uploaded. It connects to the
following services, which see your IP address like any web server does. Requests to GitHub, the
wiki and TarkovTracker.org carry a `User-Agent` of the form `tarkov-tracker/<version>` (no
identifier of any kind):

| Service                                                                                                      | Purpose                                      | When                                                                     |
| ------------------------------------------------------------------------------------------------------------ | -------------------------------------------- | ------------------------------------------------------------------------ |
| `json.tarkov.dev`, `assets.tarkov.dev` ([tarkov.dev](https://tarkov.dev))                                    | Public game data, maps, images, item prices  | At startup, when browsing, and for price lookups and alerts              |
| GitHub ([privacy](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement)) | Update check, release notes, update download | Update check and release notes run automatically; download only on click |
| Escape from Tarkov wiki on Fandom ([privacy](https://www.fandom.com/privacy-policy))                         | Game changelog                               | Automatically                                                            |
| DeepL ([privacy](https://www.deepl.com/en/privacy))                                                          | Translation of the public game changelog     | Only if you enter your own DeepL API key                                 |
| `api.tarkovtracker.org` ([TarkovTracker](https://tarkovtracker.org))                                         | One-time import of your quest progress       | Only when you click "Import" and give your own API token (not stored)    |
| GitHub issues API (`api.github.com/repos/<this repository>/issues/<number>`)                                 | Status of a bug report you filed, no token   | Only for report numbers you added, at startup while it is still open     |
| `raw.githubusercontent.com` (tarkov.dev map data)                                                            | Map floors and view data, public file        | With the map data                                                        |

Details (in French): [Confidentialité et sécurité](docs/confidentialite.md).

## System changes and uninstallation

The Windows build is a portable executable: there is no installer. It does not change system
settings. It stores its data in `%APPDATA%\tarkov-tracker`, and creates
`Documents\Tarkov Tracker` if you use quest images. The built-in update replaces the executable
only after you click the update button.

To uninstall: close the application, delete the executable, then delete
`%APPDATA%\tarkov-tracker` and `Documents\Tarkov Tracker`.
