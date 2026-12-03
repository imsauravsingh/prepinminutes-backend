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

export const SYSTEM_DESIGN_SECTIONS: SectionLayout[] = [
  {
    slug: "fundamentals",
    name: "Fundamentals",
    description: "The basics every design builds on.",
    categories: [
      { slug: "getting-started", name: "Getting Started", description: "How a design round works and how to scope it.", topicIds: ["FND001", "FND002"] },
      { slug: "networking-basics", name: "Networking Basics", description: "How requests travel between clients and servers.", topicIds: ["FND004"] },
      { slug: "data-basics", name: "Data Basics", description: "Choosing a database for your access patterns.", topicIds: ["FND006"] },
      { slug: "scaling-basics", name: "Scaling Basics", description: "Growing a system beyond one server.", topicIds: ["FND008", "CMP001", "CMP003"] },
    ],
  },
  {
    slug: "intermediate",
    name: "Intermediate",
    description: "The building blocks used in every design.",
    categories: [
      { slug: "metrics-tradeoffs", name: "Metrics & Trade-offs", description: "Measuring a system and choosing between options.", topicIds: ["FND009", "FND021"] },
      { slug: "apis-communication", name: "APIs & Communication", description: "How services talk to each other.", topicIds: ["FND005", "FND020", "CMP002"] },
      { slug: "architecture-styles", name: "Architecture Styles", description: "Monoliths, services and events.", topicIds: ["FND003", "CMP010", "CMP014"] },
      { slug: "data-storage", name: "Data & Storage", description: "Transactions, indexes and storage types.", topicIds: ["FND007", "CMP005", "FND017"] },
      { slug: "caching-distribution", name: "Caching & Distribution", description: "Caching and spreading data across machines.", topicIds: ["CMP007"] },
      { slug: "traffic-resilience", name: "Traffic & Resilience", description: "Protecting a system from overload and failure.", topicIds: ["CMP004", "CMP015"] },
      { slug: "security-basics", name: "Security Basics", description: "Who can do what.", topicIds: ["FND014"] },
      { slug: "operations", name: "Operations", description: "Seeing what a running system is doing.", topicIds: [] },
    ],
  },
  {
    slug: "advanced",
    name: "Advanced",
    description: "Distributed systems depth for senior rounds.",
    categories: [
      { slug: "distributed-data", name: "Distributed Data", description: "Consistency, replication and partitioning.", topicIds: ["FND010", "CMP006", "FND011", "FND018", "CMP008"] },
      { slug: "messaging-pipelines", name: "Messaging & Data Pipelines", description: "Streams, events and reliable data flow.", topicIds: ["CMP009", "CMP011", "CMP016"] },
      { slug: "coordination-consensus", name: "Coordination & Consensus", description: "Agreeing on state across machines.", topicIds: ["FND012", "CMP012", "CMP013", "CMP017", "FND013"] },
      { slug: "special-data-structures", name: "Special Data Structures", description: "Probabilistic and spatial structures.", topicIds: [] },
      { slug: "infrastructure-scale", name: "Infrastructure at Scale", description: "Running systems across regions and machines.", topicIds: ["FND019"] },
      { slug: "security-deep-dive", name: "Security Deep Dive", description: "Protecting data and defending systems.", topicIds: ["FND015", "FND016"] },
    ],
  },
  {
    slug: "practice",
    name: "Practice",
    description: "Design real systems, from easy to hard.",
    categories: [
      { slug: "warm-up", name: "Warm-up · Easy", description: "Simple, single-service designs.", showLabel: true, topicIds: ["SYS001", "SYS002", "SYS014", "SYS017", "SYS005", "SYS003"] },
      { slug: "interview-practice", name: "Interview Practice · Medium", description: "The questions most asked in real rounds.", showLabel: true, topicIds: ["SYS004", "SYS012", "SYS008", "SYS010", "SYS015", "SYS013", "SYS020", "SYS019", "SYS006"] },
      { slug: "advanced-challenges", name: "Advanced Challenges · Hard", description: "Staff-level scale, consistency and real-time problems.", showLabel: true, topicIds: ["SYS016", "SYS009", "SYS018", "SYS011", "SYS007", "SYS024", "SYS021", "SYS023", "SYS022"] },
    ],
  },
];
