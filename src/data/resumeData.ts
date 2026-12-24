export const resumeData = {
  name: "Meet Thakur",
  role: "Software Developer",
  location: "Bengaluru, India",
  email: "meet11india@gmail.com",
  website: "https://meeeet.dev",
  linkedin: "https://linkedin.com/in/MeetThakur",
  github: "https://github.com/MeetThakur",
  leetcode: "https://leetcode.com/u/Meet11_",
  // Must match the handle in the profile URL above; used by /api/stats to sync live numbers
  leetcodeUsername: "Meet11_",
  codeforces: "https://codeforces.com/profile/meet_11",
  // Must match the handle in the profile URL above; used by /api/stats for the live rating
  codeforcesHandle: "meet_11",
  codechef: "https://www.codechef.com/users/meetrix",
  chesscom: "https://www.chess.com/member/Meet-11",
  duolingo: "https://www.duolingo.com/profile/Meet11_",
  summary:
    "Computer Science undergraduate (CGPA 9.12/10). Experienced in backend engineering, full-stack development, API integration, database systems, and cross-platform mobile applications. Strong algorithmic fundamentals (Codeforces Expert, LeetCode Knight, CodeChef 4-star) with independently developed software serving 2,000+ users.",
  education: [
    {
      institution: "Noida Institute of Engineering and Technology",
      location: "Greater Noida",
      duration: "2023–2027",
      degree: "B.Tech, Computer Science and Business Systems",
      score: "CGPA: 9.12 / 10",
      details:
        "Data Structures and Algorithms, DBMS, Operating Systems, Computer Networks, OOP",
    },
    {
      institution: "Wisdom Public School",
      location: "Aligarh",
      duration: "2021–2023",
      degree: "Class 12th (CBSE)",
      score: "Percentage: 89.8%",
    },
    {
      institution: "Wisdom Public School",
      location: "Aligarh",
      duration: "2019–2021",
      degree: "Class 10th (CBSE)",
      score: "Percentage: 81.83%",
    },
  ],
  experience: [
    {
      company: "Self-employed",
      role: "Freelance Web Developer",
      duration: "Sep 2025",
      location: "Remote",
      highlights: [
        "Shipped a responsive production website end-to-end for a paying client — build, domain setup, and deployment pipeline — with no post-launch defects.",
        "Cut asset payload and improved load times; wrote handoff docs so the client could manage content independently.",
      ],
      techStack: ["Next.js", "Vercel"],
      isCurrent: false,
    },
  ],
  projects: [
    {
      title: "ConvoMetrics",
      subtitle: "Chat Analytics Platform",
      techStack: ["Python", "Pyodide", "Web Workers"],
      github: "https://github.com/MeetThakur/ConvoMetrics",
      description:
        "Explore the rhythms of a WhatsApp or Telegram chat. Python runs inside a browser worker, so messages stay on your device. Try it with the built-in fictional conversation.",
    },
    {
      title: "Krono",
      subtitle: "Competitive Programming Tracker",
      techStack: ["Kotlin", "Jetpack Compose", "Room", "WorkManager"],
      github: "https://github.com/MeetThakur/Krono",
      description:
        "A native Android companion for competitive programming. See the next contest, compare ratings with a rival and set a reminder before the round starts.",
    },
    {
      title: "Playdeck",
      subtitle: "Real-Time Multiplayer Gaming Platform",
      techStack: ["TypeScript", "Node.js", "React", "Socket.IO", "Zod"],
      github: "https://github.com/MeetThakur/playydeck",
      description:
        "Three multiplayer browser games built on Socket.IO. The server validates moves, keeps time and restores the room when a player reconnects.",
    },
  ],
  certifications: [
    "Network Security — Cisco",
    "Algorithmic Thinking (Part 1 & Part 2) — Coursera",
  ],
  skills: [
    {
      category: "Languages",
      items: ["Python", "TypeScript", "JavaScript", "Kotlin", "C", "C++", "SQL"],
      color: "green",
    },
    {
      category: "Backend & Databases",
      items: [
        "Node.js",
        "Express",
        "REST APIs",
        "Socket.IO",
        "WebSockets",
        "PostgreSQL",
        "MongoDB",
        "MySQL",
        "SQLite",
        "Databricks",
        "Salesforce APIs",
      ],
      color: "blue",
    },
    {
      category: "Frameworks & Libraries",
      items: [
        "React",
        "React Native",
        "Expo",
        "Zustand",
        "Pandas",
        "NumPy",
        "Streamlit",
        "Plotly",
        "Scikit-learn",
        "Apache Airflow",
      ],
      color: "yellow",
    },
    {
      category: "Tools & Practices",
      items: [
        "Git",
        "GitHub",
        "Pull Requests",
        "Code Review",
        "Unit Testing",
        "Integration Testing",
        "Vitest",
        "OOP",
        "ETL",
        "Linux",
        "Vercel",
        "Render",
      ],
      color: "pink",
    },
  ],
  coCurricular: [
    "Expert on Codeforces, Knight on LeetCode (top 4%), 4-star on CodeChef",
    "Research papers presented at Shiv Nadar University and PSIT Kanpur",
    "Smart India Hackathon (SIH) 2024 and 2025",
  ],
};
