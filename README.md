# 타원곡선 연구 아카이브 (QTrace)

arXiv와 GitHub에서 모은 타원곡선 연구, 연구자·팀 기록, 그리고 Q 위 타원곡선의
랭크 하한 리더보드를 보여 주는 사이트입니다.

- 사이트: https://founder-dna-one.vercel.app/ (첫 화면이 `/qtrace`로 이동합니다)
- 같은 저장소에 Founder DNA 앱이 함께 있으며 `/founder`에서 열립니다.

## QTrace research leaderboard

The site root `/` redirects to QTrace at `/qtrace` (Vercel and the Express
server). The Founder DNA homepage moved to `/founder`; its other routes are
unchanged, and the QTrace header links back to it. The leaderboard uses
[whydumb/site](https://github.com/whydumb/site/tree/c6deb82dfda320f17bbc0fbca3a83c1f57642dd6)
as its base. The portable snapshot and external script live in
`public/qtrace.html` and `public/qtrace.js`. No additional environment variables are required.

Run `npm ci`, `npm run build`, then `npm run server`. Open
`http://localhost:8080/qtrace/#teams` or `/qtrace/#leaders`.
Vercel uses the existing root build and the Express function for
`GET /api/qtrace/live`. The client checks public arXiv metadata and the
curated GitHub list every five minutes while visible. Unavailable sources
fall back to stored data. Keep the allowlist in `server/qtrace.mjs`
in sync with the embedded repository catalog when updating the snapshot.

An automatic team is the complete unordered set of coauthors on a paper.
Custom teams count papers shared by at least two selected researchers.
The page is public on a public deployment. Custom teams and watchlists
are browser-local and are never submitted to the API.

### Rank lower bounds

The default QTrace view (`/qtrace/#ranks`) shows elliptic curves over Q.
`GET /api/qtrace/ranks` reads the public ICARM database, keeps the highest
certified lower bound per rational isomorphism key and returns compact
[id, lower bound, UTC registration timestamp, submitter] rows. Tied records
share a place. Periods use UTC registration days ending on the feed date.
Search and lower-bound filters preserve places within the selected period.

The board checks the feed hourly while visible, with a browser cache and
an embedded 2026-12-19 fallback. Run `npm run update:ranks` to refresh that
fallback and this date from the live feed. ICARM verifies independence. A lower bound
is not an exact rank. Discoverer, team, AI and milestone entries are a
reviewed subset in `public/qtrace-ranks.js`. Check the linked curve comments
and [Dujella's record history](https://dujella.github.io/tors/rankhist.html)
before extending them. Submitter names alone are insufficient for attribution.

This research made use of the [Elliptic Curve Rank Leaderboard](https://elliptic-rank.icarm.cloud/),
maintained by the Institute for Computer-Aided Reasoning in Mathematics
(ICARM) under NSF Grant DMS 2425401.
