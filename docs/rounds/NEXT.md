# Next rounds, in order

1. `docs/rounds/PF-58.md`. Skip it if `docs/rounds/PF-58-REPORT.md` exists.
2. `docs/rounds/PF-59.md`. Skip it if `docs/rounds/PF-59-report.md` exists.
3. `docs/rounds/PF-60.md`. Skip it if `docs/rounds/PF-60-report.md` exists.
4. `docs/rounds/PF-61.md`. Skip it if `docs/rounds/PF-61-report.md` exists.
5. `docs/rounds/PF-62.md`. Skip it if `docs/rounds/PF-62-report.md` exists.
6. `docs/rounds/PF-63.md`. Skip it if `docs/rounds/PF-63-report.md` exists.
7. `docs/rounds/PF-64.md`. Skip it if `docs/rounds/PF-64-report.md` exists.
8. `docs/rounds/PF-65.md`. Skip it if `docs/rounds/PF-65-report.md` exists.
9. `docs/rounds/PF-66.md`. Skip it if `docs/rounds/PF-66-report.md` exists.
10. `docs/rounds/PF-67.md`. Skip it if `docs/rounds/PF-67-report.md` exists.
11. `docs/rounds/PF-68.md`. Skip it if `docs/rounds/PF-68-report.md` exists.
12. `docs/rounds/PF-69.md`. Skip it if `docs/rounds/PF-69-report.md` exists.
13. `docs/rounds/PF-70.md`. Skip it if `docs/rounds/PF-70-report.md` exists.
14. `docs/rounds/PF-71.md`. Skip it if `docs/rounds/PF-71-report.md` exists.

**From now on, do not wait for GitHub's checks and do not poll GitHub's API.** It is rate-limited and shared by every builder on this network. Push and go straight on to the next round. Write "GitHub: left to the reviewer" in the report. The reviewer watches the checks and sends a fix round if one fails.

Do the first one that is not done yet. **When all are done, do not stop yet:** run `sleep 600`, then read this file again, up to 12 times (two hours). The reviewer adds rounds here while you work. Stop only if nothing new has appeared after the 12th look.
