/**
 * AI System Design learning layout: section → category → topics (in learning order).
 * Postgres owns this structure (the area's left menu reads it). Neo4j is not involved.
 * Applied with: npx tsx scripts/apply-curriculum-sections.ts --domain ai-system-design [--apply]
 *
 * Existing topics keep their id (AIP / AIC / AIS001-007), so candidate progress and questions stay;
 * their title is updated to the name below. Ids starting AIN, and AIS008+, are new topics that the
 * apply script creates (no questions yet).
 */
import type { SectionLayout, TopicDef } from "../system-design/sections";

type Cat = { slug: string; name: string; showLabel?: boolean; topics: [id: string, title: string][] };
type Sec = {
  slug: string;
  name: string;
  description: string;
  level: TopicDef["difficulty"];
  minutes: number;
  categories: Cat[];
};

const SECTIONS: Sec[] = [
  {
    slug: "fundamentals",
    name: "Fundamentals",
    description: "How AI systems and LLMs work.",
    level: "BEGINNER",
    minutes: 15,
    categories: [
      {
        slug: "getting-started",
        name: "Getting Started",
        topics: [
          ["AIN001", "Introduction to AI System Design & Architectural Thinking"],
          ["AIN002", "AI vs ML vs Deep Learning vs Generative AI"],
          ["AIN003", "AI System Requirements & Quality Attributes"],
        ],
      },
      {
        slug: "llm-foundations",
        name: "LLM Foundations",
        topics: [
          ["AIP003", "Large Language Models & Transformer Architecture"],
          ["AIP001", "Tokenization, Tokens & Context Window"],
          ["AIP002", "Embeddings & Semantic Similarity"],
          ["AIN004", "LLM Training, Inference & Generation Parameters"],
        ],
      },
      {
        slug: "ai-app-basics",
        name: "AI Application Basics",
        topics: [
          ["AIP005", "Prompt Engineering & Context Engineering"],
          ["AIN005", "AI Model Types, Capabilities & Selection"],
          ["AIN006", "LLM APIs, Streaming & Structured Outputs"],
        ],
      },
    ],
  },
  {
    slug: "intermediate",
    name: "Intermediate",
    description: "Retrieval, agents and the first production pieces.",
    level: "INTERMEDIATE",
    minutes: 20,
    categories: [
      {
        slug: "knowledge-retrieval",
        name: "Knowledge & Retrieval Systems",
        topics: [
          ["AIP006", "Vector Databases & Vector Indexing"],
          ["AIP004", "Document Ingestion, Parsing & Chunking"],
          ["AIN007", "Semantic, Keyword & Hybrid Search"],
          ["AIN008", "Retrieval-Augmented Generation (RAG)"],
          ["AIC002", "Reranking & Retrieval Optimization"],
          ["AIN009", "RAG Evaluation & Retrieval Quality"],
        ],
      },
      {
        slug: "ai-app-architecture",
        name: "AI Application Architecture",
        topics: [
          ["AIN010", "Function Calling & Tool Integration"],
          ["AIN011", "Conversation State & AI Memory"],
          ["AIN012", "Multimodal AI Systems"],
          ["AIN013", "AI Application Data & Storage Architecture"],
        ],
      },
      {
        slug: "agentic-integration",
        name: "Agentic AI & Integration",
        topics: [
          ["AIN014", "AI Agents vs AI Workflows"],
          ["AIC013", "Agent Architecture & Execution Lifecycle"],
          ["AIN015", "Agentic Design Patterns (ReAct, Reflection, Planning)"],
          ["AIN016", "AI Workflow Orchestration"],
          ["AIN017", "Model Context Protocol (MCP)"],
        ],
      },
      {
        slug: "production-foundations",
        name: "Production AI Foundations",
        topics: [
          ["AIN018", "Introduction to the Five Pillars of AI Architecture"],
          ["AIC009", "AI Gateway & LLM Proxy Architecture"],
          ["AIN019", "LLM Evaluation & Quality Metrics"],
        ],
      },
    ],
  },
  {
    slug: "advanced",
    name: "Advanced",
    description: "Advanced retrieval, agents and model engineering.",
    level: "ADVANCED",
    minutes: 25,
    categories: [
      {
        slug: "advanced-knowledge",
        name: "Advanced Knowledge Architecture",
        topics: [
          ["AIN020", "Advanced RAG Architecture & Retrieval Patterns"],
          ["AIC003", "GraphRAG & Knowledge Graphs"],
          ["AIN021", "Agentic RAG Architecture"],
          ["AIN022", "Query Decomposition, Rewriting & Multi-Step Retrieval"],
          ["AIP007", "Long-Context vs RAG vs Fine-Tuning"],
        ],
      },
      {
        slug: "advanced-agentic",
        name: "Advanced Agentic Architecture",
        topics: [
          ["AIN023", "Multi-Agent System Architecture"],
          ["AIN024", "Agent-to-Agent Communication (A2A)"],
          ["AIN025", "Agent Planning, Delegation & Collaboration"],
          ["AIN026", "Durable Agent Execution & State Recovery"],
          ["AIN027", "Long-Term Agent Memory & Personalization"],
        ],
      },
      {
        slug: "model-engineering",
        name: "Model Engineering & Architecture",
        topics: [
          ["AIN028", "Model Fine-Tuning, LoRA & QLoRA"],
          ["AIN029", "Reasoning Models & Test-Time Compute"],
          ["AIN030", "Mixture of Experts (MoE) Architecture"],
        ],
      },
      {
        slug: "enterprise-ai",
        name: "Enterprise AI Architecture",
        topics: [
          ["AIN031", "Multi-Tenant AI System Architecture"],
          ["AIN032", "AI Architecture Patterns & Design Trade-offs"],
        ],
      },
    ],
  },
  {
    slug: "production",
    name: "Production AI Architecture",
    description: "The five pillars: security, control, observability, optimization, scalability.",
    level: "ADVANCED",
    minutes: 25,
    categories: [
      {
        slug: "pillar-security",
        name: "Pillar 1: Security",
        showLabel: true,
        topics: [
          ["AIN033", "Prompt Injection & Jailbreak Prevention"],
          ["AIN034", "AI Authentication, Authorization & Access Control"],
          ["AIN035", "PII Protection, Data Privacy & Data Leakage Prevention"],
          ["AIN036", "Secure RAG & Document-Level Access Control"],
          ["AIN037", "Agent, Tool & MCP Security"],
          ["AIN038", "Data Poisoning & Model Supply Chain Security"],
          ["AIN039", "Multi-Tenant Data Isolation & AI Threat Modelling"],
        ],
      },
      {
        slug: "pillar-control",
        name: "Pillar 2: Control",
        showLabel: true,
        topics: [
          ["AIP008", "AI Guardrails & Input/Output Validation"],
          ["AIN040", "AI Policy Enforcement & Control Plane Architecture"],
          ["AIN041", "Human-in-the-Loop & Approval Workflows"],
          ["AIN042", "Agent Permissions, Sandboxing & Execution Boundaries"],
          ["AIN043", "Hallucination Mitigation, Grounding & Verification"],
          ["AIN044", "Model, Prompt & Configuration Version Management"],
          ["AIN045", "AI Governance, Compliance & Audit Trails"],
        ],
      },
      {
        slug: "pillar-observability",
        name: "Pillar 3: Observability",
        showLabel: true,
        topics: [
          ["AIC012", "AI Logging, Metrics & Distributed Tracing"],
          ["AIN046", "LLM Monitoring & Inference Performance Metrics"],
          ["AIN047", "Token Usage, Cost Tracking & Usage Analytics"],
          ["AIC011", "Online & Offline AI Evaluation Pipelines"],
          ["AIN048", "RAG Observability & Retrieval Performance Monitoring"],
          ["AIN049", "Agent Execution Tracing & Tool Monitoring"],
          ["AIN050", "Model Quality Drift, Regression Detection & Alerting"],
        ],
      },
      {
        slug: "pillar-optimization",
        name: "Pillar 4: Optimization",
        showLabel: true,
        topics: [
          ["AIN051", "Smart Model Routing & Model Cascading"],
          ["AIN052", "AI Cost Optimization, Token Budgets & Usage Limits"],
          ["AIN053", "Context Optimization, Prompt Compression & Pruning"],
          ["AIC005", "AI Caching — Exact, Semantic, Prefix & KV Cache"],
          ["AIC006", "Model Quantization & Knowledge Distillation"],
          ["AIC004", "Inference Optimization, Batching & Speculative Decoding"],
          ["AIN054", "End-to-End AI Latency & Performance Optimization"],
        ],
      },
      {
        slug: "pillar-scalability",
        name: "Pillar 5: Scalability",
        showLabel: true,
        topics: [
          ["AIC008", "LLM Serving, Deployment & LLMOps Architecture"],
          ["AIC010", "GPU Architecture, Resource Management & Auto-Scaling"],
          ["AIC007", "Distributed Inference & Model Parallelism"],
          ["AIN055", "AI Load Balancing, Rate Limiting & Backpressure"],
          ["AIN056", "Asynchronous AI Processing, Queues & Concurrency"],
          ["AIC001", "Vector Database Scaling, Sharding & Replication"],
          ["AIN057", "AI Capacity Planning, Fault Tolerance & Model Fallback"],
        ],
      },
    ],
  },
  {
    slug: "practice",
    name: "Practice",
    description: "Design real AI products end to end.",
    level: "ADVANCED",
    minutes: 30,
    categories: [
      {
        slug: "practice-conversational",
        name: "Conversational AI Systems",
        showLabel: true,
        topics: [
          ["AIS008", "Design an AI Chatbot like ChatGPT"],
          ["AIS005", "Design an AI Customer Support System"],
          ["AIS009", "Design a Personalized AI Assistant"],
          ["AIS002", "Design a Real-Time AI Voice Assistant"],
        ],
      },
      {
        slug: "practice-knowledge",
        name: "Knowledge & Retrieval Systems",
        showLabel: true,
        topics: [
          ["AIS006", "Design an AI PDF & Document Assistant"],
          ["AIS003", "Design an Enterprise Knowledge Assistant"],
          ["AIS004", "Design an AI Search Engine like Perplexity"],
          ["AIS010", "Design a Large-Scale Enterprise RAG Platform"],
        ],
      },
      {
        slug: "practice-apps",
        name: "AI-Powered Applications",
        showLabel: true,
        topics: [
          ["AIS001", "Design an AI Coding Assistant like GitHub Copilot"],
          ["AIS011", "Design an AI Interview Preparation Platform"],
          ["AIS007", "Design an AI Recommendation System"],
          ["AIS012", "Design a Real-Time AI Tutor"],
          ["AIS013", "Design an AI Content Generation Platform"],
          ["AIS014", "Design a Multimodal AI Assistant"],
        ],
      },
      {
        slug: "practice-agentic",
        name: "Agentic AI Systems",
        showLabel: true,
        topics: [
          ["AIS015", "Design an AI Research Agent"],
          ["AIS016", "Design an AI Workflow Automation Platform"],
          ["AIS017", "Design an Autonomous Software Engineering Agent"],
          ["AIS018", "Design a Multi-Agent Orchestration Platform"],
        ],
      },
      {
        slug: "practice-infra",
        name: "AI Infrastructure & Enterprise Platforms",
        showLabel: true,
        topics: [
          ["AIS019", "Design an Enterprise AI Gateway"],
          ["AIS020", "Design a Large-Scale LLM Serving Platform"],
          ["AIS021", "Design an AI Observability & Evaluation Platform"],
          ["AIS022", "Design a Multi-Tenant Enterprise AI Platform"],
        ],
      },
    ],
  },
];

export const AI_SYSTEM_DESIGN_SECTIONS: SectionLayout[] = SECTIONS.map((s) => ({
  slug: s.slug,
  name: s.name,
  description: s.description,
  categories: s.categories.map((c) => ({
    slug: c.slug,
    name: c.name,
    description: "",
    showLabel: c.showLabel,
    topicIds: c.topics.map(([id]) => id),
  })),
}));

/** Title for every topic; difficulty and minutes are only used when a topic is created. */
export const AI_SYSTEM_DESIGN_TOPICS: Record<string, TopicDef> = Object.fromEntries(
  SECTIONS.flatMap((s) =>
    s.categories.flatMap((c) =>
      c.topics.map(([id, title]) => [id, { title, difficulty: s.level, durationMin: s.minutes }] as const),
    ),
  ),
);
