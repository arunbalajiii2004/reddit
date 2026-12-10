// Fills the database with demo data. Run: npm run seed  (wipes the redditplus database first)
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { User, Group, Post, Comment, Vote, Folder, SavedPost, Recommendation } from './models/index.js';

const MONGO_URL = process.env.MONGO_URL || 'mongodb://127.0.0.1:27017/redditplus';
const DEMO = { username: 'hestoic', password: 'demo1234' };

let seed = 7;
const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const int = (min, max) => Math.floor(min + rand() * (max - min + 1));
const hoursAgo = (h) => new Date(Date.now() - h * 3600e3);

const GROUPS = [
  ['learnpython', 'Learn Python', 'A friendly place for beginners learning Python programming. Ask about code, errors, libraries and first projects.', ['python', 'programming', 'beginner', 'code'], '#3776ab', 812000],
  ['webdev', 'Web Development', 'Frontend, backend, JavaScript, React, CSS and everything about building websites and web apps.', ['javascript', 'react', 'css', 'frontend', 'web'], '#0ea5e9', 2100000],
  ['cscareerquestions', 'CS Career Questions', 'Jobs, interviews, resumes, offers and career advice for software engineers at every stage.', ['career', 'job', 'interview', 'software', 'engineer'], '#6366f1', 1300000],
  ['MachineLearning', 'Machine Learning', 'Research papers, models, datasets and practical machine learning, deep learning and AI.', ['ai', 'machine learning', 'model', 'neural', 'research'], '#8b5cf6', 2900000],
  ['ADHD_Programmers', 'ADHD Programmers', 'Developers with ADHD sharing focus strategies, tools, routines and support.', ['adhd', 'focus', 'programming', 'developer'], '#f97316', 98000],
  ['LeetcodeChallenge', 'Leetcode Challenge', 'Daily algorithm problems, data structures, contests and coding interview prep.', ['leetcode', 'algorithm', 'dsa', 'interview', 'contest'], '#eab308', 64000],
  ['personalfinance', 'Personal Finance', 'Budgeting, saving, paying off debt, emergency funds and sensible money advice.', ['money', 'budget', 'saving', 'debt'], '#16a34a', 18000000],
  ['IndiaInvestments', 'India Investments', 'Mutual funds, SIPs, index funds, stocks and tax saving for investors in India.', ['investing', 'mutual fund', 'sip', 'stock', 'tax'], '#059669', 690000],
  ['Fitness', 'Fitness', 'Workouts, strength training, running, routines and healthy habits.', ['gym', 'workout', 'strength', 'running', 'routine'], '#ef4444', 11000000],
  ['Cooking', 'Cooking', 'Recipes, technique, sauces, meal ideas and kitchen tips for home cooks.', ['recipe', 'cooking', 'kitchen', 'dinner'], '#f59e0b', 4200000],
  ['EatCheapAndHealthy', 'Eat Cheap & Healthy', 'Budget friendly, nutritious meals, cheap protein and meal prep ideas.', ['cheap', 'healthy', 'protein', 'meal prep'], '#84cc16', 4700000],
  ['pcgaming', 'PC Gaming', 'PC games, hardware, builds, GPUs, monitors and performance tuning.', ['pc', 'gpu', 'build', 'hardware', 'steam'], '#dc2626', 5100000],
  ['indiegaming', 'Indie Gaming', 'Hidden gem indie games, solo developers sharing projects and pixel art.', ['indie', 'pixel', 'hidden gem', 'developer'], '#d946ef', 1100000],
  ['NintendoSwitch', 'Nintendo Switch', 'News, releases and discussion for Nintendo Switch players. Zelda, Mario and more.', ['nintendo', 'switch', 'zelda', 'mario', 'handheld'], '#e11d48', 6400000],
  ['Stoicism', 'Stoicism', 'Practical stoic philosophy from Marcus Aurelius, Seneca and Epictetus. Discipline and mindset.', ['stoic', 'philosophy', 'discipline', 'mindset'], '#78716c', 900000],
  ['productivity', 'Productivity', 'Habits, focus, time management, note taking systems and getting things done.', ['productivity', 'habit', 'focus', 'time management'], '#14b8a6', 2600000],
  ['movies', 'Movies', 'Film discussion, trailers, reviews, directors and recommendations.', ['movie', 'film', 'trailer', 'review', 'cinema'], '#a855f7', 33000000],
  ['booksuggestions', 'Book Suggestions', 'Find your next read. Fiction, nonfiction, novels and reading recommendations.', ['book', 'reading', 'novel', 'fiction'], '#b45309', 1900000],
  ['photography', 'Photography', 'Cameras, lenses, editing, composition and photo critique.', ['photography', 'camera', 'lens', 'editing'], '#64748b', 5000000],
  ['space', 'Space', 'Astronomy, rockets, planets, NASA, ISRO and news from across the universe.', ['space', 'astronomy', 'rocket', 'nasa', 'isro'], '#1d4ed8', 26000000],
];

// [title, body] per community. A * marks posts the demo user saved.
const POSTS = {
  learnpython: [
    ['*Finally understood list comprehensions after a week', 'I kept writing for loops with append. Then it clicked: a comprehension is just the loop written inside the brackets. Python code feels so much cleaner now.'],
    ['*Why does my Python script say ModuleNotFoundError?', 'I installed requests with pip but the script still fails. Turns out I had two Python versions and pip pointed at the other one. Use python -m pip install.'],
    ['Best beginner Python projects that are actually useful?', 'Tired of todo apps. Looking for small projects that solve a real problem, like renaming files or tracking expenses.'],
  ],
  webdev: [
    ['*useEffect runs twice in development, is my React code broken?', 'React strict mode mounts components twice in dev to catch side effects. Clean up your effects and it stops being a problem.'],
    ['*CSS container queries changed how I build components', 'Cards now adapt to the space they get instead of the whole screen width. Responsive layouts got so much simpler.'],
    ['Is it still worth learning jQuery in 2026?', 'Most frontend jobs want React or Vue. Is there any reason to learn jQuery for web development today?'],
  ],
  cscareerquestions: [
    ['*39 year old programmer worrying about the future', 'Been writing software for 15 years. Everyone at work is younger and talks about AI replacing engineers. Is there still a career path for someone like me?'],
    ['*How I prepared for interviews while working full time', 'One hour of algorithms every morning, system design on weekends, and mock interviews with friends. Got two job offers in three months.'],
    ['Should I accept a lower salary for remote work?', 'Got an offer 15 percent lower but fully remote. Current job is a two hour commute. Career advice welcome.'],
  ],
  MachineLearning: [
    ['Small language models are getting surprisingly good', 'A 3B parameter model fine tuned on our data beat a much larger general model on our task. Research seems to be shifting to efficiency.'],
    ['How do you track experiments for machine learning models?', 'Spreadsheets are no longer enough. What do people use to compare runs, datasets and hyperparameters?'],
    ['Paper discussion: why does attention work so well?', 'Reading group this week covers attention in neural networks. Share your favourite intuitions and explanations.'],
  ],
  ADHD_Programmers: [
    ['*What is that one task you despise doing, but have to do anyway?', 'For me it is writing documentation. I break it into tiny steps and use a timer, otherwise I avoid it for weeks.'],
    ['Body doubling while coding helped my focus', 'I join a silent video call with other developers while I work. Weirdly effective for starting boring tasks.'],
    ['Tools that help you remember what you were doing?', 'I lose context every time I get interrupted. Looking for apps or habits that help me restart a coding task.'],
  ],
  LeetcodeChallenge: [
    ['*I built a browser extension to customize LeetCode UI', 'Hides the difficulty and acceptance rate so I stop judging problems before I try them. Code is open source.'],
    ['*Sometimes code teaches you lifelong lessons', 'Spent three hours on a dynamic programming problem. The trick was to define the subproblem first. Same lesson applies to life: define the problem before solving.'],
    ['Weekly contest 480 discussion', 'Problem 3 was a nice graph problem with a binary search twist. How did everyone approach the last algorithm question?'],
  ],
  personalfinance: [
    ['*Built a six month emergency fund on a modest salary', 'Automated savings on payday, cut subscriptions, and cooked at home. Took two years but the peace of mind is worth every rupee.'],
    ['*The 50/30/20 budget finally made money simple for me', 'Needs, wants, savings. I stopped tracking every expense and just watch the three buckets. Paid off my credit card debt this year.'],
    ['Should I pay off my car loan early or invest?', 'Loan interest is 9 percent. Is it better to pay the debt or start investing the extra money each month?'],
  ],
  IndiaInvestments: [
    ['*Index fund SIP vs active mutual funds after 10 years', 'Compared my SIP returns. The simple Nifty index fund beat three of my four active mutual funds after fees and tax.'],
    ['*New tax regime or old regime for salaried investors?', 'Did the math for my salary. With few deductions the new regime saves more tax. Here is my spreadsheet.'],
    ['Is gold a good long term investment in India?', 'Parents insist on gold. I prefer stocks and index funds. What share of a portfolio should gold be?'],
  ],
  Fitness: [
    ['*Beginner strength routine that actually stuck', 'Three days a week, squat, bench, deadlift, rows. Added weight slowly. Six months in and I have never been this consistent at the gym.'],
    ['*Couch to 10k running in 12 weeks', 'Started with run walk intervals. Slow easy runs were the key. Finished my first 10k race without stopping.'],
    ['How important is sleep for muscle growth?', 'I train hard but sleep five hours. Is my workout progress limited by sleep?'],
  ],
  Cooking: [
    ['*Restaurant style garlic butter pasta at home', 'Save the pasta water, emulsify with butter and garlic, finish with parmesan. Five ingredients, ten minutes, best dinner recipe I know.'],
    ['*Knife skills changed my cooking more than any recipe', 'Learned to dice an onion properly and prep is twice as fast now. Sharp knife, claw grip, slow down.'],
    ['What is your go to weeknight dinner?', 'Need quick recipes under 30 minutes that do not need special kitchen gear.'],
  ],
  EatCheapAndHealthy: [
    ['*High protein meal prep under 100 rupees a day', 'Lentils, eggs, soya chunks, oats and seasonal vegetables. Cheap healthy protein for the whole week.'],
    ['Cheap healthy breakfasts that keep you full', 'Overnight oats with peanut butter, poha with peanuts, boiled eggs. Share your budget breakfast ideas.'],
    ['Frozen vegetables are underrated', 'Same nutrition, cheaper, no waste. Meal prep got so much easier.'],
  ],
  pcgaming: [
    ['*Finished my first PC build, it posted on the first try', 'Ryzen CPU, mid range GPU, 32GB RAM. Watched three build guides twice. Games run at high settings, so happy.'],
    ['*Is a 1440p monitor worth it over 1080p for gaming?', 'Upgraded and the difference is huge for the price. GPU handles it fine with upscaling on.'],
    ['Shader stutter in new PC releases is getting worse', 'Every big game launch stutters for the first hour. Why does PC hardware struggle with shader compilation?'],
  ],
  indiegaming: [
    ['*Hidden gem indie games with amazing pixel art', 'Small studios are making the most beautiful games right now. Drop your favourite hidden gems below.'],
    ['I spent 4 years making my indie game solo, it launches today', 'Pixel art, music and code all by me. Wishlists on Steam mean the world to solo developers.'],
    ['Cozy indie games for stressful weeks?', 'Looking for relaxing games with no combat. Farming, building, puzzles.'],
  ],
  NintendoSwitch: [
    ['*The new Zelda trailer looks incredible', 'Nintendo just dropped the trailer. The art style and open world look like a big step up.'],
    ['Best Switch games for long train rides?', 'Handheld friendly games that are fun in short sessions. Mario Kart is getting old.'],
    ['Nintendo announces next Direct for Thursday', 'News: a new Nintendo Direct with 40 minutes of upcoming Switch games.'],
  ],
  Stoicism: [
    ['*Great advice: if you have time to talk about others, you are not working hard enough', 'Make yourself so busy, so disciplined, so determined that you do not have time to compare your life with others. Stay focused on what you control.'],
    ['*Marcus Aurelius on morning resistance', 'At dawn when you have trouble getting out of bed, tell yourself: I am rising to do the work of a human being. Meditations still hits hard.'],
    ['How do you practice stoicism when angry?', 'I know anger is a choice in theory. In the moment I still lose my temper. What helps your discipline?'],
  ],
  productivity: [
    ['*Time blocking saved my workday', 'Every hour of my calendar has a job. Deep work in the morning, meetings after lunch, email twice a day. Focus improved a lot.'],
    ['*The two minute rule fixed my procrastination habit', 'If a task takes less than two minutes, do it now. Small habit, huge effect on my to do list.'],
    ['Which note taking app do you actually stick with?', 'Tried every app. Paper notebook is the only system I keep using.'],
  ],
  movies: [
    ['Love & War official trailer is out', 'The new trailer looks stunning. Huge sets, great cast, release in January. Who is watching it in cinemas?'],
    ['Movies that got better on a second watch', 'Some films only make sense the second time. Which ones changed for you on a rewatch?'],
    ['Underrated directors you think deserve more attention?', 'Looking for film recommendations beyond the usual names.'],
  ],
  booksuggestions: [
    ['Books that genuinely changed how you think?', 'Fiction or nonfiction, looking for my next read that shifts perspective.'],
    ['Short novels you can finish in a weekend', 'Need some quick reading for travel. Under 250 pages please.'],
    ['Fantasy series with a satisfying ending?', 'Too many series never finish. Recommendations for completed fantasy novels.'],
  ],
  photography: [
    ['Best budget lens for portraits?', 'Shooting on a crop sensor camera. Is a 50mm prime lens still the best value for portraits?'],
    ['My editing workflow in under five minutes per photo', 'Exposure, white balance, crop, small contrast curve. Stop over editing.'],
    ['Street photography tips for shy people', 'How do you get close to people without feeling awkward? Wide lens, patience, smile.'],
  ],
  space: [
    ['ISRO successfully tests reusable rocket landing', 'Big milestone for the Indian space program. Reusable rockets could cut launch costs a lot.'],
    ['NASA image of Jupiter storms in infrared', 'New image shows the planet storms in amazing detail. Astronomy is so beautiful.'],
    ['How big is the observable universe, explained simply?', 'Light has had 13.8 billion years to travel, but space expanded, so the radius is about 46 billion light years.'],
  ],
};

const USERS = ['byte_wrangler', 'quietcoder', 'frugal_falcon', 'liftlogic', 'pixel_pilgrim', 'seneca_says', 'orbit_watcher', 'chai_and_code', 'ramen_rookie', 'deepnet_dan', 'midnight_mango', 'lazy_lambda'];
const COLORS = ['#ff6a3d', '#7c5cff', '#16a34a', '#0ea5e9', '#e11d48', '#f59e0b', '#14b8a6', '#a855f7'];

const GENERIC = [
  'This is exactly what I needed to read today.',
  'Saving this for later, thanks for writing it up.',
  'Strong disagree, but I see where you are coming from.',
  'Same experience here. It took me months to figure this out.',
  'Can you share more details on how you did it?',
  'The comments here are better than most tutorials.',
  'Underrated post. More people should see this.',
  'I tried this last year and it worked surprisingly well.',
  'Bookmarking. Will report back in a month.',
  'Honestly the simplest advice is usually the best.',
  'This depends a lot on your situation, but good starting point.',
  'Thanks, this cleared up something I was confused about for ages.',
];
const REPLIES = ['Agreed, well put.', 'Not sure about that, any source?', 'This. 100 percent.', 'Ha, I did the same thing.', 'Good point, I had not thought of it that way.', 'Came here to say this.'];

// A long, branching thread to demo thread lines (who is replying to whom).
const DEEP_THREAD = [
  [0, 'chai_and_code', 'I switched careers at 41. Experience matters more than people think. You know how systems fail, juniors do not.'],
  [1, 'quietcoder', 'Did you find companies were open to it, or was there age bias in interviews?'],
  [2, 'chai_and_code', 'Some bias, yes. Smaller companies cared far more about what I had shipped than my age.'],
  [3, 'byte_wrangler', 'Same pattern in my city. Startups move fast and value people who have seen a few disasters.'],
  [4, 'deepnet_dan', 'Counterpoint: startups also burn people out. At 39 maybe stability matters more?'],
  [5, 'chai_and_code', 'Fair. I picked a 40 person company that was already profitable. Best of both.'],
  [6, 'quietcoder', 'How did you judge whether they were profitable before joining?'],
  [7, 'chai_and_code', 'Asked directly in the final round. Good companies answer. Evasive answers were a red flag.'],
  [8, 'lazy_lambda', 'Writing this down. Asking about runway is the best interview tip in this whole thread.'],
  [9, 'midnight_mango', 'Also ask how many engineers left last year. Says a lot.'],
  [1, 'frugal_falcon', 'Also, AI tools make experienced people faster, not obsolete. Judgment is the hard part.'],
  [2, 'deepnet_dan', 'As someone who builds these models: yes. They autocomplete; they do not own the outcome.'],
  [3, 'pixel_pilgrim', 'Until they do. But by then every job changes, not just ours.'],
  [0, 'seneca_says', 'Worry is suffering twice. Focus on the next skill to learn, not the next decade.'],
  [1, 'liftlogic', 'Saving this one. Applies to the gym too.'],
  [0, 'orbit_watcher', 'Mentoring is a career path too. Teams need people who can teach.'],
];

async function main() {
  await mongoose.connect(MONGO_URL);
  await mongoose.connection.dropDatabase();
  await Promise.all([User, Group, Post, Comment, Vote, Folder, SavedPost, Recommendation].map((m) => m.syncIndexes()));

  const groups = await Group.insertMany(
    GROUPS.map(([name, title, description, tags, color, memberCount]) => ({ name, title, description, tags, color, memberCount })),
  );
  const groupBy = Object.fromEntries(groups.map((g) => [g.name, g]));

  const hash = await bcrypt.hash(DEMO.password, 10);
  const otherHash = await bcrypt.hash('password123', 10);
  const demo = await User.create({
    username: DEMO.username, displayName: 'HeStoic', email: 'demo@example.com', passwordHash: hash,
    bio: 'Developer, lifter, part-time stoic.', avatarColor: '#ff6a3d',
    joinedGroups: [groupBy.learnpython._id, groupBy.webdev._id],
  });
  const users = await User.insertMany(USERS.map((username, i) => ({
    username, displayName: username, email: `${username}@example.com`, passwordHash: otherHash, avatarColor: COLORS[i % COLORS.length],
  })));
  const userBy = Object.fromEntries(users.map((u) => [u.username, u]));

  const postDocs = [];
  const savedTitles = [];
  for (const [groupName, list] of Object.entries(POSTS)) {
    for (const [rawTitle, body] of list) {
      const title = rawTitle.replace(/^\*/, '');
      if (rawTitle.startsWith('*')) savedTitles.push(title);
      postDocs.push({
        title, body, group: groupBy[groupName]._id, author: pick(users)._id,
        score: int(5, 2400), createdAt: hoursAgo(int(1, 24 * 40)),
      });
    }
  }
  // Two posts by the demo user so the profile is not empty.
  postDocs.push(
    { title: 'What is that one habit that made you a better developer?', body: 'For me it was reading other people\'s code every week.', group: groupBy.webdev._id, author: demo._id, score: 48, createdAt: hoursAgo(300) },
    { title: 'Python or JavaScript as a first language in 2026?', body: 'Teaching my cousin to code. Which one should she start with?', group: groupBy.learnpython._id, author: demo._id, score: 21, createdAt: hoursAgo(90) },
  );
  const posts = await Post.insertMany(postDocs);

  const comments = [];
  const addComment = (post, parent, authorId, body, depth, at) => {
    const c = { _id: new mongoose.Types.ObjectId(), post: post._id, parent: parent?._id || null, author: authorId, body, depth, score: int(1, 400), createdAt: at, updatedAt: at };
    comments.push(c);
    return c;
  };
  for (const post of posts) {
    const tops = int(2, 5);
    for (let i = 0; i < tops; i++) {
      const at = new Date(post.createdAt.getTime() + int(1, 20) * 3600e3);
      const top = addComment(post, null, pick(users)._id, pick(GENERIC), 0, at);
      let parent = top;
      for (let d = 1; d <= int(0, 3); d++) parent = addComment(post, parent, pick(users)._id, pick(REPLIES), d, new Date(at.getTime() + d * 1800e3));
    }
  }
  const deepPost = posts.find((p) => p.title.startsWith('39 year old'));
  const stack = [];
  DEEP_THREAD.forEach(([depth, author, body], i) => {
    const c = addComment(deepPost, depth ? stack[depth - 1] : null, userBy[author]._id, body, depth, new Date(deepPost.createdAt.getTime() + (i + 1) * 1200e3));
    c.score = 900 - i * 40;
    stack[depth] = c;
  });
  await Comment.insertMany(comments);
  await Promise.all(posts.map((p) => Post.updateOne({ _id: p._id }, { commentCount: comments.filter((c) => c.post.equals(p._id)).length })));

  // Demo user: saved posts (spread over several days), some upvotes, one folder.
  const savedPosts = posts.filter((p) => savedTitles.includes(p.title));
  await SavedPost.insertMany(savedPosts.map((p, i) => ({ user: demo._id, post: p._id, createdAt: hoursAgo(i * 19 + 2) })));
  const upvoted = posts.filter((p) => !p.author.equals(demo._id)).slice(0, 8);
  await Vote.insertMany([
    ...upvoted.map((p) => ({ user: demo._id, target: p._id, kind: 'post', value: 1 })),
    ...posts.filter((p) => p.author.equals(demo._id)).map((p) => ({ user: demo._id, target: p._id, kind: 'post', value: 1 })),
  ]);
  await Folder.create({ user: demo._id, name: 'Read later' });

  console.log(`Seeded ${groups.length} communities, ${posts.length} posts, ${comments.length} comments, ${savedPosts.length} saved posts.`);
  console.log(`Demo login → username: ${DEMO.username}  password: ${DEMO.password}`);
  await mongoose.disconnect();
}

main().catch((err) => { console.error(err); process.exit(1); });
