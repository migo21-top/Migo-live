PLAYR - Live filter and match details header fix

- Removed the kickoff-time-only fallback that incorrectly classified scheduled/NS fixtures as Live.
- Match categories now follow explicit PitchAPI fixture status: in-play statuses are Live, NS/scheduled are Upcoming, and FT/final are Finished.
- Postponed fixtures remain out of the Live filter.
- A pre-kickoff 0-0 placeholder remains hidden as a dash because upcoming matches are not rendered with a score.
- Reset the match modal scroll position and horizontal tab strip when opening a match so the match header and first tab are visible on mobile.

Important: this deliberately favors correct filtering over guessing. If PitchAPI itself continues to label an actually-playing fixture as NS, the UI will not falsely call it Live; provider status needs to be corrected or verified from its live endpoint.

No ad network was integrated. Ads must not be triggered by backend API request counts or auto-refreshed to manufacture impressions. Add approved ad slots only after the publisher account and placement IDs are available.
