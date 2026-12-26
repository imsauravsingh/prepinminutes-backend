/**
 * System Design learning layout: section → category → topics (in learning order).
 * Postgres owns this structure (the area's left menu reads it). Neo4j is not involved.
 *
 * Topics are listed by canonical topicId. Empty categories (e.g. "operations") are
 * placeholders for topics that will be added later; the menu hides empty categories.
 */

export type SectionLayout = {
  slug: string;
  name: string;
  description: string;
  categories: {
    slug: string;
    name: string;
    description: string;
    /** Show the name as a plain label inside the section (Practice only). */
    showLabel?: boolean;
    topicIds: string[];
  }[];
};

/** Topic details a layout can supply: the title (renames existing topics) and defaults for topics it creates. */
export type TopicDef = {
  title: string;
  difficulty: "BEGINNER" | "INTERMEDIATE" | "ADVANCED" | "EXPERT";
  durationMin: number;
  /** Slug for a new topic; defaults to the slugified title. Existing topics keep their slug. */
  slug?: string;
};

/** Approved 87-topic menu (2026-12-06). Order inside each section follows the approved list. */
export const SYSTEM_DESIGN_SECTIONS: SectionLayout[] = [
  {
    slug: "fundamentals",
    name: "Fundamentals",
    description: "The basics every design builds on.",
    categories: [
      { slug: "getting-started", name: "Getting Started", description: "Intro, requirements, estimates and how a request works.", topicIds: ["FND001", "FND002", "FND022", "FND023"] },
      { slug: "networking-basics", name: "Networking & Communication", description: "How requests travel between clients and servers.", topicIds: ["FND024", "FND004", "FND025", "FND026"] },
      { slug: "performance-basics", name: "Performance & Reliability", description: "Measuring speed and staying up.", topicIds: ["FND027", "FND028", "FND029"] },
      { slug: "scaling-basics", name: "Scaling Basics", description: "Growing a system beyond one server.", topicIds: ["FND008", "FND030", "CMP001"] },
      { slug: "data-basics", name: "Data & Caching Basics", description: "Choosing a database and caching what is hot.", topicIds: ["FND006", "CMP018", "CMP003"] },
    ],
  },
  {
    slug: "intermediate",
    name: "Intermediate",
    description: "The building blocks used in every design.",
    categories: [
      { slug: "metrics-tradeoffs", name: "Trade-offs", description: "Choosing between options.", topicIds: ["FND021"] },
      { slug: "apis-communication", name: "APIs & Communication", description: "How services talk to each other.", topicIds: ["FND005", "FND020", "CMP002"] },
      { slug: "architecture-styles", name: "Architecture Styles", description: "Monoliths, services, events and queues.", topicIds: ["FND003", "CMP010", "CMP014", "CMP019"] },
      { slug: "data-storage", name: "Data & Storage", description: "Transactions, indexes and storage types.", topicIds: ["FND007", "CMP005", "FND017"] },
      { slug: "caching-distribution", name: "Caching & Distribution", description: "Caching at scale.", topicIds: ["CMP007"] },
      { slug: "traffic-resilience", name: "Traffic & Resilience", description: "Protecting a system from overload and failure.", topicIds: ["CMP004", "CMP015"] },
      { slug: "security-basics", name: "Security Basics", description: "Who can do what.", topicIds: ["FND014"] },
      { slug: "operations", name: "Reliability & Operations", description: "Targets, failover, overload and seeing what a running system does.", topicIds: ["FND009", "CMP020", "CMP021", "CMP022", "CMP023"] },
    ],
  },
  {
    slug: "advanced",
    name: "Advanced",
    description: "Distributed systems depth for senior rounds.",
    categories: [
      { slug: "distributed-data", name: "Distributed Data", description: "Consistency, replication and partitioning.", topicIds: ["FND010", "CMP006", "FND011", "FND018", "CMP008", "CMP024", "CMP025", "CMP026"] },
      { slug: "special-data-structures", name: "Special Data Structures", description: "Probabilistic structures.", topicIds: ["CMP027"] },
      { slug: "messaging-pipelines", name: "Messaging & Data Pipelines", description: "Streams, events and reliable data flow.", topicIds: ["CMP009", "CMP011", "CMP016"] },
      { slug: "coordination-consensus", name: "Coordination & Consensus", description: "Agreeing on state across machines.", topicIds: ["FND012", "CMP012", "CMP013", "CMP017", "FND013"] },
      { slug: "infrastructure-scale", name: "Infrastructure at Scale", description: "Processes, threads and machine resources.", topicIds: ["FND019"] },
      { slug: "security-deep-dive", name: "Security Deep Dive", description: "Protecting data and defending systems.", topicIds: ["FND015", "FND016"] },
      { slug: "global-scale", name: "Global Scale & Recovery", description: "Many regions, and surviving the loss of one.", topicIds: ["CMP028", "CMP029"] },
    ],
  },
  {
    slug: "practice",
    name: "Practice",
    description: "Design real systems, from easy to hard.",
    categories: [
      { slug: "warm-up", name: "Warm-up · Easy", description: "Simple, single-service designs.", showLabel: true, topicIds: ["SYS025", "SYS001", "SYS002", "SYS014", "SYS017", "SYS005", "SYS003"] },
      { slug: "interview-practice", name: "Interview Practice · Medium", description: "The questions most asked in real rounds.", showLabel: true, topicIds: ["SYS004", "SYS012", "SYS008", "SYS010", "SYS015", "SYS013", "SYS020", "SYS019", "SYS006"] },
      { slug: "advanced-challenges", name: "Advanced Challenges · Hard", description: "Staff-level scale, consistency and real-time problems.", showLabel: true, topicIds: ["SYS016", "SYS009", "SYS018", "SYS011", "SYS007", "SYS024", "SYS021", "SYS023", "SYS022", "SYS026", "SYS027", "SYS028", "SYS029"] },
    ],
  },
];

/** Taken out of the menu; kept empty now that FND001 (Intro to System Design) leads Fundamentals. */
export const SYSTEM_DESIGN_HIDDEN: string[] = [];

const B = "BEGINNER" as const;
const I = "INTERMEDIATE" as const;
const A = "ADVANCED" as const;
const E = "EXPERT" as const;

/** Renamed existing topics (slug kept) and the 26 new topics (created with no questions yet). */
export const SYSTEM_DESIGN_TOPICS: Record<string, TopicDef> = {
  // renamed
  FND004: { title: "TCP vs UDP", difficulty: B, durationMin: 20 },
  FND008: { title: "Horizontal vs Vertical Scaling", difficulty: B, durationMin: 15 },
  CMP005: { title: "Database Indexing, Query Optimization & Connection Pooling", difficulty: I, durationMin: 20 },
  CMP007: { title: "Distributed Caching: Redis, Strategies, Eviction & Invalidation", difficulty: I, durationMin: 25 },
  FND009: { title: "SLA, SLO, SLI, Tail Latency & Error Budgets", difficulty: I, durationMin: 20 },
  CMP011: { title: "Delivery Semantics: Outbox, CDC, Idempotency & DLQ", difficulty: A, durationMin: 25 },
  // new: Fundamentals
  FND022: { title: "Back-of-the-Envelope Estimation", slug: "back-of-envelope-estimation", difficulty: B, durationMin: 20 },
  FND023: { title: "Client–Server & the Request Lifecycle", slug: "client-server-request-lifecycle", difficulty: B, durationMin: 15 },
  FND024: { title: "DNS & Domain Resolution", slug: "dns-domain-resolution", difficulty: B, durationMin: 15 },
  FND025: { title: "HTTP, HTTPS & TLS", slug: "http-https-tls", difficulty: B, durationMin: 20 },
  FND026: { title: "Synchronous vs Asynchronous Communication", slug: "sync-vs-async-communication", difficulty: B, durationMin: 15 },
  FND027: { title: "Latency vs Throughput", slug: "latency-vs-throughput", difficulty: B, durationMin: 15 },
  FND028: { title: "Availability, Reliability & Durability", slug: "availability-reliability-durability", difficulty: B, durationMin: 15 },
  FND029: { title: "Single Point of Failure & Redundancy", slug: "spof-redundancy", difficulty: B, durationMin: 15 },
  FND030: { title: "Stateful vs Stateless Architecture", slug: "stateful-vs-stateless", difficulty: B, durationMin: 15 },
  CMP018: { title: "Caching Fundamentals", slug: "caching-fundamentals", difficulty: B, durationMin: 15 },
  // new: Intermediate
  CMP019: { title: "Message Queues & Asynchronous Processing", slug: "message-queues-async-processing", difficulty: I, durationMin: 20 },
  CMP020: { title: "Fault Tolerance, High Availability & Failover", slug: "fault-tolerance-failover", difficulty: I, durationMin: 20 },
  CMP021: { title: "Backpressure, Load Shedding & Graceful Degradation", slug: "backpressure-load-shedding", difficulty: I, durationMin: 20 },
  CMP022: { title: "Observability: Logging, Metrics & Distributed Tracing", slug: "observability-logs-metrics-tracing", difficulty: I, durationMin: 20 },
  CMP023: { title: "Auto Scaling & Elasticity", slug: "auto-scaling-elasticity", difficulty: I, durationMin: 15 },
  // new: Advanced
  CMP024: { title: "Consistent Hashing & Virtual Nodes", slug: "consistent-hashing", difficulty: A, durationMin: 20 },
  CMP025: { title: "Quorum-Based Reads & Writes", slug: "quorum-reads-writes", difficulty: A, durationMin: 20 },
  CMP026: { title: "Distributed ID Generation: UUID & Snowflake", slug: "distributed-id-generation", difficulty: A, durationMin: 20 },
  CMP027: { title: "Bloom Filters, HyperLogLog & Probabilistic Data Structures", slug: "probabilistic-data-structures", difficulty: A, durationMin: 25 },
  CMP028: { title: "Multi-Region & Geo-Distributed Architecture", slug: "multi-region-architecture", difficulty: A, durationMin: 25 },
  CMP029: { title: "Disaster Recovery, RPO, RTO & Business Continuity", slug: "disaster-recovery-rpo-rto", difficulty: A, durationMin: 20 },
  // new: Practice
  SYS025: { title: "How to Approach a Design Interview", slug: "design-interview-approach", difficulty: B, durationMin: 15 },
  SYS026: { title: "Design a Distributed Rate Limiter", slug: "design-distributed-rate-limiter", difficulty: A, durationMin: 45 },
  SYS027: { title: "Design a Distributed Cache", slug: "design-distributed-cache", difficulty: E, durationMin: 45 },
  SYS028: { title: "Design a Distributed Message Queue", slug: "design-distributed-message-queue", difficulty: E, durationMin: 45 },
  SYS029: { title: "Design a Webhook Delivery Platform", slug: "design-webhook-delivery", difficulty: A, durationMin: 45 },
};
