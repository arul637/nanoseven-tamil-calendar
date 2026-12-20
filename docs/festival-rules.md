# Festival & Observance Rules

All festival dates are computed dynamically in `js/festival-engine.js` from exact astronomical windows (`js/festival-rules.js` and `data/festival-metadata.json` store only metadata, never annual dates).

| Observance / Festival | Rule Type | Selection Window |
|---|---|---|
| Thai Pongal / Mattu / Kaanum / Bhogi | Solar ingress (`270°` Makara) | Thai 1 (sunset rule), Thai 2, Thai 3, Margazhi last day |
| Tamil Puthandu | Solar ingress (`0°` Mesha) | Chithirai 1 (sunset rule) |
| Aadi Perukku | Solar ingress (`90°` Karkata) | Aadi 18 |
| Maasa Pirappu | Solar ingress (all 12 rashis) | Day 1 of each Tamil solar month |
| Amavasai (incl. Aadi, Thai, Mahalaya, Hanuman Jayanthi) | Tithi 30 | Aparahna (afternoon) / sunrise fallback |
| Pournami (incl. Chitra Pournami, Avani Avittam) | Tithi 15 | Evening / sunset twilight |
| Ekadashi (incl. Vaikuntha Ekadashi in Margazhi) | Tithi 11 & 26 | Configurable **Smarta** (sunrise) or **Vaishnava** (Dashami-free Arunodaya) |
| Pradosham (incl. Shani & Soma Pradosham) | Tithi 13 & 28 | Pradosha Kalam (sunset window) |
| Sashti & Soorasamharam | Tithi 6 | Madhyahna (midday); canonical first Aippasi Amavasai cycle for Soorasamharam |
| Sankatahara Chaturthi | Tithi 19 | Local moonrise |
| Vinayagar Chaturthi | Tithi 4 | Madhyahna (midday) following Avani Amavasai cycle |
| Maha Shivaratri / Masa Shivaratri | Tithi 29 | Nishita Kalam (midnight) |
| Deepavali (Tamil Naraka Chaturdashi) | Tithi 29 | Arunodaya (pre-sunrise) in Aippasi (canonical first occurrence in double-Aippasi years) |
| Krishna Jayanthi (Gokulashtami) | Tithi 23 | Nishita Kalam in Avani |
| Sri Rama Navami | Tithi 9 | Madhyahna following Panguni Amavasai |
| Akshaya Tritiya | Tithi 3 | Sunrise following Chithirai Amavasai |
| Navaratri / Saraswathi Poojai / Vijayadashami | Tithi 1 / 9 / 10 | Fortnight following Mahalaya Amavasai |
| Krithigai (incl. Aadi & Thai Krithigai) | Nakshatra #3 (Krittika) | Sunrise / maximum daytime coverage |
| Karthigai Deepam | Nakshatra #3 (Krittika) | Sunset / Pradosha in Karthigai month |
| Arudra Darshan | Nakshatra #6 (Ardra) | Sunrise in Margazhi |
| Thai Poosam | Nakshatra #8 (Pushya) | Sunrise / daytime in Thai |
| Masi Magam | Nakshatra #10 (Magha) | Sunrise / daytime in Maasi |
| Panguni Uthiram | Nakshatra #12 (Uttara Phalguni) | Sunrise / daytime in Panguni |
| Vaikasi Visakam | Nakshatra #16 (Vishakha) | Sunrise / daytime in Vaikasi |
