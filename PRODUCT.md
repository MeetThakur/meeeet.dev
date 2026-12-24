# Product

meeeet.dev is Meet Thakur's personal portfolio. It should be memorable in ten seconds and answer three questions in a minute: who is Meet, what have they built, how do I reach them.

**Who visits:** recruiters and engineers, usually arriving from a résumé, GitHub or LinkedIn, on a laptop or a phone.

**Sections, in order:** header, a short paragraph about Meet, ratings (Codeforces, chess, LeetCode, CodeChef, Duolingo), projects, skills and tools, contact.

## Rules

- Say that Meet is an engineering intern at Eightfold AI. Never describe the work or give figures from it.
- Do not state a graduation year, "final year" or that Meet is looking for roles.
- Do not call the projects small.
- No CGPA or degree. This is a personal site, not a college profile, so keep the tone relaxed and the jargon to the one tools line per project.
- Say competitive programming in general, not only Codeforces. The four ratings get equal weight; no rating history chart.
- Chess and Duolingo are extras: a stat and a line, never a section.
- No app screenshots. No chat layout.
- Every number is real. Ratings and streaks come from `src/lib/live.ts`, refreshed hourly, with `src/data/defaultStats.ts` as the fallback.
- Private fields in `src/data/resumeData.ts` never reach the browser. Client components take what they need as props; only server files import it.
- Copy is plain and first person.
- The page must work with the keyboard, without WebGL and with reduced motion.

The contact form posts to Formspree. The résumé is `/resume.pdf`.
