/** Renders two hand-written sample posts, no API keys needed. Output: samples/ */
import { renderPost } from "./render.js";
import type { Post } from "./generate.js";

const rag: Post = {
  topic: "RAG explained simply",
  tag: "Concept",
  hook: "RAG ko 60 second mein samjho",
  subtitle: "ChatGPT ko apne PDFs aur data par answer dena kaise sikhaate hain",
  slides: [
    {
      title: "Problem kya hai?",
      body: "LLM ko sirf wahi pata hai jo training mein tha. Aapki company ke docs, latest data — kuch nahi pata.",
      bullets: ["Purana knowledge", "Private data ka access nahi", "Isliye hallucination"],
      code: "",
    },
    {
      title: "RAG = Retrieve + Generate",
      body: "Answer dene se pehle model ko relevant documents dhoondh ke de do. Fir wo unhi ke basis par answer likhe.",
      bullets: [],
      code: "",
    },
    {
      title: "Step 1: Chunk + Embed",
      body: "Documents ko chhote chunks mein todo, har chunk ka embedding (number vector) banao aur vector DB mein store karo.",
      bullets: ["Chunk size: 300-800 tokens", "Vector DB: Pinecone, pgvector, Chroma"],
      code: "",
    },
    {
      title: "Step 2: Retrieve",
      body: "User ka question bhi embed karo, aur sabse similar top-k chunks nikaalo.",
      bullets: [],
      code: "q_vec = embed(question)\nchunks = db.search(q_vec, k=5)",
    },
    {
      title: "Step 3: Generate",
      body: "Question + retrieved chunks LLM ko do. Prompt mein bolo: sirf isi context se answer do.",
      bullets: ["Kam hallucination", "Source dikha sakte ho", "Retraining ki zarurat nahi"],
      code: "",
    },
  ],
  cta: "Save karo, interview mein kaam aayega",
  caption: "",
  hashtags: [],
  sources: [],
};

const interview: Post = {
  topic: "Interview: fine-tuning vs RAG",
  tag: "Interview Q",
  hook: "Fine-tuning ya RAG? 90% log galat bolte hain",
  subtitle: "GenAI interview ka sabse common sawaal, perfect answer ke saath",
  slides: [
    {
      title: "Sawaal",
      body: "\"Hamare paas 10,000 internal documents hain. Chatbot banana hai. Fine-tune karoge ya RAG?\"",
      bullets: [],
      code: "",
    },
    {
      title: "Short answer: RAG",
      body: "Jab knowledge baar-baar badalta hai aur sources dikhane hain, RAG better hai.",
      bullets: ["Data update = sirf re-index", "Har answer ka source", "Sasta aur fast setup"],
      code: "",
    },
    {
      title: "Fine-tuning kab?",
      body: "Jab model ka behaviour, style ya format badalna ho — knowledge daalna nahi.",
      bullets: ["Fixed output format", "Brand tone", "Specialised task (classification)"],
      code: "",
    },
    {
      title: "Common galti",
      body: "Ye bolna ki fine-tuning se model naye facts reliably yaad rakh lega. Aksar wo hallucinate karta hai.",
      bullets: [],
      code: "",
    },
    {
      title: "Follow-up question",
      body: "\"Dono ek saath use kar sakte ho?\" Haan — fine-tune for format/tone, RAG for knowledge.",
      bullets: [],
      code: "",
    },
  ],
  cta: "Aise aur interview questions ke liye follow karo",
  caption: "",
  hashtags: [],
  sources: [],
};

for (const [name, post] of [["rag", rag], ["interview", interview]] as const) {
  const files = await renderPost(post, `samples/${name}`);
  console.log(`${name}: ${files.length} slides`);
}
