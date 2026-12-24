import { Countdown } from "../components/Countdown";
import { Letter } from "../components/Letter";
import { Stage } from "../components/Stage";
import { resumeData } from "../data/resumeData";
import { getNextContest } from "../lib/contest";
import { getStats } from "../lib/live";
import narrow from "../world/thakur-narrow.json";
import thakur from "../world/thakur.json";

// Rebuilt with fresh numbers at most once an hour.
export const revalidate = 3600;

const repo = (title: string) => resumeData.projects.find((p) => p.title === title)!.github;
const out = { target: "_blank", rel: "noreferrer" } as const;
const PRACTICES = new Set(["Pull Requests", "Code Review", "Unit Testing", "Integration Testing", "OOP", "ETL", "WebSockets"]);

/** One stretch of wall in one paint. `ink` tells the fixed navigation which colour reads on it. */
function Band({ paint, ink, id, part, className, children }: { paint: string; ink: "dark" | "light"; id?: string; part?: string; className: string; children: React.ReactNode }) {
  return (
    <section id={id} className={`band ${className}`} data-paint={paint} data-ink={ink} data-part={part} style={{ background: paint }}>
      {children}
    </section>
  );
}

export default async function Home() {
  const [stats, next] = await Promise.all([getStats(), getNextContest()]);
  const skills = resumeData.skills.map((s) => ({ category: s.category, items: s.items.filter((i) => !PRACTICES.has(i)) }));

  return (
    <Stage stats={stats} skills={skills}>
      <main>
        <Band className="hero" id="top" paint="#f5ab17" ink="dark">
          <h1 aria-label="Meet Thakur">
            <span className="hero__meet" data-rig="letters" aria-hidden="true">MEET</span>
            <span className="hero__hint" aria-hidden="true">Scroll, and it drops</span>
            {[thakur, narrow].map((t, i) => (
              <svg key={i} className={`hero__name hero__name--${i ? "narrow" : "wide"}`} viewBox={`${t.x} 0 ${t.w} ${t.h}`} aria-hidden="true">
                <path d={t.d} />
              </svg>
            ))}
          </h1>
          <p className="hero__lede">Software engineer in Bengaluru. Welcome to my wall.</p>
        </Band>

        <Band className="about" id="about" part="about" paint="#c4245a" ink="light">
          <h2 className="sr">About</h2>
          <p className="big" data-rig="about">
            Meet is Hindi for friend. I&apos;m an engineering intern at Eightfold AI. The rest of the time I make apps and do competitive programming.
          </p>
          <dl className="facts">
            <div><dt>Day job</dt><dd>Engineering intern, Eightfold AI</dd></div>
            <div><dt>Lives in</dt><dd>Bengaluru</dd></div>
            <div><dt>Learning</dt><dd>{stats.duolingo.language}, {stats.duolingo.streak} days in a row on <a href={resumeData.duolingo} {...out}>Duolingo</a></dd></div>
            <div><dt>Résumé</dt><dd><a href="/resume.pdf" {...out}>One page, PDF</a></dd></div>
          </dl>
        </Band>

        <Band className="ratings" id="ratings" part="ratings" paint="#1f3ec9" ink="light">
          <h2 className="big">What I do for fun. Mostly competitive programming, some chess.</h2>
          <div className="shelf" data-rig="shelf" aria-hidden="true" />
          <ul className="scores">
            <li><a href={resumeData.leetcode} {...out}><b>{stats.leetcode.rating}</b> LeetCode</a></li>
            <li><a href={resumeData.codeforces} {...out}><b>{stats.codeforces.rating}</b> Codeforces</a></li>
            <li><a href={resumeData.codechef} {...out}><b>4 stars</b> CodeChef</a></li>
            <li><a href={resumeData.chesscom} {...out}><b>{stats.chess.rating}</b> Chess.com</a></li>
          </ul>
        </Band>

        <Band className="job job--convo" id="projects" part="projects" paint="#117a4b" ink="light">
          <h2 className="sr">Projects</h2>
          <div className="job__rig" data-rig="talk" aria-hidden="true" />
          <div className="job__say">
            <h3>Convo<wbr />Metrics</h3>
            <p>Drop in a WhatsApp or Telegram export and see how the friendship runs: who starts the conversations, how fast each person replies, and the longest silence.</p>
            <ul className="spec">
              <li>Everything runs in your browser, so nobody else sees your chat. Not even me.</li>
              <li>Search any word to see who says it most and when.</li>
              <li>Group chats work too, and you can hide the names before you share the results.</li>
            </ul>
            <p className="stack">TypeScript, Python, pandas, Pyodide</p>
            <p className="links"><a href="https://convometricsapp.vercel.app" {...out}>Try the sample chat</a> <a href={repo("ConvoMetrics")} {...out}>Source</a></p>
          </div>
        </Band>

        <Band className="job job--krono" part="projects" paint="#efe8d8" ink="dark">
          <div className="job__say">
            <h3>Krono</h3>
            <p>An Android app for competitive programmers. It puts every Codeforces, LeetCode, CodeChef and AtCoder round in one list, and rings before it starts.</p>
            <ul className="spec">
              <li>Reminders go off five minutes to an hour ahead, and they survive a reboot.</li>
              <li>Add your handles and it charts your ratings over time.</li>
              <li>Pick a rival and it shows how far ahead they are, or how far behind.</li>
            </ul>
            <p className="stack">Kotlin, Jetpack Compose, Room, Hilt, WorkManager</p>
            <Countdown next={next} />
            <p className="links"><a href={`${repo("Krono")}/releases`} {...out}>Download for Android</a> <a href={repo("Krono")} {...out}>Source</a></p>
          </div>
          <div className="job__rig" data-rig="wheel" aria-hidden="true" />
        </Band>

        <Band className="job job--play" part="projects" paint="#ff8fa9" ink="dark">
          <div className="job__say">
            <h3>Playdeck</h3>
            <p>Three multiplayer games you can join with a link, no account needed: Blindspot, Barricade and Battleship.<span className="if-run"> This board is Barricade. Race to the crown and wall your friends in.</span></p>
            <ul className="spec">
              <li>In Blindspot everyone can see who you are except you.</li>
              <li>You can&apos;t box anyone in completely. The game checks for a way out after every wall.</li>
              <li>If your Wi-Fi drops, your seat is still there when you get back.</li>
            </ul>
            <p className="stack">TypeScript, Node.js, Socket.IO, React, Zod</p>
            <p className="try"><strong>Tap the board to add a wall.</strong> <output data-read="maze" /></p>
            <p className="links"><a href="https://playydeck.vercel.app" {...out}>Play a round</a> <a href={repo("Playdeck")} {...out}>Source</a></p>
          </div>
          <div className="job__rig" data-rig="maze" aria-hidden="true" />
        </Band>

        <Band className="skills" id="skills" part="skills" paint="#a8431f" ink="light">
          <h2 className="big">The tools I reach for.<span className="if-run"> Give them a stir.</span></h2>
          <div className="tray" data-rig="tray" aria-hidden="true" />
          <dl className="kit">
            {skills.map((s) => (
              <div key={s.category}><dt>{s.category.replace(" & Practices", "")}</dt><dd>{s.items.join(", ")}</dd></div>
            ))}
          </dl>
        </Band>

        <Band className="contact" id="contact" part="contact" paint="#0a4035" ink="light">
          <div className="contact__say">
            <h2 className="big">Say hi. Projects, questions, odd ideas, anything.</h2>
            <Letter email={resumeData.email} />
            <ul className="links">
              <li><a href={resumeData.github} {...out}>GitHub</a></li>
              <li><a href={resumeData.linkedin} {...out}>LinkedIn</a></li>
              <li><a href={resumeData.codeforces} {...out}>Codeforces</a></li>
              <li><a href="/resume.pdf" {...out}>Résumé</a></li>
            </ul>
          </div>
          <div className="contact__rig" data-rig="post" aria-hidden="true" />
        </Band>
      </main>
    </Stage>
  );
}
