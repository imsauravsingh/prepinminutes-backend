/**
 * Databases learning layout: section → category → topics (in learning order).
 * Postgres owns this structure (the area's left menu reads it). Neo4j is not involved.
 * Applied with: npx tsx scripts/apply-curriculum-sections.ts --domain databases [--apply]
 *
 * Every topic here is new (ids DBN001+). The hidden Backend database topics (BE03-BE06) stay in Backend.
 * Practice topics get a `practice-` slug; a topic whose name is already used elsewhere gets a `db-` slug.
 */
import type { SectionLayout, TopicDef } from "../system-design/sections";

type Cat = { slug: string; name: string; topics: [id: string, title: string][] };
type Sec = { slug: string; name: string; description: string; level: TopicDef["difficulty"]; minutes: number; categories: Cat[] };

const slugify = (title: string) =>
  title
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** Titles also used by existing topics in other domains; these get a `db-` slug. */
const DB_PREFIXED = new Set([
  "B-Trees, LSM-Trees & Index Tuning",
  "ACID Isolation Levels & Concurrency Control",
  "ORM Internals & The N+1 Query Problem",
  "Cache Invalidation & Stampede Defense",
  "Encryption at Rest & in Transit",
]);

let n = 0;
const t = (...titles: string[]): [string, string][] => titles.map((title) => [`DBN${String(++n).padStart(3, "0")}`, title]);

const SECTIONS: Sec[] = [
  {
    slug: "fundamentals",
    name: "Fundamentals",
    description: "What databases are, how they are built and how they store data.",
    level: "BEGINNER",
    minutes: 20,
    categories: [
      {
        slug: "database-foundations",
        name: "Database Foundations",
        topics: t(
          "Introduction to Databases & DBMS",
          "Data Models: Relational, Document, Key-Value & Graph",
          "Database Architecture: Query Processor & Storage Engine",
          "OLTP vs OLAP Workloads",
          "Analytical Databases: Columnar Engines & When to Use Them",
          "Data Warehouses, Data Lakes & Lakehouses: An Overview",
          "Keys, Tables, Schemas & Constraints Basics",
          "Choosing a Database by Access Pattern",
        ),
      },
      {
        slug: "storage-internals",
        name: "Storage Internals",
        topics: t(
          "Pages, Records & B+ Tree Storage",
          "Buffer Pool & Page Cache",
          "Storage Engines: InnoDB, RocksDB & WiredTiger",
          "Write-Ahead Logging (WAL)",
          "Row vs Column Storage",
          "Compaction Strategies & Trade-offs",
          "SSTables, Memtables & Bloom Filters",
          "Database I/O & Disk Access Patterns",
          "Read, Write & Space Amplification",
        ),
      },
    ],
  },
  {
    slug: "sql-relational-design",
    name: "SQL & Relational Design",
    description: "Writing SQL and designing relational schemas.",
    level: "BEGINNER",
    minutes: 25,
    categories: [
      {
        slug: "sql-querying",
        name: "SQL Querying",
        topics: t(
          "SELECT, Filtering & Sorting",
          "SQL Execution Order & Query Semantics",
          "Joins: Inner, Outer, Cross & Self",
          "Aggregation, GROUP BY & HAVING",
          "Subqueries & CTEs",
          "Window Functions",
          "Conditional Expressions: CASE, COALESCE & NULLIF",
          "Set Operations & NULL Handling",
          "Recursive Queries & Hierarchical Data",
          "Upserts, MERGE & Bulk Writes",
        ),
      },
      {
        slug: "schema-design",
        name: "Schema Design",
        topics: t(
          "Primary, Foreign, Natural & Surrogate Keys",
          "Normalization: 1NF to BCNF",
          "Denormalization Trade-offs",
          "Entity-Relationship Modelling",
          "Constraints & Data Integrity",
          "Choosing Data Types",
          "Timestamps, Time Zones & Money Storage",
          "One-to-Many & Many-to-Many Relationships",
          "Soft Deletes, Auditing & Temporal Data",
          "Schema Design for Read-Heavy & Write-Heavy Workloads",
        ),
      },
      {
        slug: "advanced-sql-features",
        name: "Advanced SQL Features",
        topics: t(
          "Views & Materialized Views",
          "Stored Procedures, Functions & Triggers",
          "JSON in Relational Databases",
          "Full-Text Search in SQL",
          "ID Generation: Sequences, UUID & ULID",
        ),
      },
    ],
  },
  {
    slug: "transactions-concurrency",
    name: "Transactions & Concurrency",
    description: "ACID, isolation, locking and keeping concurrent writes correct.",
    level: "INTERMEDIATE",
    minutes: 30,
    categories: [
      {
        slug: "transactions",
        name: "Transactions",
        topics: t(
          "ACID Isolation Levels & Concurrency Control",
          "Transaction Lifecycle, Savepoints & Autocommit",
          "Read Anomalies: Dirty Reads, Phantoms & Write Skew",
          "Long-Running Transactions & Their Cost",
        ),
      },
      {
        slug: "concurrency-control",
        name: "Concurrency Control",
        topics: t(
          "Locking: Row, Table, Shared & Exclusive",
          "Lock Granularity, Lock Escalation & Contention",
          "Pessimistic vs Optimistic Locking",
          "Lost Updates & Concurrent Write Conflicts",
          "MVCC",
          "Deadlocks: Detection & Prevention",
          "SELECT FOR UPDATE, SKIP LOCKED & Queues in SQL",
          "Serializable Snapshot Isolation",
        ),
      },
      {
        slug: "distributed-transactions",
        name: "Distributed Transactions",
        topics: t("Two-Phase Commit & XA", "Idempotent Writes, Deduplication & Exactly-Once Semantics"),
      },
    ],
  },
  {
    slug: "indexing-query-optimization",
    name: "Indexing & Query Optimization",
    description: "How indexes work and how to make slow queries fast.",
    level: "INTERMEDIATE",
    minutes: 30,
    categories: [
      {
        slug: "indexing",
        name: "Indexing",
        topics: t(
          "Index Fundamentals & How Lookups Work",
          "B-Trees, LSM-Trees & Index Tuning",
          "Composite Indexes & Column Order",
          "Covering, Partial & Expression Indexes",
          "Hash, GIN, GiST & BRIN Indexes",
          "Clustered vs Non-Clustered Indexes",
          "Index Selectivity & Cardinality",
          "Index Costs: Write Overhead & Bloat",
        ),
      },
      {
        slug: "query-optimization",
        name: "Query Optimization",
        topics: t(
          "Query Planner & Cost-Based Optimization",
          "Reading EXPLAIN & EXPLAIN ANALYZE",
          "Join Algorithms: Nested Loop, Hash & Merge",
          "Statistics, Cardinality & Bad Plans",
          "Sargability & Predicate Pushdown",
          "Partition Pruning",
          "Query Plan Caching & Parameter Sensitivity",
          "Slow Query Diagnosis & Query Rewriting",
          "Pagination: Offset vs Keyset",
        ),
      },
    ],
  },
  {
    slug: "nosql-databases",
    name: "NoSQL Databases",
    description: "Document, key-value, wide-column, graph and other specialised stores.",
    level: "INTERMEDIATE",
    minutes: 30,
    categories: [
      {
        slug: "nosql-foundations",
        name: "NoSQL Foundations",
        topics: t(
          "NoSQL Types & When to Use Them",
          "BASE vs ACID",
          "Access-Pattern-First Data Modelling",
          "Schema Evolution in Schemaless Stores",
        ),
      },
      {
        slug: "document-databases",
        name: "Document Databases",
        topics: t(
          "Document Model: Embedding vs Referencing",
          "Document Indexes & Aggregation Pipelines",
          "Document Database Internals",
          "Document Transactions & Consistency",
        ),
      },
      {
        slug: "key-value-wide-column",
        name: "Key-Value & Wide-Column",
        topics: t(
          "Key-Value Store Design",
          "Wide-Column Model & Partition Keys",
          "Single-Table Design",
          "Tunable Consistency & Quorums",
        ),
      },
      {
        slug: "graph-time-series-specialised",
        name: "Graph, Time-Series & Specialised",
        topics: t(
          "Graph Databases & Traversal Queries",
          "Time-Series Databases",
          "Search Engines as Datastores",
          "Geospatial Data & Indexes",
        ),
      },
      {
        slug: "distributed-consistency",
        name: "Distributed Consistency",
        topics: t(
          "How Real Databases Behave Under CAP & PACELC",
          "Session Consistency & Monotonic Reads",
          "Conflict Resolution, Version Vectors & Last-Write-Wins",
        ),
      },
    ],
  },
  {
    slug: "caching-in-memory",
    name: "Caching & In-Memory Databases",
    description: "Redis, Memcached and keeping caches correct.",
    level: "INTERMEDIATE",
    minutes: 25,
    categories: [
      {
        slug: "in-memory-databases",
        name: "In-Memory Databases",
        topics: t(
          "Redis Data Structures & Use Cases",
          "Redis Memory Management & Data Structure Internals",
          "Redis Persistence: RDB & AOF",
          "Redis Replication, Sentinel & Cluster",
          "Redis Transactions, Lua & Pipelining",
          "Memcached vs Redis",
        ),
      },
      {
        slug: "caching-patterns",
        name: "Caching Patterns",
        topics: t(
          "Cache-Aside, Read-Through, Write-Through & Write-Behind",
          "Eviction Policies: LRU, LFU & TTL",
          "Cache Invalidation & Stampede Defense",
          "Cache Warming, Preloading & Negative Caching",
          "Hot Keys & Large Keys",
          "Keeping Cache and Database Consistent",
        ),
      },
    ],
  },
  {
    slug: "distributed-databases-recovery",
    name: "Distributed Databases & Recovery",
    description: "Replication, sharding, backups and recovering from failure.",
    level: "ADVANCED",
    minutes: 35,
    categories: [
      {
        slug: "replication",
        name: "Replication",
        topics: t(
          "Leader-Follower Replication",
          "Sync vs Async Replication & Replication Lag",
          "Read Replicas & Read-Your-Writes",
          "Multi-Leader & Leaderless Replication",
          "Failover & Leader Promotion",
          "Split-Brain Prevention & Fencing",
        ),
      },
      {
        slug: "partitioning-sharding",
        name: "Partitioning & Sharding",
        topics: t(
          "Partitioning vs Sharding",
          "Range, Hash & List Partitioning",
          "Consistent Hashing & Data Distribution",
          "Shard Keys, Hotspots & Resharding",
          "Cross-Shard Queries & Joins",
          "Distributed Query Execution & Coordination",
        ),
      },
      {
        slug: "backup-recovery",
        name: "Backup & Recovery",
        topics: t(
          "Logical vs Physical Backups",
          "Point-in-Time Recovery",
          "Crash Recovery & WAL Replay",
          "Database Disaster Recovery: RPO & RTO",
        ),
      },
      {
        slug: "data-synchronization",
        name: "Data Synchronization",
        topics: t("Change Data Capture (CDC)", "Log-Based Replication & Change Streams"),
      },
    ],
  },
  {
    slug: "operations-data-access-security",
    name: "Operations, Data Access & Security",
    description: "Running databases in production, using them from code and securing them.",
    level: "ADVANCED",
    minutes: 30,
    categories: [
      {
        slug: "database-operations",
        name: "Database Operations",
        topics: t(
          "Connection Pooling",
          "Schema Migrations & Zero-Downtime Changes",
          "Online Index Creation & Maintenance",
          "Database Monitoring & Key Metrics",
          "Database Performance Troubleshooting",
          "Vacuum, Bloat & Maintenance",
          "Data Retention, Archival & Safe Deletion",
          "Configuration Tuning",
          "Capacity Planning & Sizing",
          "Database Upgrades & Version Compatibility",
          "Multi-Tenant Database Patterns",
        ),
      },
      {
        slug: "data-access-from-applications",
        name: "Data Access from Applications",
        topics: t(
          "ORM Internals & The N+1 Query Problem",
          "ORMs vs Query Builders vs Raw SQL",
          "Prepared Statements & Batching",
          "Transaction Boundaries & Connection Management",
        ),
      },
      {
        slug: "database-security",
        name: "Database Security",
        topics: t(
          "Roles, Privileges & Least Privilege",
          "Row-Level Security",
          "Encryption at Rest & in Transit",
          "Auditing, Data Masking & Compliance",
        ),
      },
    ],
  },
  {
    slug: "database-ecosystems",
    name: "Database Ecosystems",
    description: "How popular database engines work and how to choose between them.",
    level: "INTERMEDIATE",
    minutes: 25,
    categories: [
      {
        slug: "relational-distributed-sql-engines",
        name: "Relational & Distributed SQL Engines",
        topics: t(
          "PostgreSQL Architecture & Features",
          "MySQL & InnoDB Architecture",
          "MariaDB Architecture & MySQL Compatibility",
          "SQLite & Embedded Databases",
          "Microsoft SQL Server Architecture & Features",
          "Oracle Database Architecture & Features",
          "Distributed SQL: CockroachDB, YugabyteDB & Spanner",
        ),
      },
      {
        slug: "nosql-engines",
        name: "NoSQL Engines",
        topics: t(
          "MongoDB Architecture",
          "Cassandra Architecture",
          "DynamoDB Architecture",
          "Elasticsearch & OpenSearch Architecture",
        ),
      },
      {
        slug: "choosing-databases",
        name: "Choosing Databases",
        topics: t("Comparing PostgreSQL, MySQL, MongoDB & Cassandra", "Polyglot Persistence"),
      },
    ],
  },
  {
    slug: "practice",
    name: "Practice",
    description: "SQL problems, schema design and production database scenarios.",
    level: "INTERMEDIATE",
    minutes: 30,
    categories: [
      {
        slug: "practice-easy",
        name: "Easy",
        topics: t(
          "Find Duplicate Records",
          "Customers Who Never Ordered",
          "Second Highest Salary",
          "Daily Active Users Count",
          "Employees Earning More Than Their Managers",
          "Latest Order per Customer",
          "Count Orders by Status",
          "Design a Library Schema",
          "Design a Blog Schema with Comments & Tags",
          "Users Table with Constraints",
          "Add an Index for a Slow Lookup",
          "Paginated Feed Query",
          "Upsert a User Profile",
          "Soft Delete with a Unique Email",
          "Store and Query JSON Settings",
        ),
      },
      {
        slug: "practice-medium",
        name: "Medium",
        topics: t(
          "Top 3 Salaries per Department",
          "Running Totals with Window Functions",
          "Consecutive Login Streaks",
          "Month-over-Month Growth",
          "Funnel Conversion Query",
          "Design an E-Commerce Order Schema",
          "Design a Multi-Tenant SaaS Schema",
          "Model a Followers Graph",
          "Model an Order System in DynamoDB from Access Patterns",
          "Inventory Reservation Without Overselling",
          "Fix an N+1 Query",
          "Read an EXPLAIN Plan and Fix It",
          "Job Queue with SKIP LOCKED",
          "Keyset Pagination for a Large Table",
          "Redis Leaderboard",
          "Rate Limiter with Redis",
        ),
      },
      {
        slug: "practice-hard",
        name: "Hard",
        topics: t(
          "Debug a Production Deadlock",
          "Zero-Downtime Column Rename on a 1B-Row Table",
          "Shard a Users Table",
          "Fix Bugs Caused by Replication Lag",
          "Booking System Without Double Booking",
          "Ledger with Exact Balances",
          "Time-Series Storage for Metrics",
          "Migrate from MySQL to PostgreSQL",
          "Point-in-Time Restore After Bad Data",
          "Fix Table Bloat & Vacuum Problems",
          "Cache Layer with Consistency Guarantees",
          "Hot Partition in a Wide-Column Store",
          "Row-Level Audit History",
          "Choose Databases for a Ride-Sharing App",
          "Gaps and Islands Analysis",
        ),
      },
    ],
  },
];

export const DATABASES_SECTIONS: SectionLayout[] = SECTIONS.map((s) => ({
  slug: s.slug,
  name: s.name,
  description: s.description,
  categories: s.categories.map((c) => ({
    slug: c.slug,
    name: c.name,
    description: "",
    showLabel: true,
    topicIds: c.topics.map(([id]) => id),
  })),
}));

/** Title for every topic; difficulty and minutes are only used when a topic is created. */
export const DATABASES_TOPICS: Record<string, TopicDef> = Object.fromEntries(
  SECTIONS.flatMap((s) =>
    s.categories.flatMap((c) =>
      c.topics.map(([id, title]) => {
        const slug =
          s.slug === "practice" ? `practice-${slugify(title)}` : DB_PREFIXED.has(title) ? `db-${slugify(title)}` : undefined;
        return [id, { title, difficulty: s.level, durationMin: s.minutes, ...(slug ? { slug } : {}) }] as const;
      }),
    ),
  ),
);
