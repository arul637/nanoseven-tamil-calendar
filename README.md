# Tamil Panchangam — Divine Calendar

A complete, responsive, zero-backend **HTML5 / CSS3 / Vanilla ES6+** Tamil Panchangam & Hindu Festival Calendar application powered by real astronomical calculations.

## Features

- **100% Mathematical Predictions (1950–2100)**: Zero hardcoded annual festival dates. Automatically computes future **Amavasai**, **Pournami**, **Krithigai**, **Ekadashi** (Smarta & Vaishnava), **Pradosham** (incl. Shani & Soma), **Sashti / Soorasamharam**, **Sankatahara Chaturthi**, **Vinayagar Chaturthi**, **Maha Shivaratri**, **Arudra Darshan**, **Karthigai Deepam**, **Thai Pongal**, **Tamil Puthandu**, **Thai Poosam**, **Vaikasi Visakam**, **Panguni Uthiram**, **Masi Magam**, **Aadi Perukku**, **Avani Avittam**, **Navaratri**, **Saraswathi Poojai**, **Vijayadashami**, **Deepavali**, **Krishna Jayanthi**, **Rama Navami**, **Hanuman Jayanthi**, and **Akshaya Tritiya**.
- **Exact Daily Panchangam**: Sunrise-based Tithi, Paksha, Nakshatra (with Pada & transitions), Yoga, Karana, Moon/Sun Rashi, Tamil solar month/date & 60-year Samvatsara cycle, Sunrise/Sunset/Moonrise/Moonset, Rahu Kalam, Yamagandam, Kuligai, Nalla Neram, Abhijit Muhurtham, and Pradosha Kalam.
- **Tamil Nadu Calendar**: Calculations use Chennai as the fixed reference location and India Standard Time.
- **Bilingual (English & Tamil)**: Instant Unicode Tamil (`Noto Sans Tamil`) switching without page reload.
- **Design System**: Dark glass interface with responsive layouts and the seven brand colors (`#DC2625`, `#ED600A`, `#EAA004`, `#1C9D4B`, `#2764F4`, `#B726CD`, `#6A2BD8`).
- **Exports**: Download `.ics` calendar events (single day or full year), copy formatted summaries, and print-friendly layouts.

## Screenshots

| Yearly Calendar | Daily Panchangam | Tamil Dashboard |
|---|---|---|
| ![Yearly calendar](images/screenshots/1.webp) | ![Daily Panchangam](images/screenshots/2.webp) | ![Tamil dashboard](images/screenshots/3.webp) |

## Customizing Artwork & Logo

- **Background image**: The page background uses `images/lord-shiva.webp`.
- **Logo**: Replace `images/logo.svg` with your own artwork.

## Local Usage

Serve the folder with any static HTTP server (ES modules require HTTP rather than `file://`):

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

## GitHub Pages Deployment

The public site is hosted at **[https://arul637.github.io/nanoseven-tamil-calendar/](https://arul637.github.io/nanoseven-tamil-calendar/)** from the `main` branch root.

## Documentation

- [Calculation Methodology](docs/calculation-methodology.md)
- [Festival Rules](docs/festival-rules.md)
- [Validation Report](docs/validation-report.md)

## License & Credits

Astronomical calculations use **Astronomy Engine** by Don Cross (MIT License, bundled at `js/vendor/astronomy.browser.min.js`).
