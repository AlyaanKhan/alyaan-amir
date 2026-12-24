const gh = (repo: string) => `https://github.com/AlyaanKhan/${repo}`;

export const LINKS = {
  email: "muhammadalyaan665@gmail.com",
  github: "https://github.com/AlyaanKhan",
  linkedin: "https://www.linkedin.com/in/muhammad-alyaan-amir-746b10438/",
  resume: "/Muhammad_Alyaan_Amir_Resume.pdf",
  article: "https://medium.com/@muhammadalyaan665/generative-ai-the-new-engine-of-human-creativity-905463d8b5e4",
};

export const TENSIUM = {
  what: "At Tensium I build long-horizon tasks for training and testing AI agents. An agent can't solve one in a single reply. It has to plan, act and recover over many steps.",
  how: "Every task runs on ordinary CPUs and comes with automated checks, so a pass means the work was really done.",
  projects: [{ name: "Neo", approved: 10 }, { name: "Muon", approved: 13 }],
};

export type Scene = "graph" | "query" | "booking" | "video" | "models";

export const FEATURED: { name: string; line: string; body: string; stack: string; repo: string; live?: string; scene: Scene; story?: [string, string][] }[] = [
  { name: "Repilot", scene: "graph", line: "Understand any codebase, fast.",
    body: "Paste a public Python repo from GitHub. Repilot parses it, maps how the files depend on each other, and explains what each one does.",
    stack: "FastAPI, ChromaDB, Groq, React, TypeScript", repo: gh("Repilot"), live: "https://repilot-pi.vercel.app",
    story: [
      ["The problem", "Opening an unfamiliar codebase means reading file after file before you know which ones matter."],
      ["The hard part", "Search over code usually needs a heavy machine learning model. I wanted this to run on a free server, with no GPU."],
      ["What I did", "Python's own parser finds every function, class and import, so the map comes from the code itself and not from a guess. Search uses a small 256-number fingerprint for each function."],
      ["The tradeoff", "The fingerprint matches words, not meaning. It is fast and free to run, but real embeddings are the next upgrade."],
    ] },
  { name: "QueryGenius", scene: "query", line: "Ask your data a question.",
    body: "Upload a CSV or Excel file and ask in plain English. You get a table, a SQL view of the question, and charts you can explore.",
    stack: "FastAPI, LangChain, Groq, Pandas, Plotly, React", repo: gh("Query_generator") },
  { name: "Appointment Assistant", scene: "booking", line: "One sentence, one booking.",
    body: "Type when you want to come in and the AI books it. If it is unsure of the date, time or reason, it shows a short form and never guesses.",
    stack: "React, Node, Express, PostgreSQL, Groq", repo: gh("Assessment-Full-Stack-Dev"), live: "https://assessment-full-stack-dev.vercel.app",
    story: [
      ["The problem", "A wrong booking is worse than no booking, and small AI models love to sound sure."],
      ["What went wrong first", "I let the model write the replies. Asked about upcoming bookings, it said \u201cI can help you with that\u201d and did nothing."],
      ["What I changed", "Now the model only reads the message and picks out the details. Ordinary code checks them, saves the booking and writes every reply."],
      ["What happens when it fails", "If the AI is down or unsure, the form opens with whatever it understood already filled in. I tested that with a broken key."],
    ] },
  { name: "KnowledgeAI", scene: "video", line: "Turns watching into learning.",
    body: "Give it a YouTube link. It transcribes the video, then writes a summary, chapters, flashcards and a quiz to study from.",
    stack: "FastAPI, Groq LLaMA and Whisper, React, Docker", repo: gh("Youtube_Knowledge") },
  { name: "AI Model Recommender", scene: "models", line: "From spreadsheet to baseline model.",
    body: "Upload a dataset. It works out the kind of problem, ranks the best models for it, and hands you code that is ready to run.",
    stack: "Python, Streamlit, scikit-learn, Plotly", repo: gh("Model_AI_Recommender") },
];

export const MORE: { name: string; body: string; stack: string; url: string }[] = [
  { name: "Debate Master", body: "Argue with an AI that scores you and catches your fallacies", stack: "FastAPI, React", url: gh("AI-Debator") },
  { name: "PersonaChess", body: "Chess opponents with personalities, commentary and coaching", stack: "FastAPI, React", url: gh("ChessAI") },
  { name: "DocuCraft AI", body: "Raw text in, formatted Word, PDF or Excel out", stack: "Streamlit, NLTK", url: gh("Document_Convcerter") },
  { name: "Dream Oracle Textgram", body: "Text to image with logins, credits and payments. My final year project", stack: "StackGAN, Flask, React", url: gh("Dreamoracle") },
  { name: "Quran Sentiment Analysis", body: "Reads the emotion in your words and suggests relevant verses", stack: "Flask, NLP", url: gh("Quran-Sentimental-Analysis/tree/master") },
  { name: "Dream Startup Generator", body: "Describe a dream, get a startup concept", stack: "TypeScript, Flask, LangChain", url: gh("Dream_To_Startup") },
  { name: "YellowForge AI", body: "Generates Streamlit apps from an idea or a PDF brief", stack: "Streamlit, Groq", url: gh("Streamlt_app_generator") },
  { name: "Overlander in Jungle", body: "A 3D driving game in one HTML file, every asset made by code", stack: "JavaScript", url: "https://alyaankhan.github.io/Car_game/" },
  { name: "Strategies for Excellence", body: "Marketing site for a healthcare billing company", stack: "React, TypeScript", url: "https://webdemo-mocha-nine.vercel.app" },
  { name: "Agentic RAG Architectures", body: "System designs for retrieval and multi-agent products", stack: "Diagrams", url: gh("AI-Agents-Architecture") },
];

export const JOBS = [
  { span: [2026.75, 2027], when: "Oct 2026 to now", role: "Machine Learning Expert", at: "Tensium", what: "Building reinforcement learning environments and long-horizon tasks for frontier models, with automated checks. 23 approved so far: 10 on Neo and 13 on Muon." },
  { span: [2026.25, 2026.75], when: "Apr to Sep 2026", role: "Python Django Engineer", at: "Barq Dev", what: "Built and maintained Django services, REST APIs and the business logic behind them." },
  { span: [2026.08, 2026.33], when: "Feb to Apr 2026", role: "Senior Backend Developer", at: "Coder Crew", what: "Ran production APIs in Django REST Framework and FastAPI, with payments, OAuth, Docker and CI/CD." },
  { span: [2024.92, 2026.67], when: "Dec 2024 to Aug 2026", role: "AI Developer", at: "Turing", what: "Led an AI project team, ran LLM training and fine tuning, and built RAG agents with LangChain." },
  { span: [2024.75, 2025.92], when: "Oct 2024 to Nov 2025", role: "Associate Software Engineer, AI", at: "Hubble42", what: "Shipped LLM features to production with LangGraph workflows and RAG pipelines." },
  { span: [2024.08, 2024.83], when: "Feb to Oct 2024", role: "Python Django Developer", at: "Social Swirl", what: "Built Django backends and REST APIs, from database models up." },
  { span: [2023, 2024.75], when: "Jan 2023 to Sep 2024", role: "Frontier AI Trainer", at: "Scale AI", what: "Trained and evaluated tool calling in large language models, and ranked responses for RLHF." },
  { span: [2020.08, 2023], when: "Feb 2020 to Dec 2022", role: "Junior AI Trainer", at: "Appen", what: "Labeled training data and rated model outputs. Where it all started." },
];

export const SKILLS = [
  ["AI and ML", "LangChain, LangGraph, RAG, RL environments, fine tuning, tool calling, RLHF, Hugging Face, NLP"],
  ["Backend", "Python, Django, Django REST Framework, FastAPI, Flask, OAuth 2.0, JWT, Stripe"],
  ["Data", "PostgreSQL, MongoDB, Pinecone, ChromaDB, SQL"],
  ["Infrastructure", "Docker, AWS S3, CI/CD, Linux, Firebase, pytest"],
  ["Frontend", "React, TypeScript, JavaScript, Streamlit"],
];

export const CERTS = [
  { title: "AI interview, outstanding performance", by: "micro1", when: "Jun 2026", img: "micro1-ai-interview", w: 1280, h: 903 },
  { title: "C-Factor, top 25th percentile in Pakistan", by: "The Talent Games", when: "Nov 2024", img: "talent-games-c-factor", w: 1280, h: 595 },
  { title: "Python (Django) internship", by: "Social Swirl", when: "Sep 2024", img: "social-swirl-django", w: 1280, h: 904 },
  { title: "Roshan Kal Academy, 10 modules", by: "PepsiCo", when: "Sep 2024", img: "roshan-kal-academy", w: 1141, h: 739 },
  { title: "Web development internship", by: "Interns Pakistan", when: "Jul 2024", img: "interns-pakistan", w: 930, h: 1280 },
];

export const TAKEAWAYS = [
  ["What it is", "Models that make new things instead of only sorting old ones."],
  ["Why now", "Computing power, data and better architectures arrived together."],
  ["Where it helps", "Coding, research, design and teaching, with a person steering."],
  ["Where it fails", "Made-up facts, inherited bias and easy misuse."],
  ["What comes next", "Smaller models, agents that act, and AI you stop noticing."],
];
