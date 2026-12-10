# reddit+ · an improved Reddit

A full-stack redesign of Reddit that fixes three real usability problems, built with **React, Node.js, Express and MongoDB**. The machine learning (TF-IDF, cosine similarity, K-means) is written from scratch in Node.js.

![Home, light theme](output/01-home-desktop-light.png)

> Student project. Not affiliated with Reddit, Inc.

---

## The problems and the fixes

| Problem in Reddit today | What reddit+ does |
| --- | --- |
| **Saved posts are one long list.** Old saves are hard to find again. | **Topic clusters.** One click groups saved posts by topic and names each group. The page also has folders and sorting. |
| **Finding a good community is hard** for new users, who see a generic feed. | **Discovery quiz.** 4 adaptive questions, and each answer picks the next one. The quiz then ranks communities and shows *why* each one matched. |
| **Long comment threads get confusing.** You lose track of who is replying to whom. | **Thread lines.** Hover a line to highlight the whole branch, and click it to collapse the branch to one row. |

### 1. Saved posts grouped by topic

![Saved posts grouped into topics](output/05-saved-topic-clusters.png)

- Each saved post (title + body + community tags) becomes a **TF-IDF** vector.
- **K-means** (spherical, k-means++ start, 10 seeded restarts) groups the vectors. The number of groups is picked by the **silhouette score**, trying 2 to 6 groups.
- Each group is named after its **most distinctive words**: high weight in this group, low weight in the others.
- Folders: create, rename, delete, and move posts between them. Sort by newest, top score or community.

### 2. Community discovery quiz

| Question adapts to your answer | Ranked results with reasons |
| --- | --- |
| ![Quiz question](output/09-discover-question-2-adaptive.png) | ![Quiz results](output/10-discover-results.png) |

- The quiz is a question tree (`server/data/quiz.json`). For example, "Tech & code" leads to "Which part of tech?".
- Each community becomes a TF-IDF vector built from its description, tags and top post titles.
- Score = **0.8 × cosine(quiz answers, community) + 0.2 × cosine(your saved & upvoted posts, community)**.
- Communities you already joined are left out. Each result shows the words that matched and a match-strength bar.

### 3. Comment thread lines

| Hover highlights the branch | Click collapses it |
| --- | --- |
| ![Thread highlight](output/11-comments-thread-highlight.png) | ![Collapsed thread](output/12-comments-collapsed.png) |

---

## Design

- **Smooth motion:** spring animations, shared-layout transitions (posts glide between views), and a sliding segmented-control thumb.
- **Light and dark theme:** follows the system setting, can be switched by hand, and never flashes the wrong theme on load.
- **Responsive:** 3 columns on desktop, an icon rail on tablet, and a bottom tab bar with sheets you swipe away on phones. Supports notches and safe areas.
- **No jank:** skeleton loaders, optimistic votes, saves and joins (with rollback), cached pages for instant Back navigation, and restored scroll position.
- **Accessible:** keyboard navigation, focus rings, ARIA labels, and support for the reduced-motion setting.

| Dark theme | Phone |
| --- | --- |
| ![Dark theme](output/02-home-desktop-dark.png) | ![Phone](output/16-phone-saved-topics.png) |

---

## Tech stack

| Layer | Tools |
| --- | --- |
| Frontend | React 19, React Router, Axios, Motion (Framer Motion), Vite |
| Backend | Node.js, Express 5, Mongoose, JWT, bcrypt |
| Database | MongoDB |
| ML | Plain JavaScript: TF-IDF, cosine similarity, K-means, silhouette score |

---

## Getting started

**You need:** [Node.js 20+](https://nodejs.org) and [MongoDB Community Server](https://www.mongodb.com/try/download/community) running locally.

```bash
git clone <your-repo-url>
cd <repo-folder>

# 1. API
cd server
npm install
npm run seed     # creates demo data (wipes the "redditplus" database)
npm run dev      # http://localhost:5050

# 2. App (in a second terminal)
cd client
npm install
npm run dev      # http://localhost:5173
```

Open **http://localhost:5173** and log in with the demo account **`hestoic` / `demo1234`**.

Using VS Code? See **[RUN_IN_VSCODE.md](RUN_IN_VSCODE.md)** for a step-by-step guide.

### Environment variables (optional)

| Variable | Default | Used for |
| --- | --- | --- |
| `MONGO_URL` | `mongodb://127.0.0.1:27017/redditplus` | Database connection |
| `PORT` | `5050` | API port |
| `JWT_SECRET` | dev-only fallback | **Set this before you deploy** |
| `CLIENT_ORIGIN` | `http://localhost:5173` | CORS |

### Tests

```bash
cd server
npm test         # ML unit tests (TF-IDF, cosine, K-means clustering)
```

---

## API

| Method | Route | What it does |
| --- | --- | --- |
| POST | `/api/auth/register`, `/api/auth/login` | Create an account / log in (returns a JWT) |
| GET | `/api/posts?sort=best\|new\|top&group=` | Feed, with paging (`skip`, `limit`) |
| GET / POST / PUT / DELETE | `/api/posts/:id` | Read, create, edit, delete a post |
| POST | `/api/posts/:id/vote`, `/api/posts/:id/comments` | Vote, comment |
| GET / POST / DELETE | `/api/groups`, `/api/groups/:id/join` | List communities, join, leave |
| GET / POST / PUT / DELETE | `/api/saved`, `/api/saved/:postId` | Saved posts: list, save, move to folder, unsave |
| POST | `/api/saved/cluster` | **Group saved posts by topic** (TF-IDF + K-means) |
| GET / POST / PUT / DELETE | `/api/folders` | Manage folders |
| GET | `/api/recommendations/quiz` | The quiz question tree |
| POST | `/api/recommendations/groups` | **Rank communities** from quiz answers |
| GET | `/api/search?q=` | Search communities and posts |

---

## Project structure

```
reddit-plus/
├── client/                  React app (Vite)
│   └── src/
│       ├── api/             Axios instance + token interceptor
│       ├── components/      ui/, layout/, posts/, comments/, saved/, groups/
│       ├── context/         Auth, Theme, Toast
│       ├── hooks/           useFetch (cached), useFeed (infinite scroll), …
│       ├── pages/           Home, Discover, Saved, PostPage, Community, Profile, Login
│       └── styles/          Design tokens + all styles
├── server/                  Express API
│   ├── ml/                  tfidf.js, kmeans.js, ml.test.js
│   ├── models/              Mongoose schemas
│   ├── routes/              REST endpoints
│   ├── data/quiz.json       Adaptive quiz tree
│   └── seed.js              Demo data
└── output/                  Screenshots
```

---

## Limits

- Clustering short posts is not perfect: now and then a post lands in a nearby topic. Re-group can give a slightly different result.
- The demo data is synthetic (20 communities, 62 posts, about 500 comments).
