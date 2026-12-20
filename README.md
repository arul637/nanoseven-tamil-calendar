# Tamil Panchangam — Divine Calendar

A complete, responsive, zero-backend **HTML5 / CSS3 / Vanilla ES6+** Tamil Panchangam & Hindu Festival Calendar application powered by real astronomical calculations.

## Features

- **100% Mathematical Predictions (1950–2100)**: Zero hardcoded annual festival dates. Automatically computes future **Amavasai**, **Pournami**, **Krithigai**, **Ekadashi** (Smarta & Vaishnava), **Pradosham** (incl. Shani & Soma), **Sashti / Soorasamharam**, **Sankatahara Chaturthi**, **Vinayagar Chaturthi**, **Maha Shivaratri**, **Arudra Darshan**, **Karthigai Deepam**, **Thai Pongal**, **Tamil Puthandu**, **Thai Poosam**, **Vaikasi Visakam**, **Panguni Uthiram**, **Masi Magam**, **Aadi Perukku**, **Avani Avittam**, **Navaratri**, **Saraswathi Poojai**, **Vijayadashami**, **Deepavali**, **Krishna Jayanthi**, **Rama Navami**, **Hanuman Jayanthi**, and **Akshaya Tritiya**.
- **Exact Daily Panchangam**: Sunrise-based Tithi, Paksha, Nakshatra (with Pada & transitions), Yoga, Karana, Moon/Sun Rashi, Tamil solar month/date & 60-year Samvatsara cycle, Sunrise/Sunset/Moonrise/Moonset, Rahu Kalam, Yamagandam, Kuligai, Nalla Neram, Abhijit Muhurtham, and Pradosha Kalam.
- **Location-Aware**: Presets for Chennai, Kanchipuram, Coimbatore, Madurai, Trichy, Salem, and Tirunelveli — plus custom latitude, longitude, and IANA timezone.
- **Bilingual (English & Tamil)**: Instant Unicode Tamil (`Noto Sans Tamil`) switching without page reload.
- **Design System**: Neumorphism + Glassmorphism strictly using the 7 brand colors (`#DC2625`, `#ED600A`, `#EAA004`, `#1C9D4B`, `#2764F4`, `#B726CD`, `#6A2BD8`) with Light/Dark theme toggle.
- **Exports**: Download `.ics` calendar events (single day or full year), copy formatted summaries, and print-friendly layouts.

## Customizing Artwork & Logo

- **Background image**: Place your high-resolution Lord Shiva photo at `images/lord-shiva-background.jpg` (a deep indigo cosmic vector fallback `images/lord-shiva-fallback.svg` is used automatically if no `.jpg` is present).
- **Logo**: Replace `images/logo.svg` with your own artwork.

## Local Usage

Serve the folder with any static HTTP server (ES modules require HTTP rather than `file://`):

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

## GitHub Pages Deployment

1. Push this repository to GitHub.
2. Open **Settings → Pages**.
3. Under **Build and deployment**, select the default branch and `/ (root)` folder.
4. Save — all asset paths are relative, so it works directly under `https://<username>.github.io/<repo>/`.

## Documentation

- [Calculation Methodology](docs/calculation-methodology.md)
- [Festival Rules](docs/festival-rules.md)
- [Validation Report](docs/validation-report.md)

## License & Credits

Astronomical calculations use **Astronomy Engine** by Don Cross (MIT License, bundled at `js/vendor/astronomy.browser.min.js`).
