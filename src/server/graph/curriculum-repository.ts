import { getNeo4jDriver } from "./neo4j";
import { db } from "../db/client";
import {
  DomainCatalogItem,
  CurriculumHierarchyResponse,
  CurriculumCategoryHierarchy,
  CurriculumTopicSummary,
  ICurriculumRepository,
  TopicDetailResponse,
  TopicQuestionsResponse,
  TopicQuestionsQueryOptions,
  BaseQuestionNode,
} from "./types";

// Canonical metadata mapping for all 10 domains
export const CANONICAL_DOMAIN_METADATA: Record<
  string,
  {
    name: string;
    shortName: string;
    sortOrder: number;
    icon: string;
    colorTheme: string;
    defaultVersion: string;
    description: string;
  }
> = {
  "system-design": {
    name: "System Design & Distributed Systems",
    shortName: "System Design",
    sortOrder: 1,
    icon: "Network",
    colorTheme: "blue",
    defaultVersion: "5.1.0",
    description:
      "Classical distributed systems, high-availability architecture, caching, data modeling, and end-to-end production case studies.",
  },
  "ai-system-design": {
    name: "AI System Design & GenAI Infra",
    shortName: "AI System Design",
    sortOrder: 2,
    icon: "Cpu",
    colorTheme: "purple",
    defaultVersion: "2.0.0",
    description: "Production LLM inference, embedding pipelines, vector databases, RAG, and AI agent architectures.",
  },
  "low-level-design": {
    name: "Low-Level Design & Machine Coding",
    shortName: "Low-Level Design",
    sortOrder: 3,
    icon: "Boxes",
    colorTheme: "emerald",
    defaultVersion: "1.0.0",
    description: "Object-oriented design patterns, SOLID principles, concurrency, UML modeling, and clean code refactoring.",
  },
  dsa: {
    name: "Data Structures & Algorithms",
    shortName: "DSA",
    sortOrder: 4,
    icon: "Binary",
    colorTheme: "amber",
    defaultVersion: "1.0.0",
    description: "Algorithmic problem solving, Big-O analysis, dynamic programming, graphs, trees, and advanced data structures.",
  },
  "backend-engineering": {
    name: "Backend & Runtime Engineering",
    shortName: "Backend",
    sortOrder: 5,
    icon: "Server",
    colorTheme: "cyan",
    defaultVersion: "1.0.0",
    description:
      "Runtime internals, high-performance APIs, database indexing, caching strategies, and asynchronous event streaming.",
  },
  "frontend-engineering": {
    name: "Frontend & Web Architecture",
    shortName: "Frontend",
    sortOrder: 6,
    icon: "Layout",
    colorTheme: "rose",
    defaultVersion: "1.0.0",
    description:
      "Modern JavaScript/TypeScript runtimes, browser rendering engines, state management, SSR/SSG, and web performance.",
  },
  "cloud-devops": {
    name: "Cloud, DevOps & SRE",
    shortName: "Cloud & DevOps",
    sortOrder: 7,
    icon: "Cloud",
    colorTheme: "indigo",
    defaultVersion: "1.0.0",
    description:
      "Cloud-native infrastructure, Kubernetes, Infrastructure-as-Code (Terraform), CI/CD pipelines, and SRE incident management.",
  },
  "behavioral-leadership": {
    name: "Behavioral, Leadership & Management",
    shortName: "Behavioral",
    sortOrder: 8,
    icon: "Users",
    colorTheme: "orange",
    defaultVersion: "1.0.0",
    description:
      "STAR framework responses, engineering leadership, executive communication, conflict resolution, and cultural alignment.",
  },
  "data-engineering": {
    name: "Data Engineering & Big Data Systems",
    shortName: "Data Engineering",
    sortOrder: 9,
    icon: "Database",
    colorTheme: "teal",
    defaultVersion: "1.0.0",
    description:
      "Distributed data pipelines, ETL/ELT architectures, Apache Spark/Flink, streaming ingestion, and modern data warehouses.",
  },
  "mobile-engineering": {
    name: "Mobile Engineering",
    shortName: "Mobile",
    sortOrder: 10,
    icon: "Smartphone",
    colorTheme: "violet",
    defaultVersion: "1.0.0",
    description:
      "Native iOS (Swift/SwiftUI), Native Android (Kotlin/Compose), cross-platform architectures (React Native/Flutter), and offline-first mobile sync.",
  },
  databases: {
    name: "Databases",
    shortName: "Databases",
    sortOrder: 11,
    icon: "HardDrive",
    colorTheme: "emerald",
    defaultVersion: "1.0.0",
    description:
      "SQL, schema design, transactions, indexing, NoSQL, caching, replication, sharding and running databases in production.",
  },
  nodejs: {
    name: "Node.js",
    shortName: "Node.js",
    sortOrder: 12,
    icon: "Hexagon",
    colorTheme: "lime",
    defaultVersion: "1.0.0",
    description:
      "Node.js runtime, async programming, streams, frameworks, architecture, security, performance and running Node.js in production.",
  },
  java: {
    name: "Java",
    shortName: "Java",
    sortOrder: 13,
    icon: "Coffee",
    colorTheme: "red",
    defaultVersion: "1.0.0",
    description:
      "Core Java, collections, JVM internals, concurrency, Spring Boot, persistence, architecture, security, performance and running Java in production.",
  },
  python: {
    name: "Python",
    shortName: "Python",
    sortOrder: 14,
    icon: "FileCode",
    colorTheme: "sky",
    defaultVersion: "1.0.0",
    description:
      "Core Python, typing, CPython internals, asyncio and concurrency, Django and FastAPI, data access, architecture, security, performance and running Python in production.",
  },
  go: {
    name: "Go",
    shortName: "Go",
    sortOrder: 15,
    icon: "Gauge",
    colorTheme: "blue",
    defaultVersion: "1.0.0",
    description:
      "Core Go, generics, runtime internals, goroutines and channels, net/http and gRPC, data access, architecture, security, performance and running Go in production.",
  },
  php: {
    name: "PHP",
    shortName: "PHP",
    sortOrder: 16,
    icon: "Braces",
    colorTheme: "indigo",
    defaultVersion: "1.0.0",
    description:
      "Core PHP and OOP, engine internals, PHP-FPM and OPcache, Laravel and Symfony, queues, data access, architecture, security, performance and running PHP in production.",
  },
  csharp: {
    name: "C# & .NET",
    shortName: "C#",
    sortOrder: 17,
    icon: "Hash",
    colorTheme: "purple",
    defaultVersion: "1.0.0",
    description:
      "Core C#, generics and LINQ, CLR and GC internals, async/await, ASP.NET Core, EF Core, architecture, security, performance and running .NET in production.",
  },
  javascript: {
    name: "JavaScript",
    shortName: "JavaScript",
    sortOrder: 18,
    icon: "Code",
    colorTheme: "yellow",
    defaultVersion: "1.0.0",
    description:
      "Core JavaScript, the event loop and async, engine internals, the DOM and browser APIs, rendering, frameworks, Node.js, tooling, security, testing, performance and running JavaScript in production.",
  },
  typescript: {
    name: "TypeScript",
    shortName: "TypeScript",
    sortOrder: 19,
    icon: "FileType",
    colorTheme: "blue",
    defaultVersion: "1.0.0",
    description:
      "TypeScript's type system, generics, advanced and type-level types, declaration files, runtime validation, typing frontend and server code, architecture, compiler performance and debugging.",
  },
  react: {
    name: "React",
    shortName: "React",
    sortOrder: 20,
    icon: "Atom",
    colorTheme: "cyan",
    defaultVersion: "1.0.0",
    description:
      "React fundamentals, hooks, rendering internals, component patterns, state management, data and forms, Server Components, styling, performance, testing, security and architecture.",
  },
  nextjs: {
    name: "Next.js",
    shortName: "Next.js",
    sortOrder: 21,
    icon: "Triangle",
    colorTheme: "slate",
    defaultVersion: "1.0.0",
    description:
      "Next.js App Router, Server and Client Components, data fetching and caching, Server Actions, APIs, auth and security, SEO, performance, deployment and architecture.",
  },
  angular: {
    name: "Angular",
    shortName: "Angular",
    sortOrder: 22,
    icon: "ShieldHalf",
    colorTheme: "rose",
    defaultVersion: "1.0.0",
    description:
      "Angular components and templates, dependency injection, signals and change detection, RxJS, routing, forms, HTTP and state, SSR, performance, testing, security and architecture.",
  },
  vue: {
    name: "Vue",
    shortName: "Vue",
    sortOrder: 23,
    icon: "Leaf",
    colorTheme: "green",
    defaultVersion: "1.0.0",
    description:
      "Vue fundamentals, reactivity, components, composables, rendering internals, routing, Pinia, forms and data, Nuxt, styling, performance, testing and architecture.",
  },
};

/**
 * Normalizes Neo4j integers and structured objects into standard JavaScript primitives.
 */
function sanitizeNeo4jValue(val: any): any {
  if (val === null || val === undefined) return null;
  if (typeof val === "object" && typeof val.toNumber === "function") {
    return val.toNumber();
  }
  if (Array.isArray(val)) {
    return val.map(sanitizeNeo4jValue);
  }
  if (typeof val === "object") {
    const res: Record<string, any> = {};
    for (const [k, v] of Object.entries(val)) {
      res[k] = sanitizeNeo4jValue(v);
    }
    return res;
  }
  return val;
}

/**
 * Normalizes trend string to contract union: "SURGING" | "RISING" | "STABLE" | "FALLING"
 */
function normalizeTrend(trend?: string | null): "SURGING" | "RISING" | "STABLE" | "FALLING" {
  if (!trend) return "STABLE";
  const upper = trend.toUpperCase();
  if (upper === "SURGING") return "SURGING";
  if (upper === "RISING" || upper === "HOT") return "RISING";
  if (upper === "FALLING" || upper === "COOLING") return "FALLING";
  return "STABLE";
}

/**
 * Normalizes priority string to contract union: "P0" | "P1" | "P2"
 */
function normalizePriority(priority?: string | null): "P0" | "P1" | "P2" {
  if (!priority) return "P0";
  const upper = priority.toUpperCase();
  if (upper === "P1") return "P1";
  if (upper === "P2" || upper === "P3") return "P2";
  return "P0";
}

/**
 * Normalizes difficulty string to contract union
 */
function normalizeDifficulty(diff?: string): "BEGINNER" | "INTERMEDIATE" | "ADVANCED" | "EXPERT" {
  if (!diff) return "INTERMEDIATE";
  const upper = diff.toUpperCase();
  if (upper === "BEGINNER") return "BEGINNER";
  if (upper === "ADVANCED") return "ADVANCED";
  if (upper === "EXPERT") return "EXPERT";
  return "INTERMEDIATE";
}

// ============================================================
// 1. Primary Repository: Neo4j AuraDB (Published Knowledge Graph)
// ============================================================
export class Neo4jCurriculumRepository implements ICurriculumRepository {
  public async getDomains(): Promise<DomainCatalogItem[]> {
    const driver = getNeo4jDriver();
    const session = driver.session();

    try {
      const cypher = `
        MATCH (d:Domain)
        OPTIONAL MATCH (d)-[:CONTAINS]->(c:Category)
        OPTIONAL MATCH (c)-[:HAS_TOPIC]->(t:Topic)
        OPTIONAL MATCH (t)-[:HAS_QUESTION]->(q:Question)
        WITH d,
             count(DISTINCT c) AS categoriesCount,
             count(DISTINCT t) AS topicsCount,
             count(DISTINCT q) AS questionsCount
        RETURN d.slug AS slug,
               d.name AS name,
               d.description AS description,
               coalesce(d.version, '1.0.0') AS version,
               categoriesCount,
               topicsCount,
               questionsCount
        ORDER BY d.slug ASC
      `;

      const result = await session.run(cypher);

      const items: DomainCatalogItem[] = result.records.map((r) => {
        const slug = r.get("slug") as string;
        const meta = CANONICAL_DOMAIN_METADATA[slug] || {
          name: r.get("name") as string,
          shortName: r.get("name") as string,
          sortOrder: 99,
          icon: "BookOpen",
          colorTheme: "gray",
          defaultVersion: "1.0.0",
          description: r.get("description") as string,
        };

        const categoriesCount = sanitizeNeo4jValue(r.get("categoriesCount")) || 0;
        const topicsCount = sanitizeNeo4jValue(r.get("topicsCount")) || 0;
        const questionsCount = sanitizeNeo4jValue(r.get("questionsCount")) || 0;

        return {
          slug,
          name: meta.name || (r.get("name") as string),
          shortName: meta.shortName,
          description: r.get("description") || meta.description,
          version: (r.get("version") as string) || meta.defaultVersion,
          sortOrder: meta.sortOrder,
          categoriesCount,
          topicsCount,
          questionsCount,
          icon: meta.icon,
          colorTheme: meta.colorTheme,
        };
      });

      return items.sort((a, b) => a.sortOrder - b.sortOrder);
    } finally {
      await session.close();
    }
  }

  public async getDomainHierarchy(domainSlug: string): Promise<CurriculumHierarchyResponse | null> {
    const driver = getNeo4jDriver();
    const session = driver.session();

    try {
      const cypher = `
        MATCH (d:Domain {slug: $domainSlug})
        OPTIONAL MATCH (d)-[:CONTAINS]->(c:Category)
        OPTIONAL MATCH (c)-[:HAS_TOPIC]->(t:Topic)
        OPTIONAL MATCH (t)-[:HAS_QUESTION]->(q:Question)

        WITH d, c, t, count(q) AS questionCount
        ORDER BY c.sortOrder, t.priority, t.title

        WITH d, c, collect(CASE WHEN t IS NOT NULL THEN {
          slug: t.slug,
          topicId: coalesce(t.topicId, t.slug),
          title: t.title,
          priority: coalesce(t.priority, 'P0'),
          difficulty: coalesce(t.difficulty, 'INTERMEDIATE'),
          durationMin: coalesce(t.durationMin, 15),
          frequency: coalesce(t.frequency, 80),
          trend: coalesce(t.trend, 'STABLE'),
          rubricAtomsCount: size(coalesce(t.rubricAtoms, [])),
          questionsCount: questionCount,
          practiceHref: '/practice/session/' + d.slug + '?topic=' + t.slug
        } ELSE null END) AS rawTopics

        WITH d, c, [top IN rawTopics WHERE top IS NOT NULL] AS topics
        ORDER BY c.sortOrder

        WITH d, collect(CASE WHEN c IS NOT NULL THEN {
          slug: c.slug,
          name: c.name,
          pillar: coalesce(c.pillar, 'Core Curriculum'),
          sortOrder: coalesce(c.sortOrder, 1),
          topicsCount: size(topics),
          topics: topics
        } ELSE null END) AS rawCategories

        WITH d, [cat IN rawCategories WHERE cat IS NOT NULL] AS cleanCategories

        RETURN {
          domainSlug: d.slug,
          domainName: d.name,
          description: d.description,
          version: coalesce(d.version, '1.0.0'),
          totalCategories: size(cleanCategories),
          totalTopics: reduce(total = 0, cat IN cleanCategories | total + size(cat.topics)),
          totalQuestions: reduce(total = 0, cat IN cleanCategories | total + reduce(qCount = 0, top IN cat.topics | qCount + top.questionsCount)),
          categories: cleanCategories
        } AS domainHierarchy
      `;

      const result = await session.run(cypher, { domainSlug });
      if (result.records.length === 0) return null;

      const raw = result.records[0].get("domainHierarchy");
      if (!raw || !raw.domainSlug) return null;

      const sanitized = sanitizeNeo4jValue(raw);

      const meta = CANONICAL_DOMAIN_METADATA[domainSlug];
      const categories: CurriculumCategoryHierarchy[] = (sanitized.categories || []).map((cat: any) => ({
        slug: cat.slug,
        name: cat.name,
        pillar: cat.pillar || "Core Curriculum",
        sortOrder: Number(cat.sortOrder) || 1,
        topicsCount: Number(cat.topicsCount) || (cat.topics ? cat.topics.length : 0),
        topics: (cat.topics || []).map((top: any): CurriculumTopicSummary => ({
          slug: top.slug,
          topicId: top.topicId || top.slug,
          title: top.title,
          priority: normalizePriority(top.priority),
          difficulty: normalizeDifficulty(top.difficulty),
          durationMin: Number(top.durationMin) || 15,
          frequency: typeof top.frequency === "number" ? top.frequency : 80,
          trend: normalizeTrend(top.trend),
          rubricAtomsCount: Number(top.rubricAtomsCount) || 0,
          questionsCount: Number(top.questionsCount) || 0,
          practiceHref: top.practiceHref || `/practice/session/${domainSlug}?topic=${top.slug}`,
        })),
      }));

      return {
        domainSlug: sanitized.domainSlug,
        domainName: meta?.name || sanitized.domainName,
        description: sanitized.description || meta?.description || "",
        version: sanitized.version || meta?.defaultVersion || "1.0.0",
        totalCategories: Number(sanitized.totalCategories) || categories.length,
        totalTopics: Number(sanitized.totalTopics) || categories.reduce((acc, c) => acc + c.topicsCount, 0),
        totalQuestions:
          Number(sanitized.totalQuestions) ||
          categories.reduce((acc, c) => acc + c.topics.reduce((qAcc, t) => qAcc + t.questionsCount, 0), 0),
        categories,
      };
    } finally {
      await session.close();
    }
  }

  public async getTopicDetail(topicSlug: string): Promise<TopicDetailResponse | null> {
    const driver = getNeo4jDriver();
    const session = driver.session();

    try {
      const cypher = `
        MATCH (t:Topic {slug: $topicSlug})
        MATCH (c:Category)-[:HAS_TOPIC]->(t)
        MATCH (d:Domain)-[:CONTAINS]->(c)

        // Inbound Prerequisites
        OPTIONAL MATCH (prereq:Topic)-[:PREREQUISITE_OF]->(t)

        // Outbound Dependents
        OPTIONAL MATCH (t)-[:PREREQUISITE_OF]->(dependent:Topic)

        // Domain-Specific Cross Edges
        OPTIONAL MATCH (t)-[:USES_COMPONENT]->(component:Topic)
        OPTIONAL MATCH (t)-[:FOUNDED_ON]->(principle:Topic)
        OPTIONAL MATCH (t)-[:USES_PATTERN]->(pattern)

        // Questions
        OPTIONAL MATCH (t)-[:HAS_QUESTION]->(q:Question)

        WITH d, c, t,
             collect(DISTINCT {slug: prereq.slug, title: prereq.title, topicId: prereq.topicId}) AS rawPrereqs,
             collect(DISTINCT {slug: dependent.slug, title: dependent.title, topicId: dependent.topicId}) AS rawDependents,
             collect(DISTINCT {slug: component.slug, title: component.title}) AS rawComponents,
             collect(DISTINCT {slug: principle.slug, title: principle.title}) AS rawPrinciples,
             collect(DISTINCT {slug: pattern.slug, name: pattern.name}) AS rawPatterns,
             collect(DISTINCT {
               id: q.id,
               title: q.title,
               difficulty: coalesce(q.difficulty, 'INTERMEDIATE'),
               learningLevel: coalesce(q.learningLevel, 'L1'),
               archetype: coalesce(q.archetype, 'conceptual'),
               prompt: q.prompt,
               scaleAnchor: coalesce(q.scaleAnchor, ''),
               rubricGuide: q.rubricGuide,
               rubricAtoms: coalesce(q.rubricAtoms, []),
               hints: coalesce(q.hints, []),
               followUpProbes: coalesce(q.followUpProbes, []),
               expectedKeywords: coalesce(q.expectedKeywords, []),
               antiPatterns: coalesce(q.antiPatterns, [])
             }) AS rawQuestions

        RETURN {
          domain: { slug: d.slug, name: d.name },
          category: { slug: c.slug, name: c.name, pillar: coalesce(c.pillar, 'Core Curriculum') },
          topic: {
            slug: t.slug,
            topicId: coalesce(t.topicId, t.slug),
            title: t.title,
            pillar: coalesce(t.pillar, c.pillar, 'Core Curriculum'),
            priority: coalesce(t.priority, 'P0'),
            difficulty: coalesce(t.difficulty, 'INTERMEDIATE'),
            durationMin: coalesce(t.durationMin, 15),
            frequency: coalesce(t.frequency, 80),
            weight: coalesce(t.weight, 1.0),
            trend: coalesce(t.trend, 'STABLE'),
            description: coalesce(t.description, ''),
            rubricAtoms: coalesce(t.rubricAtoms, [])
          },
          graphRelationships: {
            prerequisites: [p IN rawPrereqs WHERE p.slug IS NOT NULL],
            dependents: [dep IN rawDependents WHERE dep.slug IS NOT NULL],
            usedComponents: [uc IN rawComponents WHERE uc.slug IS NOT NULL],
            foundedOn: [fo IN rawPrinciples WHERE fo.slug IS NOT NULL],
            algorithmPatterns: [ap IN rawPatterns WHERE ap.slug IS NOT NULL]
          },
          questions: [qn IN rawQuestions WHERE qn.id IS NOT NULL]
        } AS topicDetail
      `;

      const result = await session.run(cypher, { topicSlug });
      if (result.records.length === 0) return null;

      const raw = result.records[0].get("topicDetail");
      if (!raw || !raw.topic) return null;

      const sanitized = sanitizeNeo4jValue(raw);

      return {
        domain: sanitized.domain,
        category: sanitized.category,
        topic: {
          slug: sanitized.topic.slug,
          topicId: sanitized.topic.topicId,
          title: sanitized.topic.title,
          pillar: sanitized.topic.pillar,
          priority: normalizePriority(sanitized.topic.priority),
          difficulty: normalizeDifficulty(sanitized.topic.difficulty),
          durationMin: Number(sanitized.topic.durationMin) || 15,
          frequency: Number(sanitized.topic.frequency) || 80,
          weight: Number(sanitized.topic.weight) || 1.0,
          trend: normalizeTrend(sanitized.topic.trend) as any,
          description: sanitized.topic.description || "",
          rubricAtoms: sanitized.topic.rubricAtoms || [],
          updatedAt: sanitized.topic.updatedAt || new Date().toISOString(),
        },
        graphRelationships: sanitized.graphRelationships || {
          prerequisites: [],
          dependents: [],
          usedComponents: [],
          foundedOn: [],
          algorithmPatterns: [],
        },
        questions: (sanitized.questions || []).map((q: any): BaseQuestionNode => ({
          id: q.id,
          title: q.title,
          difficulty: normalizeDifficulty(q.difficulty),
          learningLevel: (q.learningLevel || "L1") as any,
          archetype: q.archetype || "conceptual",
          prompt: q.prompt || "",
          scaleAnchor: q.scaleAnchor || "",
          rubricGuide: q.rubricGuide || "",
          rubricAtoms: q.rubricAtoms || [],
          hints: q.hints || [],
          followUpProbes: q.followUpProbes || [],
          expectedKeywords: q.expectedKeywords || [],
          antiPatterns: q.antiPatterns || [],
        })),
      };
    } finally {
      await session.close();
    }
  }

  public async getTopicQuestions(
    topicSlug: string,
    options: TopicQuestionsQueryOptions = {},
  ): Promise<TopicQuestionsResponse | null> {
    const driver = getNeo4jDriver();
    const session = driver.session();

    try {
      const cypher = `
        MATCH (t:Topic {slug: $topicSlug})
        MATCH (c:Category)-[:HAS_TOPIC]->(t)
        MATCH (d:Domain)-[:CONTAINS]->(c)
        OPTIONAL MATCH (t)-[:HAS_QUESTION]->(q:Question)
        WHERE ($targetLevel IS NULL OR q.learningLevel = $targetLevel)
          AND ($difficulty IS NULL OR q.difficulty = $difficulty)
        WITH d, t, q
        ORDER BY q.learningLevel, q.id
        LIMIT toInteger($limit)
        WITH d, t, collect(CASE WHEN q IS NOT NULL THEN {
          id: q.id,
          title: q.title,
          difficulty: coalesce(q.difficulty, 'INTERMEDIATE'),
          learningLevel: coalesce(q.learningLevel, 'L1'),
          archetype: coalesce(q.archetype, 'conceptual'),
          prompt: q.prompt,
          scaleAnchor: coalesce(q.scaleAnchor, ''),
          rubricGuide: q.rubricGuide,
          rubricAtoms: coalesce(q.rubricAtoms, []),
          hints: coalesce(q.hints, []),
          followUpProbes: coalesce(q.followUpProbes, []),
          expectedKeywords: coalesce(q.expectedKeywords, []),
          antiPatterns: coalesce(q.antiPatterns, [])
        } ELSE null END) AS rawQuestions
        RETURN {
          topicSlug: t.slug,
          topicTitle: t.title,
          domainSlug: d.slug,
          totalQuestions: size([qn IN rawQuestions WHERE qn IS NOT NULL]),
          questions: [qn IN rawQuestions WHERE qn IS NOT NULL]
        } AS result
      `;

      const result = await session.run(cypher, {
        topicSlug,
        targetLevel: options.targetLevel || null,
        difficulty: options.difficulty || null,
        limit: options.limit || 50,
      });

      if (result.records.length === 0) return null;

      const raw = result.records[0].get("result");
      if (!raw || !raw.topicSlug) return null;

      const sanitized = sanitizeNeo4jValue(raw);

      return {
        topicSlug: sanitized.topicSlug,
        topicTitle: sanitized.topicTitle,
        domainSlug: sanitized.domainSlug,
        totalQuestions: Number(sanitized.totalQuestions) || (sanitized.questions ? sanitized.questions.length : 0),
        questions: (sanitized.questions || []).map((q: any): BaseQuestionNode => ({
          id: q.id,
          title: q.title,
          difficulty: normalizeDifficulty(q.difficulty),
          learningLevel: (q.learningLevel || "L1") as any,
          archetype: q.archetype || "conceptual",
          prompt: q.prompt || "",
          scaleAnchor: q.scaleAnchor || "",
          rubricGuide: q.rubricGuide || "",
          rubricAtoms: q.rubricAtoms || [],
          hints: q.hints || [],
          followUpProbes: q.followUpProbes || [],
          expectedKeywords: q.expectedKeywords || [],
          antiPatterns: q.antiPatterns || [],
        })),
      };
    } finally {
      await session.close();
    }
  }
}

// ============================================================
// 2. Resilient Failover: Neon PostgreSQL (1:1 Equivalent)
// ============================================================
export class PostgresCurriculumRepository implements ICurriculumRepository {
  public async getDomains(): Promise<DomainCatalogItem[]> {
    const domains = await db.curriculumDomain.findMany({
      include: {
        categories: {
          include: {
            topics: {
              include: {
                _count: { select: { questions: true } },
              },
            },
          },
        },
      },
    });

    const items: DomainCatalogItem[] = domains.map((d) => {
      const meta = CANONICAL_DOMAIN_METADATA[d.slug] || {
        name: d.name,
        shortName: d.name,
        sortOrder: 99,
        icon: "BookOpen",
        colorTheme: "gray",
        defaultVersion: "1.0.0",
        description: d.description,
      };

      // A domain with sections only shows categories placed in a section; the rest are hidden.
      const hasSections = d.categories.some((c) => c.sectionId);
      const visible = hasSections ? d.categories.filter((c) => c.sectionId) : d.categories;
      const categoriesCount = visible.length;
      let topicsCount = 0;
      let questionsCount = 0;

      for (const cat of visible) {
        topicsCount += cat.topics.length;
        for (const top of cat.topics) {
          questionsCount += top._count.questions;
        }
      }

      return {
        slug: d.slug,
        name: meta.name || d.name,
        shortName: meta.shortName,
        description: d.description || meta.description,
        version: meta.defaultVersion,
        sortOrder: meta.sortOrder,
        categoriesCount,
        topicsCount,
        questionsCount,
        icon: meta.icon,
        colorTheme: meta.colorTheme,
      };
    });

    return items.sort((a, b) => a.sortOrder - b.sortOrder);
  }

  public async getDomainHierarchy(domainSlug: string): Promise<CurriculumHierarchyResponse | null> {
    const domain = await db.curriculumDomain.findUnique({
      where: { slug: domainSlug },
      include: {
        sections: { orderBy: { order: "asc" } },
        categories: {
          orderBy: { order: "asc" },
          include: {
            section: true,
            topics: {
              // sortOrder is the learning order set by the section layout (0 for domains without one).
              orderBy: [{ sortOrder: "asc" }, { priority: "asc" }, { title: "asc" }],
              include: {
                _count: { select: { questions: true } },
                problems: {
                  orderBy: { sortOrder: "asc" },
                  select: { slug: true, title: true, difficulty: true, mustSolve: true, companies: true },
                },
              },
            },
          },
        },
      },
    });

    if (!domain) return null;

    // Categories emptied by the section layout are left in the table; don't list them.
    // With sections, categories follow section order first, then their own order.
    const sectionOrder = (c: { section: { order: number } | null }) => c.section?.order ?? 0;
    const shownCategories = domain.categories
      .filter((c) => c.topics.length > 0)
      .sort((a, b) => sectionOrder(a) - sectionOrder(b) || a.order - b.order);

    const meta = CANONICAL_DOMAIN_METADATA[domainSlug];
    let totalTopics = 0;
    let totalQuestions = 0;

    const categories: CurriculumCategoryHierarchy[] = shownCategories.map((c) => {
      totalTopics += c.topics.length;
      const catQuestions = c.topics.reduce((sum, t) => sum + t._count.questions, 0);
      totalQuestions += catQuestions;

      return {
        slug: c.slug,
        name: c.name,
        pillar: c.section?.name || c.description || "Core Curriculum",
        sortOrder: c.order,
        topicsCount: c.topics.length,
        section: c.section ? { slug: c.section.slug, name: c.section.name, order: c.section.order } : null,
        showLabel: c.showLabel,
        topics: c.topics.map((t): CurriculumTopicSummary => ({
          slug: t.slug,
          topicId: t.topicId || t.slug,
          title: t.title,
          priority: normalizePriority(t.priority),
          difficulty: normalizeDifficulty(t.difficulty),
          durationMin: t.durationMin || 15,
          frequency: t.frequency ?? 0,
          weight: t.weight ?? null,
          trend: normalizeTrend(t.trend),
          trendExpiresAt: t.trendExpiresAt ? t.trendExpiresAt.toISOString() : null,
          rubricAtomsCount: t.rubricAtoms ? t.rubricAtoms.length : 0,
          questionsCount: t._count.questions,
          practiceHref: t.practiceHref || `/practice/session/${domain.slug}?topic=${t.slug}`,
          ...(t.problems.length
            ? {
                problems: t.problems.map((p) => ({
                  ...p,
                  difficulty: p.difficulty as "EASY" | "MEDIUM" | "HARD",
                })),
              }
            : {}),
        })),
      };
    });

    return {
      domainSlug: domain.slug,
      domainName: meta?.name || domain.name,
      description: domain.description || meta?.description || "",
      version: meta?.defaultVersion || "1.0.0",
      totalCategories: categories.length,
      totalTopics,
      totalQuestions,
      categories,
      sections: domain.sections.map((s) => ({
        slug: s.slug,
        name: s.name,
        description: s.description,
        order: s.order,
        topicsCount: categories.filter((c) => c.section?.slug === s.slug).reduce((sum, c) => sum + c.topicsCount, 0),
      })),
    };
  }

  private async findTopicBySlugOrFuzzy(rawQuery: string) {
    if (!rawQuery) return null;
    const decoded = decodeURIComponent(rawQuery).trim();
    const kebab = decoded
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");

    // Stage 1: Exact slug match
    let topic = await db.curriculumTopic.findUnique({
      where: { slug: decoded.toLowerCase() },
      include: { domain: true, category: true, questions: true },
    });
    if (topic) return topic;

    // Stage 2: Kebab-case normalized slug match
    if (kebab && kebab !== decoded.toLowerCase()) {
      topic = await db.curriculumTopic.findUnique({
        where: { slug: kebab },
        include: { domain: true, category: true, questions: true },
      });
      if (topic) return topic;
    }

    // Stage 3: Exact title match (case-insensitive)
    topic = await db.curriculumTopic.findFirst({
      where: { title: { equals: decoded, mode: "insensitive" } },
      include: { domain: true, category: true, questions: true },
    });
    if (topic) return topic;

    // Stage 4: Multi-keyword AND match
    const words = decoded
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter(
        (w) => w.length >= 3 && !["and", "the", "for", "with", "strategies", "system", "overview", "deep", "dive"].includes(w),
      );

    if (words.length > 1) {
      topic = await db.curriculumTopic.findFirst({
        where: {
          AND: words.map((word) => ({
            OR: [{ slug: { contains: word, mode: "insensitive" } }, { title: { contains: word, mode: "insensitive" } }],
          })),
        },
        include: { domain: true, category: true, questions: true },
      });
      if (topic) return topic;
    }

    if (words.length > 0) {
      topic = await db.curriculumTopic.findFirst({
        where: {
          OR: words.flatMap((word) => [
            { slug: { contains: word, mode: "insensitive" } },
            { title: { contains: word, mode: "insensitive" } },
          ]),
        },
        include: { domain: true, category: true, questions: true },
      });
      if (topic) return topic;
    }

    // Stage 5: Broad partial title/slug match
    topic = await db.curriculumTopic.findFirst({
      where: {
        OR: [{ title: { contains: decoded, mode: "insensitive" } }, { slug: { contains: kebab, mode: "insensitive" } }],
      },
      include: { domain: true, category: true, questions: true },
    });

    return topic;
  }

  public async getTopicDetail(topicSlug: string): Promise<TopicDetailResponse | null> {
    const t = await this.findTopicBySlugOrFuzzy(topicSlug);

    if (!t) return null;

    const questions: BaseQuestionNode[] = t.questions.map((q) => ({
      id: q.id,
      title: q.title,
      difficulty: normalizeDifficulty(t.difficulty),
      learningLevel: (q.targetLevel ? q.targetLevel.toUpperCase() : "L1") as any,
      archetype: "scenario-based",
      prompt: q.prompt,
      scaleAnchor: "",
      rubricGuide: q.rubricGuide,
      rubricAtoms: t.rubricAtoms || [],
      hints: q.hints || [],
      followUpProbes: [],
      expectedKeywords: [],
      antiPatterns: [],
    }));

    return {
      domain: {
        slug: t.domain.slug,
        name: t.domain.name,
      },
      category: {
        slug: t.category.slug,
        name: t.category.name,
        pillar: t.category.description || "Core Curriculum",
      },
      topic: {
        slug: t.slug,
        topicId: t.topicId || t.slug,
        title: t.title,
        pillar: t.category.description || "Core Curriculum",
        priority: normalizePriority(t.priority),
        difficulty: normalizeDifficulty(t.difficulty),
        durationMin: t.durationMin || 15,
        frequency: t.frequency ?? 0,
        weight: t.weight ?? 0,
        trend: normalizeTrend(t.trend),
        description: t.description || "",
        rubricAtoms: t.rubricAtoms || [],
        updatedAt: t.createdAt.toISOString(),
      },
      graphRelationships: {
        prerequisites: [],
        dependents: [],
        usedComponents: [],
        foundedOn: [],
        algorithmPatterns: [],
      },
      questions,
    };
  }

  public async getTopicQuestions(
    topicSlug: string,
    options: TopicQuestionsQueryOptions = {},
  ): Promise<TopicQuestionsResponse | null> {
    const t = await this.findTopicBySlugOrFuzzy(topicSlug);

    if (!t) return null;

    let filtered = t.questions;
    if (options.targetLevel) {
      filtered = filtered.filter((q) => q.targetLevel?.toLowerCase() === options.targetLevel!.toLowerCase());
    }

    const limit = options.limit || 50;
    const questions: BaseQuestionNode[] = filtered.slice(0, limit).map((q) => ({
      id: q.id,
      title: q.title,
      difficulty: normalizeDifficulty(t.difficulty),
      learningLevel: (q.targetLevel ? q.targetLevel.toUpperCase() : "L1") as any,
      archetype: "scenario-based",
      prompt: q.prompt,
      scaleAnchor: "",
      rubricGuide: q.rubricGuide,
      rubricAtoms: t.rubricAtoms || [],
      hints: q.hints || [],
      followUpProbes: [],
      expectedKeywords: [],
      antiPatterns: [],
    }));

    return {
      topicSlug: t.slug,
      topicTitle: t.title,
      domainSlug: t.domain.slug,
      totalQuestions: questions.length,
      questions,
    };
  }
}

// ============================================================
// 3. Service Layer with Circuit Breaker & 2500ms Timeout Guard
// ============================================================
export interface CurriculumQueryResult<T> {
  data: T;
  dataSource: "NEO4J" | "POSTGRES_FALLBACK" | "POSTGRES";
  latencyMs: number;
}

export class CurriculumRepositoryService {
  private neo4jRepo = new Neo4jCurriculumRepository();
  private pgRepo = new PostgresCurriculumRepository();

  private circuitOpen = false;
  private lastCircuitTripTime = 0;
  private readonly CIRCUIT_RESET_MS = 30000; // 30s reset window
  private readonly TIMEOUT_MS = 2500; // 2500ms timeout guard

  private shouldAttemptNeo4j(): boolean {
    if (!this.circuitOpen) return true;
    if (Date.now() - this.lastCircuitTripTime > this.CIRCUIT_RESET_MS) {
      console.warn("🔄 [CurriculumRepositoryService] Half-open circuit reset. Retrying Neo4j...");
      this.circuitOpen = false;
      return true;
    }
    return false;
  }

  private tripCircuit(reason: string) {
    this.circuitOpen = true;
    this.lastCircuitTripTime = Date.now();
    console.warn(`⚡ [CurriculumRepositoryService] Tripping circuit to Postgres fallback: ${reason}`);
  }

  private async executeWithTimeout<T>(promise: Promise<T>, timeoutMs: number, timeoutMsg: string): Promise<T> {
    let timer: any;
    const timeoutPromise = new Promise<T>((_, reject) => {
      timer = setTimeout(() => reject(new Error(timeoutMsg)), timeoutMs);
    });

    try {
      return await Promise.race([promise, timeoutPromise]);
    } finally {
      clearTimeout(timer);
    }
  }

  /**
   * Domain list for the catalog. Postgres owns domains and menus; Neo4j is kept for the live
   * interview graph, so there is no Neo4j read or fallback here.
   */
  public async getDomains(): Promise<CurriculumQueryResult<DomainCatalogItem[]>> {
    const startTime = Date.now();
    const data = await this.pgRepo.getDomains();
    return {
      data,
      dataSource: "POSTGRES",
      latencyMs: Date.now() - startTime,
    };
  }

  /**
   * Domain → section → category → topic structure for menus. Postgres owns this structure;
   * Neo4j is kept for the live interview graph, so there is no Neo4j read or fallback here.
   */
  public async getDomainHierarchy(domainSlug: string): Promise<CurriculumQueryResult<CurriculumHierarchyResponse | null>> {
    const startTime = Date.now();
    const data = await this.pgRepo.getDomainHierarchy(domainSlug);
    return {
      data,
      dataSource: "POSTGRES",
      latencyMs: Date.now() - startTime,
    };
  }

  public async getTopicDetail(topicSlug: string): Promise<CurriculumQueryResult<TopicDetailResponse | null>> {
    const startTime = Date.now();

    if (this.shouldAttemptNeo4j()) {
      try {
        const data = await this.executeWithTimeout(
          this.neo4jRepo.getTopicDetail(topicSlug),
          this.TIMEOUT_MS,
          `Neo4j getTopicDetail timed out after ${this.TIMEOUT_MS}ms`,
        );
        if (data) {
          return {
            data,
            dataSource: "NEO4J",
            latencyMs: Date.now() - startTime,
          };
        }
      } catch (err: any) {
        this.tripCircuit(err?.message || `Neo4j topic detail failed for ${topicSlug}`);
      }
    }

    // Postgres Fallback
    const fallbackStart = Date.now();
    const data = await this.pgRepo.getTopicDetail(topicSlug);
    return {
      data,
      dataSource: "POSTGRES_FALLBACK",
      latencyMs: Date.now() - fallbackStart,
    };
  }

  public async getTopicQuestions(
    topicSlug: string,
    options?: TopicQuestionsQueryOptions,
  ): Promise<CurriculumQueryResult<TopicQuestionsResponse | null>> {
    const startTime = Date.now();

    if (this.shouldAttemptNeo4j()) {
      try {
        const data = await this.executeWithTimeout(
          this.neo4jRepo.getTopicQuestions(topicSlug, options),
          this.TIMEOUT_MS,
          `Neo4j getTopicQuestions timed out after ${this.TIMEOUT_MS}ms`,
        );
        if (data) {
          return {
            data,
            dataSource: "NEO4J",
            latencyMs: Date.now() - startTime,
          };
        }
      } catch (err: any) {
        this.tripCircuit(err?.message || `Neo4j topic questions failed for ${topicSlug}`);
      }
    }

    // Postgres Fallback
    const fallbackStart = Date.now();
    const data = await this.pgRepo.getTopicQuestions(topicSlug, options);
    return {
      data,
      dataSource: "POSTGRES_FALLBACK",
      latencyMs: Date.now() - fallbackStart,
    };
  }
}

export const curriculumRepositoryService = new CurriculumRepositoryService();
