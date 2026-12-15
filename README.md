# Hunar: swap skills, not money

**Hunar** (ہنر, Urdu for "skill") is a marketplace where university students teach each other. You offer what you know, you get what you need, and no money is involved.

Built during the AIRICE'26 Vibe Coding Challenge, Air University Karachi.

## Watch the demo

[![Hunar demo video, with a play button](docs/demo.jpg)](https://github.com/Zouyaab/hunar/raw/main/brag-output/hunar-demo-voiceover.mp4)

**[Download the 2-minute demo video](https://github.com/Zouyaab/hunar/raw/main/brag-output/hunar-demo-voiceover.mp4)** (MP4 with voiceover, 23 MB). It follows a new student from the landing page to a finished swap.

Music: Sascha Ende, ende.app (CC BY 4.0)

![Landing page with a large search and skill categories](docs/landing.jpg)

## Run it

You need [Node.js](https://nodejs.org) 22.12 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:5173. That is all: no database and no account needed.

| Command | What it does |
|---|---|
| `npm test` | Runs the unit tests |
| `npm run build` then `npm run preview` | Builds and serves the production version |

### Turn on live AI (optional)

Copy `.env.example` to `.env`, add your Anthropic API key, and restart. Without a key, every AI feature uses a built-in offline answer and the app says "AI offline mode".

## Demo students

There are no passwords. Pick a student from the **Join** page or the account menu, or log in with their email.

| Student | Email | Good for showing |
|---|---|---|
| Ayesha Khan | `ayesha@demo.edu` | Offers Graphic Designing, wants Python. This is Student A in the brief |
| Bilal Ahmed | `bilal@demo.edu` | Offers Python, wants Graphic Designing. This is Student B |
| Hamza Siddiqui | `hamza@demo.edu` | Has no direct swap, so he gets a 3-way chain |

Open two tabs as two different students to watch requests arrive live. **Reset demo data** is in the account menu. All demo students and reviews are fictional.

## Required features

| Requirement | Where it is |
|---|---|
| Student profile | `/profile` to create and edit, `/students/:id` to view. Students can add skills that are not listed |
| Skill marketplace | `/market`, by student or by skill |
| Search and filter | Skill, name, department, category, level and free time. Filters are kept in the URL |
| Skill matching | `/matches`, with a score, a reason and a full score breakdown |
| Exchange requests | Send, accept, decline and withdraw, with notifications |
| Exchange dashboard | `/exchanges`, with pending, accepted, completed and closed tabs |
| User interface | Responsive, light and dark themes, keyboard friendly. In a swap, yellow means *teach* and teal means *learn* |

**Beyond the brief:** 3-way skill chains, session scheduling, reviews, badges, AI learning plans, a skill coach, and a community page with the tile wall and the skills that need teachers.

## The design idea

Learning from a friend should feel bright and easy, so every skill is a colourful tile that you can recognise at a glance.

The screens follow the layout people already know from online marketplaces: a landing page with a large search for visitors, a home page with rows of matches for signed-in students, picture cards, a detail page with a panel beside it, and a dashboard with a profile sidebar. It is built from scratch, with no template and no stock images.

![Home page for a signed-in student, with the best matches first](docs/home.jpg)

![Marketplace, where each card shows the main skill as a picture](docs/market.jpg)

![Student profile, with the swap panel beside it](docs/profile.jpg)

- **Every skill has its own tile.** The category picks the colour and the skill picks the icon, both in [`src/ui/Tile.tsx`](src/ui/Tile.tsx). The skill's name is always written beside it, so nothing depends on colour alone. The pictures on the cards are drawn in code too, by `SkillCover`.
- **A swap is two halves that lock together**, with the same stepped joint as the logo. Visitors can try the matching on the landing page before they join.
- **Every finished swap adds its tiles to the community wall.** Each profile has its own wall too.
- In a swap, yellow always means *teach* and teal always means *learn*. Students are round, skills are square.

## Show your work

Once a swap is accepted, both students can attach PDF or PowerPoint files that show their projects. Partners see the list on the swap page, open the files there, and get a notification for each new one. Cancelling the swap deletes its files.

## How matching works

[`src/domain/matching.ts`](src/domain/matching.ts) scores each pair out of 100:

| Points | Condition |
|---|---|
| 25 | They can teach something I want |
| 20 | I can teach something they want |
| 25 | Both are true, so it is a real swap |
| 15 | The teacher's level reaches the learner's goal |
| 15 | We share free time (two shared slots earn full marks) |

The weakest two-way swap scores 74.5 and the strongest one-way match scores 55, so **real swaps always rank first**. A unit test checks this.

### 3-way chains

![A chain between three students](docs/chain.jpg)

If nobody can swap with me directly, [`src/domain/chains.ts`](src/domain/chains.ts) looks for a loop: B teaches me, C teaches B, and I teach C. It is a search for triangles in a graph, done with two nested loops. The chain starts only when all three students accept.

## How AI is used

| Feature | What the AI does | What plain code does |
|---|---|---|
| Match note | Explains the match and drafts a first message | Calculates the score |
| Learning plan | Writes a two-week plan for each learner | Checks there is one track per skill |
| Skill coach | Picks and explains skills worth offering | Finds which skills would unlock new swaps |

- The model is Claude Opus 5.5 (`claude-opus-5-5`), called with a fixed JSON schema so answers always fit the screen.
- The key stays in [`server/aiProxy.ts`](server/aiProxy.ts), which runs inside the Vite server. The browser sends data, never a prompt.
- The AI sees first names, departments, bios and skills. It never sees emails.
- If a call fails or returns something unexpected, the offline answer is used.

The code was written during the competition with Claude Code as the AI development tool.

## Project structure

```
server/       AI proxy and prompts (the only place that touches the key)
src/domain/   Matching, chains, exchange rules, badges, search. Pure functions, no React
src/data/     Storage, demo data, and services (every action a student can take)
src/ai/       AI client and offline answers
src/ui/       Shared components
src/pages/    One file per screen
tests/        Unit tests for the rules
```

Screens call **services**, services apply the **domain** rules, and only `src/data/` knows where data lives: `db.ts` uses `localStorage`, and `files.ts` keeps shared files in IndexedDB.

**Stack:** React 19, TypeScript, Vite, Tailwind CSS 4, React Router, Vitest.

## Limits of this version

- Data is stored in one browser, so students on different devices cannot see each other yet. A real backend would replace `src/data/db.ts`.
- Shared work files also stay in this browser. They are limited to PDF and PowerPoint, 15 MB each, 5 per student in a swap.
- Sign-in is simulated and has no passwords.
