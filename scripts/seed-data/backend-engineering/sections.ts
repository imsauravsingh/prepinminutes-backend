/**
 * Backend Engineering learning layout: section → category → topics (in learning order).
 * Language-independent backend only; databases and language ecosystems become their own domains later.
 * Postgres owns this structure (the area's left menu reads it). Neo4j is not involved.
 * Applied with: npx tsx scripts/apply-curriculum-sections.ts --domain backend-engineering [--apply]
 *
 * Existing topics keep their id (BE01-BE14), so candidate progress and questions stay. Ids starting BEN are new.
 * BE03-BE06 (databases) and BE15-BE29 (languages) are left in their old categories until those domains exist.
 * Split topics (BE01, BE11, BE13, BE14) keep their questions on the first topic until they are re-mapped.
 */
import type { SectionLayout, TopicDef } from "../system-design/sections";

type Cat = { slug: string; name: string; topics: [id: string, title: string][] };
type Sec = { slug: string; name: string; description: string; level: TopicDef["difficulty"]; minutes: number; categories: Cat[] };

/** Database (BE03-BE06) and language (BE15-BE29) topics stay in their old categories until those domains exist. */
export const BACKEND_KEEP_IN_PLACE = ["BE03", "BE04", "BE05", "BE06", ...Array.from({ length: 15 }, (_, i) => `BE${15 + i}`)];

const SECTIONS: Sec[] = [
  {
    slug: "fundamentals",
    name: "Fundamentals",
    description: "Backend foundations, networking and the request-response lifecycle.",
    level: "BEGINNER",
    minutes: 20,
    categories: [
      {
        slug: "backend-foundations",
        name: "Backend Foundations",
        topics: [
          ["BEN001", "Introduction to Backend Engineering"],
          ["BEN002", "Client-Server Architecture & Backend Responsibilities"],
          ["BEN003", "Web Servers vs Application Servers"],
          ["BEN004", "Monolith vs Microservices vs Serverless"],
          ["BEN005", "Stateless vs Stateful Services"],
          ["BEN006", "Configuration, Environments & Secrets"],
        ],
      },
      {
        slug: "networking",
        name: "Networking & Communication",
        topics: [
          ["BEN007", "OSI & TCP/IP Model for Backend Engineers"],
          ["BEN008", "TCP vs UDP & Connection Management"],
          ["BEN009", "Keep-Alive & Persistent Connections"],
          ["BEN010", "DNS, Load Balancers & Reverse Proxies"],
          ["BEN011", "HTTP/1.1 vs HTTP/2 vs HTTP/3"],
          ["BEN012", "TLS/HTTPS & Certificates"],
        ],
      },
      {
        slug: "request-lifecycle",
        name: "Request-Response Lifecycle",
        topics: [
          ["BEN013", "Request Lifecycle: Client to Server and Back"],
          ["BEN014", "Routing, Middleware & Request Pipelines"],
          ["BEN015", "Request Validation & Serialization"],
          ["BEN016", "HTTP Methods, Status Codes & Headers"],
          ["BEN017", "Content Negotiation & Content Types"],
          ["BEN018", "Cookies, Sessions & State Handling"],
        ],
      },
    ],
  },
  {
    slug: "api-design",
    name: "API Design & Communication",
    description: "API protocols, contracts and real-time communication.",
    level: "INTERMEDIATE",
    minutes: 25,
    categories: [
      {
        slug: "api-protocols",
        name: "API Protocols",
        topics: [
          ["BE01", "REST APIs"],
          ["BEN019", "REST API Design Principles"],
          ["BEN020", "gRPC & Protocol Buffers"],
          ["BEN021", "GraphQL: Schemas, Resolvers & DataLoader"],
          ["BEN022", "Choosing a Protocol: REST vs gRPC vs GraphQL vs SOAP"],
          ["BEN023", "API Gateways & Backend-for-Frontend (BFF)"],
          ["BEN024", "Service-to-Service Communication"],
        ],
      },
      {
        slug: "api-contracts",
        name: "API Design & Contracts",
        topics: [
          ["BE02", "API Idempotency & Webhook Delivery"],
          ["BEN025", "Resource Modelling & URL Design"],
          ["BEN026", "API Request & Response Schema Design"],
          ["BEN027", "Pagination, Filtering & Sorting"],
          ["BEN028", "API Batch & Bulk Operations"],
          ["BEN029", "File Upload, Multipart Requests & Streaming"],
          ["BEN030", "API Versioning & Backward Compatibility"],
          ["BEN031", "Error Responses & Problem Details"],
          ["BEN032", "OpenAPI / Swagger & Contract-First Design"],
        ],
      },
      {
        slug: "real-time",
        name: "Real-Time Communication",
        topics: [
          ["BEN033", "Polling vs Long Polling vs Server-Sent Events"],
          ["BEN034", "WebSockets"],
          ["BEN035", "Webhooks & Callbacks"],
          ["BEN036", "Real-Time Presence & Notifications"],
        ],
      },
    ],
  },
  {
    slug: "runtime-concurrency",
    name: "Runtime & Concurrency",
    description: "Processes, async I/O, concurrency and resource management.",
    level: "ADVANCED",
    minutes: 30,
    categories: [
      {
        slug: "processes-threads",
        name: "Processes & Threads",
        topics: [
          ["BE08", "OS Processes, Threads & Memory Atomics"],
          ["BEN037", "Context Switching & Scheduling"],
          ["BEN038", "Thread-per-Request vs Event-Driven Servers"],
        ],
      },
      {
        slug: "async-io",
        name: "Asynchronous I/O",
        topics: [
          ["BE09", "Non-Blocking I/O & Network Multiplexing"],
          ["BEN039", "Blocking vs Non-Blocking vs Async I/O"],
          ["BEN040", "Event Loop & Event-Driven Execution"],
          ["BEN041", "Async/Await, Futures & Coroutines"],
        ],
      },
      {
        slug: "concurrency",
        name: "Concurrency & Parallelism",
        topics: [
          ["BEN042", "Race Conditions, Locks & Deadlocks"],
          ["BEN043", "Synchronization Primitives: Mutex, Semaphore & Atomic Operations"],
          ["BE07", "Distributed Locks & Fencing Tokens"],
          ["BEN044", "Optimistic vs Pessimistic Concurrency"],
          ["BEN045", "Worker Pools & Backpressure"],
        ],
      },
      {
        slug: "memory-resources",
        name: "Memory & Resource Management",
        topics: [
          ["BE10", "Connection Pooling & Thread Starvation"],
          ["BEN046", "Memory Allocation: Stack vs Heap"],
          ["BEN047", "Memory Leaks & Resource Cleanup"],
          ["BEN048", "Garbage Collection Concepts"],
          ["BEN049", "File Handles, Sockets & Resource Limits"],
        ],
      },
    ],
  },
  {
    slug: "messaging",
    name: "Messaging & Background Processing",
    description: "Queues, pub-sub, background jobs and message delivery.",
    level: "INTERMEDIATE",
    minutes: 25,
    categories: [
      {
        slug: "message-queues",
        name: "Message Queues & Brokers",
        topics: [
          ["BEN050", "Message Queues: Concepts & Use Cases"],
          ["BEN051", "Kafka vs RabbitMQ vs SQS"],
          ["BEN052", "Producers, Consumers & Consumer Groups"],
        ],
      },
      {
        slug: "pub-sub",
        name: "Publish-Subscribe",
        topics: [
          ["BEN053", "Pub-Sub vs Point-to-Point"],
          ["BEN054", "Event-Driven Architecture & Domain Events"],
          ["BEN055", "Fan-Out, Topics & Subscriptions"],
        ],
      },
      {
        slug: "background-jobs",
        name: "Background Jobs & Scheduling",
        topics: [
          ["BEN056", "Background Jobs & Worker Queues"],
          ["BEN057", "Cron Jobs & Scheduled Tasks"],
          ["BEN058", "Long-Running Tasks & Job Status Tracking"],
        ],
      },
      {
        slug: "message-delivery",
        name: "Message Delivery & Processing",
        topics: [
          ["BEN059", "At-Most-Once, At-Least-Once & Exactly-Once Delivery"],
          ["BEN060", "Message Acknowledgement, Offset Management & Reprocessing"],
          ["BEN061", "Dead Letter Queues & Poison Messages"],
          ["BEN062", "Message Ordering"],
          ["BEN063", "Message Deduplication"],
          ["BEN064", "Transactional Outbox Pattern"],
          ["BEN065", "Schema Evolution & Schema Registry"],
        ],
      },
    ],
  },
  {
    slug: "security",
    name: "Security & Access Control",
    description: "Authentication, authorization and application security.",
    level: "INTERMEDIATE",
    minutes: 25,
    categories: [
      {
        slug: "authentication",
        name: "Authentication",
        topics: [
          ["BE11", "JWT Authentication"],
          ["BEN066", "Session-Based Authentication"],
          ["BEN067", "OAuth 2.0"],
          ["BEN068", "OpenID Connect"],
          ["BEN069", "Single Sign-On (SSO)"],
          ["BEN070", "Password Storage & Hashing"],
          ["BEN071", "Multi-Factor Authentication"],
          ["BEN072", "API Keys"],
        ],
      },
      {
        slug: "authorization",
        name: "Authorization",
        topics: [
          ["BEN073", "RBAC vs ABAC vs ACL"],
          ["BEN074", "Multi-Tenant Access Control"],
          ["BEN075", "Service-to-Service Auth (mTLS, Tokens)"],
        ],
      },
      {
        slug: "app-security",
        name: "Application & API Security",
        topics: [
          ["BEN076", "OWASP Top 10 for Backend"],
          ["BEN077", "OWASP API Security Top 10"],
          ["BEN078", "Input Validation, SQL Injection & XSS"],
          ["BEN079", "SSRF & Broken Object-Level Authorization (BOLA)"],
          ["BEN080", "CORS, CSRF & Secure Headers"],
          ["BEN081", "Encryption, Hashing & Digital Signatures"],
          ["BEN082", "Dependency & Supply Chain Security"],
        ],
      },
    ],
  },
  {
    slug: "production",
    name: "Production Engineering",
    description: "Performance, reliability, observability, testing and deployment.",
    level: "ADVANCED",
    minutes: 30,
    categories: [
      {
        slug: "performance",
        name: "Performance & Traffic Management",
        topics: [
          ["BE12", "Rate Limiting & Traffic Shaping"],
          ["BEN083", "Application-Level Caching"],
          ["BEN084", "Profiling & Performance Bottlenecks"],
          ["BEN085", "Compression, Payload Size & Latency"],
        ],
      },
      {
        slug: "reliability",
        name: "Reliability & Fault Tolerance",
        topics: [
          ["BE13", "Circuit Breaker"],
          ["BEN086", "Bulkhead Pattern"],
          ["BEN087", "Retry Policies, Exponential Backoff & Jitter"],
          ["BEN088", "Timeouts, Graceful Degradation & Fallbacks"],
          ["BEN089", "Graceful Shutdown & Health Checks"],
        ],
      },
      {
        slug: "observability",
        name: "Observability & Debugging",
        topics: [
          ["BE14", "OpenTelemetry"],
          ["BEN090", "Distributed Tracing"],
          ["BEN091", "Structured Logging"],
          ["BEN092", "Correlation IDs & Context Propagation"],
          ["BEN093", "Metrics, Dashboards & Alerting"],
          ["BEN094", "Debugging Production Issues"],
        ],
      },
      {
        slug: "testing",
        name: "Testing & Code Quality",
        topics: [
          ["BEN095", "Unit Testing"],
          ["BEN096", "Integration Testing"],
          ["BEN097", "Contract Testing"],
          ["BEN098", "Mocking, Test Doubles & Test Data"],
          ["BEN099", "End-to-End API Testing & Testcontainers"],
          ["BEN100", "Load & Performance Testing"],
        ],
      },
      {
        slug: "deployment",
        name: "Deployment & Operational Readiness",
        topics: [
          ["BEN101", "CI/CD for Backend Services"],
          ["BEN102", "Containers & Docker Basics for Backend"],
          ["BEN103", "Blue-Green, Canary & Zero-Downtime Deployments"],
        ],
      },
    ],
  },
  {
    slug: "practice",
    name: "Practice",
    description: "Backend build problems, easy to hard.",
    level: "INTERMEDIATE",
    minutes: 45,
    categories: [
      {
        slug: "easy",
        name: "Easy",
        topics: [
          ["BEN104", "URL Shortener API"],
          ["BEN105", "CRUD REST API"],
          ["BEN106", "Todo/Notes REST API with Auth"],
          ["BEN107", "User Authentication API"],
          ["BEN108", "File Upload Service"],
          ["BEN109", "Paginated Search API"],
          ["BEN110", "Health Check & Config Service"],
          ["BEN111", "Request Logging Middleware"],
          ["BEN112", "Request Validation Middleware"],
          ["BEN113", "Centralized Error Handling"],
        ],
      },
      {
        slug: "medium",
        name: "Medium",
        topics: [
          ["BEN114", "Rate-Limited Public API"],
          ["BEN115", "Webhook Delivery Service"],
          ["BEN116", "Background Job Queue"],
          ["BEN117", "Notification Service (Email/SMS/Push)"],
          ["BEN118", "Payment API with Idempotency"],
          ["BEN119", "Refresh Token Rotation"],
          ["BEN120", "Role-Based Access Control System"],
          ["BEN121", "Application Caching Layer"],
          ["BEN122", "Server-Sent Events Service"],
          ["BEN123", "Resilient Third-Party API Integration"],
        ],
      },
      {
        slug: "hard",
        name: "Hard",
        topics: [
          ["BEN124", "Real-Time Chat Backend"],
          ["BEN125", "Distributed Job Scheduler"],
          ["BEN126", "Event-Driven Order Processing (Outbox)"],
          ["BEN127", "Multi-Tenant SaaS Backend"],
          ["BEN128", "API Gateway with Auth & Rate Limiting"],
          ["BEN129", "Concurrent Ticket Booking Backend"],
          ["BEN130", "Large File Processing Pipeline"],
          ["BEN131", "Fault-Tolerant Message Consumer"],
          ["BEN132", "Reliable Payment Processing Backend"],
          ["BEN133", "Observable & Fault-Tolerant Backend Service"],
        ],
      },
    ],
  },
];

export const BACKEND_ENGINEERING_SECTIONS: SectionLayout[] = SECTIONS.map((s) => ({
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
export const BACKEND_ENGINEERING_TOPICS: Record<string, TopicDef> = Object.fromEntries(
  SECTIONS.flatMap((s) =>
    s.categories.flatMap((c) =>
      c.topics.map(([id, title]) => [id, { title, difficulty: s.level, durationMin: s.minutes }] as const),
    ),
  ),
);
