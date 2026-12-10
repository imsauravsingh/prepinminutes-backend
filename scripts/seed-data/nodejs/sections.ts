/**
 * Node.js learning layout: section → category → topics (in learning order).
 * Postgres owns this structure (the area's left menu reads it). Neo4j is not involved.
 * Applied with: npx tsx scripts/apply-curriculum-sections.ts --domain nodejs [--apply]
 *
 * Every topic here is new (ids NJN001+). The hidden Backend Node.js topics (BE18-BE20) stay in Backend.
 * Practice topics get a `practice-` slug; a topic whose name is already used elsewhere gets a `node-` slug.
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

/** Titles also used by existing topics in other domains; these get a `node-` slug. */
const NODE_PREFIXED = new Set<string>(["Distributed Tracing with OpenTelemetry"]);

let n = 0;
const t = (...titles: string[]): [string, string][] => titles.map((title) => [`NJN${String(++n).padStart(3, "0")}`, title]);

const SECTIONS: Sec[] = [
  {
    slug: "nodejs-fundamentals",
    name: "Node.js Fundamentals",
    description: "How Node.js runs, loads modules and manages packages.",
    level: "BEGINNER",
    minutes: 20,
    categories: [
      {
        slug: "introduction-ecosystem",
        name: "Introduction & Ecosystem",
        topics: t(
          "What Node.js Is & Where It Fits",
          "Node.js vs Browser JavaScript",
          "Use Cases & Limitations of Node.js",
          "Node.js Release Cycle, LTS & Version Strategy",
          "Node.js vs Deno vs Bun",
        ),
      },
      {
        slug: "environment-execution",
        name: "Environment & Execution",
        topics: t(
          "Node.js CLI, Flags & REPL",
          "Global Objects & globalThis",
          "process: argv, env & cwd",
          "Exit Codes & Process Exit Behaviour",
          "Watch Mode, --env-file & Config Loading",
        ),
      },
      {
        slug: "modules-packages",
        name: "Modules & Packages",
        topics: t(
          "CommonJS Module System",
          "ECMAScript Modules in Node.js",
          "Module Resolution & Loading Order",
          "Module Caching & Circular Dependencies",
          "CommonJS–ESM Interoperability",
          "package.json: main, exports & type",
          "npm, pnpm & Yarn: Lockfiles & Workspaces",
          "Semantic Versioning & Publishing Packages",
        ),
      },
    ],
  },
  {
    slug: "javascript-typescript-server",
    name: "JavaScript & TypeScript for the Server",
    description: "Language behaviour that matters in long-running server code.",
    level: "BEGINNER",
    minutes: 20,
    categories: [
      {
        slug: "javascript-on-the-server",
        name: "JavaScript on the Server",
        topics: t(
          "Closures, Scope & Memory Retention in Long-Running Processes",
          "this, Binding & Callbacks in Server Code",
          "Prototypes, Classes & Private Fields in Node.js Code",
          "Error Objects, Custom Errors & error.cause",
          "Numbers, BigInt & Precision for Money and IDs",
          "Dates, Time Zones & Intl on the Server",
          "JSON Serialization Limits & Safe Parsing",
        ),
      },
      {
        slug: "typescript-for-nodejs",
        name: "TypeScript for Node.js",
        topics: t(
          "Setting Up TypeScript for Node.js Projects",
          "tsconfig for Node.js: module, target & moduleResolution",
          "Typing Requests, Middleware & Handlers",
          "Runtime Validation vs Static Types (Zod)",
          "Typing Environment Config & Errors",
          "Running TypeScript: tsc, tsx & Type Stripping",
          "Shared Types & Declaration Files in Monorepos",
        ),
      },
    ],
  },
  {
    slug: "asynchronous-programming",
    name: "Asynchronous Programming",
    description: "Callbacks, promises, async/await and async error handling in Node.js.",
    level: "INTERMEDIATE",
    minutes: 25,
    categories: [
      {
        slug: "async-foundations",
        name: "Async Foundations",
        topics: t(
          "Callbacks & Error-First Convention",
          "Promises: States, Chaining & Combinators",
          "Async/Await Under the Hood",
          "Microtasks vs Macrotasks in Node.js",
          "Sequential vs Parallel Async Execution",
          "Limiting Async Concurrency",
          "Cancellation with AbortController & AbortSignal",
          "Async Iterators & for await...of",
        ),
      },
      {
        slug: "async-errors-patterns",
        name: "Async Errors & Patterns",
        topics: t(
          "Error Handling in Promises & Async/Await",
          "Unhandled Rejections & Uncaught Exceptions",
          "Async Stack Traces",
          "EventEmitter: Patterns, Leaks & Error Events",
          "events.once, events.on & Async Event Handling",
          "AsyncLocalStorage & Request Context",
          "util.promisify & Converting Callback APIs",
          "Common Async Bugs & Anti-Patterns",
        ),
      },
    ],
  },
  {
    slug: "runtime-internals-v8",
    name: "Runtime Internals & V8",
    description: "libuv, the event loop, V8 and the native layer.",
    level: "ADVANCED",
    minutes: 30,
    categories: [
      {
        slug: "runtime-architecture",
        name: "Runtime Architecture",
        topics: t(
          "Node.js Architecture: V8, libuv & Bindings",
          "Startup to Exit: How Node.js Runs a Script",
          "Event Loop Phases in libuv",
          "process.nextTick, setImmediate & Timer Ordering",
          "libuv Thread Pool & UV_THREADPOOL_SIZE",
          "Thread Pool vs Kernel Async Operations",
          "Event Loop Blocking & Starvation",
        ),
      },
      {
        slug: "v8-engine",
        name: "V8 Engine",
        topics: t(
          "V8 Compilation Pipeline: Ignition, Sparkplug & TurboFan",
          "Hidden Classes & Inline Caches",
          "Deoptimization & Writing Optimisable Code",
          "V8 Heap Layout: New Space, Old Space & Large Objects",
          "Garbage Collection: Scavenger & Mark-Compact",
          "Heap Limits & --max-old-space-size",
          "Off-Heap Memory: Buffers & External Memory",
        ),
      },
      {
        slug: "process-native-layer",
        name: "Process & Native Layer",
        topics: t(
          "Process Lifecycle & Signals",
          "Child Processes: spawn, exec, execFile & fork",
          "Native Addons & Node-API",
          "WebAssembly in Node.js",
          "Node.js Permission Model",
          "diagnostics_channel & Runtime Hooks",
        ),
      },
    ],
  },
  {
    slug: "core-modules-streams-networking",
    name: "Core Modules, Streams & Networking",
    description: "Built-in modules, streams and network programming in Node.js.",
    level: "INTERMEDIATE",
    minutes: 25,
    categories: [
      {
        slug: "core-modules",
        name: "Core Modules",
        topics: t(
          "fs: Sync, Callback & Promise APIs",
          "File Watching & File Handles",
          "path, url & os Modules",
          "Buffer & Binary Data Handling",
          "crypto: Hashing, HMAC, Random & Encryption",
          "zlib & Compression",
          "util, timers/promises & Utility Modules",
          "readline & Interactive CLIs",
        ),
      },
      {
        slug: "streams",
        name: "Streams",
        topics: t(
          "Stream Types: Readable, Writable, Duplex & Transform",
          "Flowing vs Paused Mode",
          "Backpressure in Node.js Streams",
          "pipeline(), finished() & Stream Cleanup",
          "Object Mode & highWaterMark",
          "Async Iteration over Streams",
          "Web Streams vs Node.js Streams",
          "Building Custom Streams",
        ),
      },
      {
        slug: "networking",
        name: "Networking",
        topics: t(
          "http Module & Request Lifecycle",
          "HTTP Agents, Keep-Alive & Connection Pooling",
          "HTTP/2 & HTTPS in Node.js",
          "fetch & Undici",
          "WebSockets in Node.js",
          "Server-Sent Events in Node.js",
          "TCP & UDP with net and dgram",
          "DNS: lookup vs resolve & Thread Pool Cost",
        ),
      },
    ],
  },
  {
    slug: "concurrency-scaling",
    name: "Concurrency & Scaling",
    description: "Using all CPU cores and running many Node.js instances.",
    level: "ADVANCED",
    minutes: 30,
    categories: [
      {
        slug: "multi-core-nodejs",
        name: "Multi-Core Node.js",
        topics: t(
          "Worker Threads",
          "MessageChannel & Transferable Objects",
          "SharedArrayBuffer & Atomics",
          "Cluster Module",
          "Worker Threads vs Cluster vs Child Processes",
          "Offloading CPU-Bound Work",
          "Worker Pools with Piscina",
        ),
      },
      {
        slug: "scaling-nodejs-services",
        name: "Scaling Node.js Services",
        topics: t(
          "Stateless Node.js Services & Horizontal Scaling",
          "Process Managers: PM2, systemd & Containers",
          "Graceful Shutdown & Connection Draining",
          "Scaling WebSockets with Redis Adapters",
          "In-Process vs Distributed Rate Limiting",
          "Background Jobs with BullMQ",
          "Memory & CPU Sizing for Node.js Containers",
        ),
      },
    ],
  },
  {
    slug: "frameworks-api-development",
    name: "Frameworks & API Development",
    description: "Express, Fastify, NestJS and building APIs in Node.js.",
    level: "INTERMEDIATE",
    minutes: 25,
    categories: [
      {
        slug: "express",
        name: "Express",
        topics: t(
          "Express Request Lifecycle & Middleware Chain",
          "Routing & Router Composition",
          "Error-Handling Middleware & Async Errors in Express 5",
          "Request Validation & Sanitisation",
          "Structuring Large Express Applications",
          "Express Performance Pitfalls",
        ),
      },
      {
        slug: "fastify",
        name: "Fastify",
        topics: t(
          "Fastify Architecture & Plugin System",
          "Encapsulation & Decorators",
          "Fastify Hooks & Request Lifecycle",
          "JSON Schema Validation & Serialization",
          "Express vs Fastify vs NestJS",
        ),
      },
      {
        slug: "nestjs",
        name: "NestJS",
        topics: t(
          "NestJS Modules, Controllers & Providers",
          "NestJS Dependency Injection & Scopes",
          "Guards, Interceptors, Pipes & Exception Filters",
          "NestJS Request Lifecycle",
          "NestJS Configuration & Dynamic Modules",
          "NestJS Microservices & Transports",
          "CQRS & Events in NestJS",
        ),
      },
      {
        slug: "api-implementation",
        name: "API Implementation",
        topics: t(
          "Building REST APIs in Node.js",
          "GraphQL Servers: Apollo & Mercurius",
          "DataLoader & the GraphQL N+1 Problem",
          "gRPC Services in Node.js",
          "OpenAPI Generation & API Docs",
          "File Uploads & Multipart in Node.js",
        ),
      },
    ],
  },
  {
    slug: "data-access-integrations",
    name: "Data Access & Integrations",
    description: "Database clients, ORMs, messaging clients and SDKs in Node.js.",
    level: "INTERMEDIATE",
    minutes: 25,
    categories: [
      {
        slug: "database-access",
        name: "Database Access",
        topics: t(
          "Database Drivers & Connection Pools: pg & mysql2",
          "Prisma: Schema, Client & Pitfalls",
          "TypeORM, Sequelize & Drizzle",
          "Mongoose & MongoDB Driver Patterns",
          "Transactions in Node.js Code",
          "Query Builders: Knex & Kysely",
          "Redis Clients: ioredis & node-redis",
          "Migration Tooling in Node.js Projects",
        ),
      },
      {
        slug: "integrations",
        name: "Integrations",
        topics: t(
          "Kafka Clients in Node.js",
          "RabbitMQ with amqplib",
          "Calling External APIs: Timeouts, Retries & Pooling",
          "Receiving & Verifying Webhooks",
          "Scheduled Jobs & Cron in Node.js",
          "Email & Notification Providers",
          "File Storage: S3 SDK & Signed URLs",
          "AWS SDK v3 Patterns",
        ),
      },
    ],
  },
  {
    slug: "architecture-design-patterns",
    name: "Architecture & Design Patterns",
    description: "Structuring Node.js applications and services at scale.",
    level: "EXPERT",
    minutes: 35,
    categories: [
      {
        slug: "application-architecture",
        name: "Application Architecture",
        topics: t(
          "Layered Architecture: Controller–Service–Repository",
          "Clean & Hexagonal Architecture in Node.js",
          "Modular Monolith in Node.js",
          "Dependency Injection Without a Framework",
          "Configuration Architecture & Twelve-Factor Apps",
          "Error Architecture: Operational vs Programmer Errors",
          "Domain Events & In-Process Event Bus",
          "Plugin Architectures in Node.js",
        ),
      },
      {
        slug: "nodejs-design-patterns",
        name: "Node.js Design Patterns",
        topics: t(
          "Module Pattern & Singletons via Module Cache",
          "Factory & Builder Patterns in Node.js",
          "Middleware & Chain of Responsibility",
          "Observer Pattern with EventEmitter",
          "Proxy & Decorator Patterns in Node.js",
          "Strategy & Adapter Patterns for Integrations",
          "Async Control-Flow Patterns",
        ),
      },
      {
        slug: "service-architecture",
        name: "Service Architecture",
        topics: t(
          "Microservices in Node.js: When & How",
          "Monorepos with Nx & Turborepo",
          "BFF & API Gateway Services in Node.js",
          "Event-Driven Node.js Services",
          "Refactoring & Migrating Legacy Node.js Codebases",
        ),
      },
    ],
  },
  {
    slug: "security",
    name: "Security",
    description: "Node.js attack surfaces, auth libraries and supply-chain safety.",
    level: "INTERMEDIATE",
    minutes: 25,
    categories: [
      {
        slug: "authentication-authorisation",
        name: "Authentication & Authorisation",
        topics: t(
          "Session Authentication in Node.js",
          "JWT Implementation & Pitfalls",
          "OAuth & OIDC with Passport and Auth Libraries",
          "Password Hashing: bcrypt, scrypt & argon2",
          "Role & Permission Checks in Middleware",
        ),
      },
      {
        slug: "nodejs-vulnerabilities",
        name: "Node.js Vulnerabilities",
        topics: t(
          "Injection in Node.js: SQL, NoSQL & Command",
          "Prototype Pollution",
          "ReDoS & Event-Loop DoS",
          "Path Traversal & Unsafe File Handling",
          "Unsafe Deserialization & eval",
          "SSRF from Node.js Services",
        ),
      },
      {
        slug: "hardening-supply-chain",
        name: "Hardening & Supply Chain",
        topics: t(
          "Security Headers, CORS & Helmet",
          "Secrets & Environment Variable Safety",
          "npm Supply Chain Risks & Auditing",
          "Install Scripts, Lockfiles & Provenance",
          "Running Node.js with Least Privilege",
        ),
      },
    ],
  },
  {
    slug: "testing-code-quality",
    name: "Testing & Code Quality",
    description: "Node.js test tools, practices and code quality.",
    level: "INTERMEDIATE",
    minutes: 20,
    categories: [
      {
        slug: "testing",
        name: "Testing",
        topics: t(
          "node:test Runner",
          "Jest & Vitest for Node.js",
          "Mocking Modules, Timers & Network",
          "Testing Async Code, Streams & Events",
          "API & Integration Testing with Supertest",
          "Testcontainers & Database Tests",
          "Contract Testing with Pact",
          "Coverage & Flaky Tests",
        ),
      },
      {
        slug: "code-quality",
        name: "Code Quality",
        topics: t(
          "ESLint, Prettier & Type Checks",
          "Node.js Project Structure Conventions",
          "Dependency Updates & Renovate",
          "Code Review Checklist for Node.js",
          "CI Pipelines for Node.js Projects",
          "Documentation & JSDoc",
        ),
      },
    ],
  },
  {
    slug: "performance-debugging",
    name: "Performance & Debugging",
    description: "Profiling, memory and diagnosing Node.js problems.",
    level: "ADVANCED",
    minutes: 30,
    categories: [
      {
        slug: "performance",
        name: "Performance",
        topics: t(
          "Measuring Event Loop Lag & Utilisation",
          "CPU Profiling & Flame Graphs",
          "perf_hooks & Timing APIs",
          "JSON & Serialization Performance",
          "Caching Inside a Node.js Process",
          "Startup Time & Cold Starts",
          "Benchmarking Node.js Code",
          "HTTP Throughput & Latency Tuning",
        ),
      },
      {
        slug: "memory-debugging",
        name: "Memory & Debugging",
        topics: t(
          "Common Memory Leak Causes in Node.js",
          "Heap Snapshots & Leak Hunting",
          "GC Tracing & Memory Pressure",
          "Debugging with Inspector & DevTools",
          "Diagnostic Reports & Core Dumps",
          "Diagnosing High CPU in Production",
          "Hanging Processes & Open Handles",
          "Clinic.js & 0x Tooling",
        ),
      },
    ],
  },
  {
    slug: "production-engineering",
    name: "Production Engineering",
    description: "Observing, deploying and running Node.js reliably.",
    level: "ADVANCED",
    minutes: 30,
    categories: [
      {
        slug: "observability",
        name: "Observability",
        topics: t(
          "Structured Logging with Pino",
          "Metrics with prom-client",
          "Distributed Tracing with OpenTelemetry",
          "Health, Liveness & Readiness Endpoints",
          "Error Tracking & Alerting",
        ),
      },
      {
        slug: "deployment",
        name: "Deployment",
        topics: t(
          "Docker Images for Node.js",
          "Node.js on Kubernetes",
          "Serverless Node.js on Lambda",
          "Edge Runtimes vs Node.js",
          "Zero-Downtime Deploys for Node.js",
          "Node.js Version Upgrades in Production",
        ),
      },
      {
        slug: "reliability",
        name: "Reliability",
        topics: t(
          "Timeouts, Retries & Circuit Breakers in Node.js",
          "Crash Handling & Restart Policies",
          "Config & Feature Flags",
          "Load Testing Node.js Services",
          "Incident Debugging for Node.js Services",
        ),
      },
    ],
  },
  {
    slug: "practice",
    name: "Practice",
    description: "Node.js coding, design and production problems.",
    level: "INTERMEDIATE",
    minutes: 30,
    categories: [
      {
        slug: "practice-javascript-async",
        name: "JavaScript & Async Challenges",
        topics: t(
          "Implement Promise.all & Promise.allSettled",
          "Implement Debounce & Throttle",
          "Build an EventEmitter",
          "Promise Pool with Concurrency Limit",
          "Retry with Exponential Backoff & Jitter",
          "Promisify a Callback API",
          "Predict the Output: Event Loop Order",
          "Implement a Promise from Scratch",
          "Async Queue with Cancellation",
        ),
      },
      {
        slug: "practice-core-modules-runtime",
        name: "Core Modules & Runtime Challenges",
        topics: t(
          "Read a Large File Line by Line",
          "Stream a Large CSV into a Database",
          "Custom Transform Stream for Log Parsing",
          "HTTP Server Without a Framework",
          "Move CPU Work to Worker Threads",
          "Backpressure-Aware Data Pipeline",
          "Streaming File Download Server",
          "Build a CLI Tool with Node.js",
          "Compress Files with Streams",
        ),
      },
      {
        slug: "practice-api-integration",
        name: "API & Integration Challenges",
        topics: t(
          "CRUD REST API with Validation",
          "Centralised Error Handling",
          "JWT Auth with Refresh Tokens",
          "File Upload Service Streaming to S3",
          "Webhook Receiver with Signature Check",
          "Idempotent Payment Endpoint",
          "Rate Limiter Middleware",
          "Pagination & Filtering API",
          "WebSocket Chat Server",
        ),
      },
      {
        slug: "practice-architecture-scaling",
        name: "Architecture & Scaling Challenges",
        topics: t(
          "Refactor an Express App into Layers",
          "Build a Mini Express Framework",
          "Plugin-Based Service",
          "Job Queue with Retries Using BullMQ",
          "Scale WebSockets Across Instances",
          "Multi-Tenant API with Per-Tenant Limits",
          "Build a Circuit Breaker",
          "Distributed Cron with Leader Election",
          "Real-Time Notification Service",
        ),
      },
      {
        slug: "practice-debugging-production",
        name: "Debugging & Production Challenges",
        topics: t(
          "Find & Fix a Memory Leak",
          "Diagnose Event Loop Blocking from a Flame Graph",
          "Fix p99 Latency Spikes",
          "Graceful Shutdown for an HTTP Server",
          "Zero-Downtime Deploy of a Node.js Service",
          "Reduce Lambda Cold Start",
          "Debug Unhandled Rejections Crashing Production",
          "Fix a Hanging Process with Open Handles",
          "Migrate a Callback Codebase to Async/Await",
        ),
      },
    ],
  },
];

export const NODEJS_SECTIONS: SectionLayout[] = SECTIONS.map((s) => ({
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
export const NODEJS_TOPICS: Record<string, TopicDef> = Object.fromEntries(
  SECTIONS.flatMap((s) =>
    s.categories.flatMap((c) =>
      c.topics.map(([id, title]) => {
        const slug =
          s.slug === "practice" ? `practice-${slugify(title)}` : NODE_PREFIXED.has(title) ? `node-${slugify(title)}` : undefined;
        return [id, { title, difficulty: s.level, durationMin: s.minutes, ...(slug ? { slug } : {}) }] as const;
      }),
    ),
  ),
);
