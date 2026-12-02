# ✨ Papa Snurf's Arcane Web Flasher

A fully styled, GitHub-Pages-ready installer site for **Papa Snurf's Dungeon Assistant** and the **classic ESP32-2432S028R / 2.8-inch CYD**. Inspired by the approved blue-elf landing artwork, with custom purple/gold/cyan theming, sparkles, an arcane installer frame, an interactive D20 (1–20, keyboard/touch accessible, reduced-motion support), onboarding, backups, a release-integrity gate, and FAQ.

## Important release state

**The provided Stage 2.5 B5b WIP archive contains no firmware binary and explicitly says `NOT FLASHABLE`.** It was used **only as the source of the approved portal artwork**. No untested firmware is included or enabled. The website operates as a real, deployable site now; its install button intentionally remains locked until an approved flash image is added.

The **latest physically accepted R10.2 project source/build must be supplied separately**. Do not use the Stage 2.5 B5b archive to create a public release. This site does **not** re-create, synthesize or claim to contain that newer firmware.

## Preview locally

Open `index.html` to see the design. For browser-accurate preview, from the site folder run:

```bash
python3 -m http.server 8000
```

Go to `http://localhost:8000` in a desktop browser. The install action remains disabled. Live Web Serial installation requires a suitable browser and **HTTPS** for a hosted site (localhost is an allowed development exception).

## Publish the website to GitHub Pages

1. Create a new GitHub repository, e.g. `papa-snurf-flasher`.
2. Upload **the contents of this folder** to the repository root: `index.html`, `styles.css`, `app.js`, `dice.js`, `release.json`, `artwork/`, `tools/`, and everything else here.
3. In the repository, go to **Settings → Pages → Build and deployment → Deploy from a branch → main / root → Save**.
4. Open `https://YOUR-USERNAME.github.io/papa-snurf-flasher/` (replace with your actual username). Do not claim the flasher is live until the final binary has been published and real-device tests have passed.
5. Add a unique custom domain later if you want; GitHub Pages supports HTTPS.

The design works before publishing firmware. The install action remains disabled with the message **Awaiting Approved Firmware**.

## Prepare a release after final firmware has passed acceptance

**Release gates:**

- Final, approved PlatformIO source; no WIP; verify the hardware env `cyd_esp32_2432s028r` and same 4 MB layout.
- Rebuild natively with `pio run -e cyd_esp32_2432s028r` from that approved source, and inspect the generated bootloader, partitions, boot_app0 and app binary.
- Copy full microSD card(s) to a dated folder away from the device; perform Arcane Vault export and confirm saved characters/encounters.
- Perform hands-on testing of **both** boards and roles; verify screen, touch, boots, save data, Party Link, and correct microSD collection card for each role. Avoid changing old partitions without an explicit data migration plan.
- Prepare a merged ESP32 firmware image with **esptool**, and publish only the firmware matching that exact accepted source.

Once you have the final build and `esptool` installed in your Python environment:

```bash
python3 -m pip install esptool
python3 tools/publish_release.py \
  --project /path/to/FINAL_APPROVED_PLATFORMIO_PROJECT \
  --version 2.6.0-R10.2 \
  --notes "Physically accepted R10.2 release; check card compatibility."
```

This creates a verified **candidate binary, manifest and release.json**. The install button **stays locked** while `enabled` is `false`. Paths are auto-located for the expected PlatformIO project layout; `--bootloader`, `--partitions`, `--boot-app0` and `--app` can be supplied if your build uses other paths. Use the actual release's version string, not the example.

Only after **real-device acceptance**, run the same command with an additional explicit approval marker:

```bash
python3 tools/publish_release.py \
  --project /path/to/FINAL_APPROVED_PLATFORMIO_PROJECT \
  --version YOUR-VERIFIED-EDITION \
  --notes "Your real release notes here" \
  --publish --approval BOTH_CYDS_VALIDATED
```

Publish the updated `release.json`, `manifest.json` and `firmware/*.bin` to GitHub Pages. The website verifies that (1) the release is enabled, (2) the manifest matches exact chip family, image and offset, (3) firmware is present, (4) its bytes resemble a merged ESP32 image, and (5) **SHA-256 matches**. If **any** check fails the installer stays disabled. This is a consistency/integrity check, **not cryptographic authentication of the author**; only publish files from a trusted release source.

### Firmware packaging details

The script merges four native PlatformIO output images using the **ESP32 / 4 MB** layout and *DIO / 40 MHz* flash configuration. These must correspond to the same accepted build:

| Offset | Image |
|---|---|
| `0x1000` | ESP32 bootloader |
| `0x8000` | partition table |
| `0xE000` | Arduino boot_app0 |
| `0x10000` | firmware app |

It creates a merged 0-offset image compatible with [ESP Web Tools](https://esphome.github.io/esp-web-tools/) and asks the installer to offer an **erase-data choice** on new installations. **Do not assume that declining erase preserves data in all upgrade situations.** Repartitioning and old/new data formats can still break saved data. Do not use this site to flash any board other than the target classic CYD.

## What's in the box

- `index.html` — self-contained home page, installer and FAQ.
- `styles.css` — responsive animation, sparkly magical layout, reduced-motion support.
- `app.js` — release manifest and checksum validation; browser, HTTPS, backup gates; ESP Web Tools installer.
- `artwork/approved-portal-original.png` — exact original approved portal illustration copied from project archive.
- `artwork/approved-portal.webp` — visually optimized copy for fast web display.
- `release.json` — defaults `enabled: false` (correct for current archive).
- `tools/publish_release.py` — explicit, gated release packager (requires native-approved PlatformIO binaries and esptool).
- `firmware/README.txt` — holds place for the *future* approved `.bin` file.
- `.nojekyll` — bypasses GitHub Pages Jekyll processing.

## Browser support & known limitations

- **Recommend desktop Chrome or Edge** with Web Serial. Safari is not supported for this workflow.
- USB **data** cable needed. Use one CYD at a time; close any serial monitor before connecting.
- A USB flasher programs the ESP32; it **does not flash or provision microSD cards**. Player/DM microSD content must be prepared separately.
- This site is a frontend. Hosting and flashing on the user's real hardware cannot be tested in the delivery environment; both must be validated after release.
- The site's user-facing game-features section describes the broader project, but **the exact set in each release depends on the actual verified binary**.

ESP Web Tools documentation: <https://esphome.github.io/esp-web-tools/>  
Espressif esptool merge documentation: <https://docs.espressif.com/projects/esptool/en/latest/esp32/esptool/basic-commands.html>

### Branding update
The approved Snurf Seal supplied by the creator is preserved in `artwork/snurf-seal-original.jpeg`; the optimized header mark is `artwork/snurf-seal.webp`. The favicon uses the same artwork. No release or installer logic changed.


### Mobile centering revision
Responsive CSS prevents decorative rings from widening the viewport; the compact header is centered and stacked at phone widths. No firmware, release manifest or installer logic changes.
