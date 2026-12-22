# Security

30-Minute Coach needs no sign-in and stores no personal data. If you find a security problem, email kyle@trainandable.net with "30MC security" in the subject. Please don't open a public issue for it.

- No secrets live in this repository. Deploy settings that need protecting are kept in Cloudflare, never here.
- Inputs are checked against fixed lists and short length limits; requests are size-capped and rate-limited.
- Anonymous usage rows hold only workout length, days, place, level, training history, goal, equipment, styles, a too easy, just right or too hard rating, and small step counts (which question, session number or tool was reached). Never names, emails, IP addresses, injuries, body size, lifestyle or health answers.
- A training log reaches the server only if the person taps Share my log on the web page. It holds plan choices, dates and the numbers they wrote, never notes, and one tap deletes it. There is no endpoint that reads usage rows or shared logs back; they are only reviewed in the Cloudflare dashboard.
