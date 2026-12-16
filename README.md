# Dermatološka ambulanta Rogelj Fabjan

Static demo for a fictional clinic. The schedule is generated in the browser with a fixed seed. Bookings stay in `localStorage`. There is no server API.

Doctors: dr. Nika Juriševič (`nika-jurisevic`) and dr. Andrej Zupan (`andrej-zupan`). Hours are Monday to Friday, 08:00 to 16:00 Europe/Ljubljana, 30-minute slots from 08:00 through 15:30, from 17 December 2026 through 15 January 2027. Weekends and 24, 25, 26, 31 December 2026 and 1 and 2 January 2027 are closed.

Reference files:

- `/rogelj-fabjan-demo/data/doctors.json`
- `/rogelj-fabjan-demo/data/schedule.json`

```bash
npm ci
npm run build
```

The static site is written to `out/` and deployed to GitHub Pages by `.github/workflows/pages.yml`.
