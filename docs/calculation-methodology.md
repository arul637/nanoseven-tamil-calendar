# Calculation Methodology

## Astronomical Library

This application bundles **Astronomy Engine** (`js/vendor/astronomy.browser.min.js`) by Don Cross under the **MIT License**.

- **Sun Longitude**: `Astronomy.SunPosition(time).elon` (apparent geocentric tropical ecliptic longitude of date).
- **Moon Longitude**: `Astronomy.EclipticGeoMoon(time).lon` (apparent geocentric tropical ecliptic longitude of date).
- **Lunar Phase / Tithi Angle**: `Astronomy.MoonPhase(time)` and `Astronomy.SearchMoonPhase(deg, start, limit)`.
- **Observer Rise/Set**: `Astronomy.SearchRiseSet(body, observer, dir, dayStart, 1)` starting from local midnight in the observer's IANA timezone (default: `Asia/Kolkata`).

Swiss Ephemeris was not bundled because its free license requires AGPL compliance (or a commercial license), whereas Astronomy Engine is MIT-licensed and runs completely client-side with zero backend dependencies.

## Ayanamsa

Default: **Lahiri (Chitrapaksha)** anchored to the official Indian Calendar Reform Committee (ICRC) epoch:
- **Base**: `23° 15′ 00.658″` at `1956-03-21 00:00:00 TT` (`JD 2435553.5`).
- **Precession**: `5029.0966″·T + 1.11113″·T² − 0.000006″·T³`.
- **Nutation in longitude (Δψ)**: Dominant IAU 1980 periodic terms (`Ω`, `2L`, `2L′`, `2Ω`), accurate to ~1 arcsecond.

Additional selectable options in Settings:
- **KP (Krishnamurti)** (~5′49″ below Lahiri)
- **B.V. Raman** (~1°27′ below Lahiri)
- **Fagan-Bradley** (~53′ above Lahiri)

## Daily Panchangam (Udaya Standard)

Each civil day is evaluated at **local sunrise** (Udaya):
- **Tithi**: 30 intervals of `12°` in `Moon − Sun` elongation, with exact start/end crossings computed to ~0.5 s.
- **Nakshatra**: 27 intervals of `13°20′` (`360°/27`) in sidereal Moon longitude, plus Pada (`1..4`), lord, and exact start/end times.
- **Yoga**: 27 intervals of `13°20′` in `(sidereal Sun + sidereal Moon) mod 360°`.
- **Karana**: 60 half-tithis of `6°` mapping to the 4 fixed (`Kimstughna`, `Shakuni`, `Chatushpada`, `Naga`) and 7 movable karanas.
- **Sun & Moon Rashis**: 12 sidereal zodiac signs of `30°` each.
- **All-Day Transitions**: Additional tithis/nakshatras occurring between sunrise and next sunrise are displayed in the detail modal.

## Solar Tamil Calendar

- Exact **Sankramanam** (solar ingress into each `30°` sidereal rashi) is found via coarse stepping and bisection to `< 1 second`.
- Configurable **Sankramanam civil-day rule**:
  - **Sunset rule (default — traditional Tamil Thirukanitham)**: If ingress occurs before local sunset, that day is Day 1; if after sunset, the following sunrise day is Day 1.
  - **Sunrise rule**: Day 1 if ingress occurs before local sunrise, otherwise next day.
  - **Midnight rule**: Civil date containing the ingress instant.
- **60-year Samvatsara cycle** (`Prabhava`–`Akshaya`) anchored to `1987–88 = Prabhava` (`2026–27 = Parabhava`, `2027–28 = Plavanga`, `2028–29 = Kilaka`).

## Muhurta & Inauspicious Timings

Derived directly from observer-specific local sunrise and sunset:
- **Rahu Kalam, Yamagandam, Kuligai**: 8 equal divisions of daytime (`sunrise` to `sunset`).
- **Abhijit Muhurtham**: 8th of 15 daytime muhurtas (traditionally skipped on Wednesdays).
- **Brahma Muhurtham**: 96 to 48 minutes before sunrise.
- **Pradosha Kalam**: 24 minutes before sunset to 72 minutes after sunset.
- **Nishita Kalam**: 8th of 15 night muhurtas (midpoint of night).
- **Nalla Neram**: Traditional Tamil weekday auspicious windows anchored to local sunrise.
