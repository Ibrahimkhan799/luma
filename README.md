# Luma

Cinema listings for Pakistan in one page: showtimes, prices and seat previews from CineStar, Universal, Cinepax, CUE and Nueplex.

Live: https://luma-cinema-eosin.vercel.app

## Run it on Windows

Needs Python 3.10+ with `requests` and `lxml`.

```
pip install requests lxml
```

Then open `outputs/Luma/Start Luma.cmd`. The page is served at http://127.0.0.1:48736/.

## Change it

Edit the files in `work/`, never `outputs/Luma/Luma.html`, which is generated. The Python service, `outputs/Luma/luma.pyw`, is edited directly.

```
cd work
npm install
node lumabuild.cjs
node checkwide.cjs
```

`checkwide.cjs` is the regression walkthrough and needs Google Chrome.

## Deploy to Vercel

From the project folder:

```
node work/vercelbuild.cjs
cd outputs/Vercel
npx vercel deploy --prod
```

`outputs/Seatwave.html` is the original Avengers: Doomsday app, kept as it was. `CLAUDE.md` has the detailed notes on every file.
