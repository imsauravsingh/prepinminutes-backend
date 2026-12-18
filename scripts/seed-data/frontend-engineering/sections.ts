/**
 * Frontend & Web Architecture learning layout: section → category → topics (in learning order).
 * Framework-independent frontend only; JavaScript, TypeScript, React, Next.js, Angular and Vue become their own domains later.
 * Postgres owns this structure (the area's left menu reads it). Neo4j is not involved.
 * Applied with: npx tsx scripts/apply-curriculum-sections.ts --domain frontend-engineering [--apply]
 *
 * Existing topics keep their id (FE01-FE16), so candidate progress and questions stay. Ids starting FEN are new.
 * Split topics (FE03, FE07, FE09) keep their questions on one topic until they are re-mapped.
 */
import type { SectionLayout, TopicDef } from "../system-design/sections";

type Cat = { slug: string; name: string; topics: [id: string, title: string][] };
type Sec = { slug: string; name: string; description: string; level: TopicDef["difficulty"]; minutes: number; categories: Cat[] };

/** JavaScript/TypeScript (FE17-FE22) and framework (FE23-FE34) topics stay in their old categories until those domains exist. */
export const FRONTEND_KEEP_IN_PLACE = Array.from({ length: 18 }, (_, i) => `FE${17 + i}`);

const SECTIONS: Sec[] = [
  {
    slug: "fundamentals",
    name: "Fundamentals",
    description: "Web foundations, HTML and CSS.",
    level: "BEGINNER",
    minutes: 20,
    categories: [
      {
        slug: "web-foundations",
        name: "Web Foundations",
        topics: [
          ["FEN001", "Introduction to Frontend Engineering"],
          ["FEN002", "How the Web Works: URL to Pixels"],
          ["FEN003", "Client-Server Communication"],
          ["FEN004", "HTTP, HTTPS & HTTP Headers"],
          ["FEN005", "Browser APIs & the DOM"],
          ["FEN006", "Web Storage: Cookies, LocalStorage, SessionStorage & IndexedDB"],
        ],
      },
      {
        slug: "html",
        name: "HTML",
        topics: [
          ["FE04", "Semantic HTML5"],
          ["FEN007", "Forms & Native Inputs"],
          ["FEN008", "HTML Document Structure & Metadata"],
          ["FEN009", "Native Interactive Elements"],
          ["FEN010", "Responsive Images & Media"],
        ],
      },
      {
        slug: "css-layout",
        name: "CSS & Layout",
        topics: [
          ["FEN011", "Box Model, Cascade & Specificity"],
          ["FEN012", "CSS Selectors & Inheritance"],
          ["FEN013", "Flexbox"],
          ["FEN014", "CSS Grid"],
          ["FE05", "CSS Positioning & Stacking Contexts"],
          ["FEN015", "Responsive Design & Media Queries"],
          ["FEN016", "Container Queries"],
          ["FEN017", "CSS Variables, Logical Properties & Modern CSS"],
          ["FEN018", "CSS Architecture: BEM, CSS Modules & CSS-in-JS"],
          ["FEN019", "Utility-First CSS & Tailwind CSS"],
          ["FEN020", "Animations & Transitions"],
        ],
      },
    ],
  },
  {
    slug: "browser-internals",
    name: "Browser Internals & Rendering",
    description: "How the browser loads, renders and runs a page.",
    level: "INTERMEDIATE",
    minutes: 25,
    categories: [
      {
        slug: "browser-architecture",
        name: "Browser Architecture",
        topics: [
          ["FEN021", "Browser Architecture, Multi-Process Model & Site Isolation"],
          ["FEN022", "Browser Networking & Resource Loading"],
          ["FEN023", "DOM, CSSOM & Render Tree"],
          ["FEN024", "Browser Storage & Cache Architecture"],
          ["FEN025", "Browser Navigation, History API & Page Lifecycle"],
        ],
      },
      {
        slug: "rendering-pipeline",
        name: "Rendering Pipeline",
        topics: [
          ["FE01", "Browser Rendering Pipeline"],
          ["FE03", "Critical Rendering Path"],
          ["FEN026", "Reflow, Repaint & Compositing"],
          ["FEN027", "GPU Acceleration & Compositor Layers"],
          ["FEN028", "Fonts, Images & Media Rendering"],
          ["FEN029", "Resource Hints: Preload, Prefetch & Preconnect"],
        ],
      },
      {
        slug: "browser-execution",
        name: "Browser Execution & Events",
        topics: [
          ["FE02", "Browser Event Loop, Tasks & Microtasks"],
          ["FEN030", "DOM Events: Bubbling, Capturing & Delegation"],
          ["FEN031", "requestAnimationFrame & requestIdleCallback"],
          ["FEN032", "Intersection, Resize & Mutation Observers"],
          ["FEN033", "Web Workers & Shared Workers"],
          ["FEN034", "Service Workers & Lifecycle"],
          ["FEN035", "Browser Memory Management"],
        ],
      },
    ],
  },
  {
    slug: "frontend-architecture",
    name: "Frontend Architecture",
    description: "Components, state, data, rendering, application architecture and design systems.",
    level: "ADVANCED",
    minutes: 30,
    categories: [
      {
        slug: "component-architecture",
        name: "Component Architecture",
        topics: [
          ["FEN036", "Component Design Principles"],
          ["FEN037", "Component Composition & Reusability"],
          ["FEN038", "Component State & Data Flow"],
          ["FEN039", "Controlled vs Uncontrolled Components"],
          ["FEN040", "Headless Components"],
          ["FEN041", "Web Components & Shadow DOM"],
          ["FEN042", "Component Communication Patterns"],
          ["FEN043", "Component API Design & Extensibility"],
        ],
      },
      {
        slug: "state-management",
        name: "State Management",
        topics: [
          ["FEN044", "Local vs Global State"],
          ["FEN045", "Flux & Unidirectional Data Flow"],
          ["FEN046", "Centralized Store Patterns"],
          ["FEN047", "Server State vs Client State"],
          ["FEN048", "Derived State & State Normalization"],
          ["FEN049", "URL & Form State"],
          ["FEN050", "State Persistence & Synchronization"],
          ["FEN051", "Finite State Machines in Frontend"],
        ],
      },
      {
        slug: "data-fetching",
        name: "Data Fetching & Communication",
        topics: [
          ["FEN052", "REST API Integration"],
          ["FEN053", "GraphQL Client Architecture"],
          ["FEN054", "Data Fetching, Caching & Revalidation"],
          ["FEN055", "Request Deduplication & Cancellation"],
          ["FEN056", "Request Retry, Timeout & Failure Recovery"],
          ["FEN057", "Optimistic Updates"],
          ["FEN058", "Data Loading, Error & Empty States"],
          ["FE10", "WebSockets & Server-Sent Events"],
          ["FEN059", "Cross-Tab Communication & State Synchronization"],
          ["FEN060", "Offline-First Architecture & Data Synchronization"],
          ["FEN061", "Progressive Web Apps (PWA)"],
        ],
      },
      {
        slug: "rendering-strategies",
        name: "Rendering Strategies",
        topics: [
          ["FEN062", "Client-Side Rendering (CSR)"],
          ["FEN063", "Server-Side Rendering (SSR)"],
          ["FEN064", "Static Site Generation (SSG)"],
          ["FEN065", "Incremental Static Regeneration (ISR)"],
          ["FEN066", "Hydration & Partial Hydration"],
          ["FEN067", "Islands Architecture"],
          ["FEN068", "Streaming Rendering"],
          ["FEN069", "Edge Rendering"],
          ["FEN070", "Rendering Strategy Selection & Trade-offs"],
        ],
      },
      {
        slug: "application-architecture",
        name: "Application Architecture",
        topics: [
          ["FEN071", "Frontend Architectural Patterns: MVC, MVP & MVVM"],
          ["FEN072", "Feature-Based & Domain-Based Architecture"],
          ["FEN073", "Routing & Navigation Architecture"],
          ["FEN074", "Module Boundaries & Dependency Inversion"],
          ["FEN075", "Micro-Frontend Architecture"],
          ["FEN076", "Module Federation"],
          ["FEN077", "Monorepos & Shared Packages"],
          ["FEN078", "Backend-for-Frontend (BFF) Integration"],
          ["FEN079", "Feature Flags & Runtime Configuration"],
          ["FEN080", "Multi-Tenant & White-Label Frontend Architecture"],
          ["FEN081", "Frontend Architecture Trade-offs"],
        ],
      },
      {
        slug: "design-systems",
        name: "Design Systems",
        topics: [
          ["FEN082", "Design System Architecture"],
          ["FEN083", "Design Tokens & Theming"],
          ["FEN084", "Component Library Architecture"],
          ["FEN085", "Component Documentation & Storybook"],
          ["FEN086", "Component Versioning & Distribution"],
          ["FEN087", "Design System Governance & Adoption"],
        ],
      },
    ],
  },
  {
    slug: "web-performance",
    name: "Web Performance",
    description: "Measuring and improving loading and runtime performance.",
    level: "ADVANCED",
    minutes: 25,
    categories: [
      {
        slug: "performance-fundamentals",
        name: "Performance Fundamentals",
        topics: [
          ["FE06", "Core Web Vitals: LCP, INP & CLS"],
          ["FEN088", "Performance Metrics: TTFB, FCP & TBT"],
          ["FEN089", "Performance Budgets"],
          ["FEN090", "Lighthouse & WebPageTest"],
          ["FEN091", "Field vs Lab Measurement: RUM & Synthetic"],
        ],
      },
      {
        slug: "loading-optimization",
        name: "Loading & Network Optimization",
        topics: [
          ["FEN092", "HTTP Caching & Cache-Control"],
          ["FEN093", "CDN Integration & Static Asset Delivery"],
          ["FE07", "Code Splitting & Dynamic Imports"],
          ["FEN094", "Tree-Shaking & Dead Code Elimination"],
          ["FEN095", "Lazy Loading & Prefetching"],
          ["FEN096", "Image Optimization & Responsive Images"],
          ["FEN097", "Font Loading & Optimization"],
          ["FEN098", "Compression & Asset Optimization"],
          ["FEN099", "Third-Party Script Optimization"],
        ],
      },
      {
        slug: "runtime-performance",
        name: "Runtime Performance",
        topics: [
          ["FEN100", "Long Tasks & Main Thread Optimization"],
          ["FEN101", "Layout Thrashing & Forced Synchronous Layout"],
          ["FEN102", "Debouncing & Throttling"],
          ["FEN103", "List Virtualization & Windowing"],
          ["FEN104", "Rendering & DOM Optimization"],
          ["FEN105", "Memoization & Computation Caching"],
          ["FE08", "Memory Leaks & Detached DOM"],
          ["FEN106", "Web Workers for CPU-Intensive Tasks"],
          ["FEN107", "Browser Performance Profiling"],
        ],
      },
    ],
  },
  {
    slug: "accessibility",
    name: "Accessibility & Web Standards",
    description: "Accessible, inclusive interfaces and how to test them.",
    level: "INTERMEDIATE",
    minutes: 20,
    categories: [
      {
        slug: "a11y-fundamentals",
        name: "Accessibility Fundamentals",
        topics: [
          ["FEN108", "Web Accessibility & WCAG"],
          ["FEN109", "Semantic HTML & Accessibility Tree"],
          ["FEN110", "WAI-ARIA Roles, States & Properties"],
          ["FEN111", "Accessible Names & Descriptions"],
        ],
      },
      {
        slug: "accessible-interaction",
        name: "Accessible Interaction",
        topics: [
          ["FEN112", "Keyboard Navigation & Focus Management"],
          ["FEN113", "Screen Reader Compatibility"],
          ["FEN114", "Accessible Forms & Error Messages"],
          ["FEN115", "Accessible Modals, Menus & Dynamic Components"],
          ["FEN116", "Live Regions & Dynamic Content Announcements"],
        ],
      },
      {
        slug: "inclusive-design",
        name: "Inclusive Design",
        topics: [
          ["FEN117", "Color Contrast & High Contrast Modes"],
          ["FEN118", "Text Scaling, Zoom & Reflow"],
          ["FEN119", "Reduced Motion & Animation Accessibility"],
          ["FE14", "Accessible Design Systems"],
        ],
      },
      {
        slug: "a11y-testing",
        name: "Accessibility Testing",
        topics: [
          ["FEN120", "Automated Accessibility Testing"],
          ["FEN121", "Manual Accessibility & Screen Reader Testing"],
          ["FEN122", "Accessibility Audits & Remediation"],
        ],
      },
    ],
  },
  {
    slug: "frontend-security",
    name: "Frontend Security",
    description: "Browser security, authentication and application security.",
    level: "INTERMEDIATE",
    minutes: 25,
    categories: [
      {
        slug: "browser-security",
        name: "Browser Security",
        topics: [
          ["FEN123", "Same-Origin Policy"],
          ["FEN124", "Cross-Origin Resource Sharing (CORS)"],
          ["FEN125", "Content Security Policy (CSP)"],
          ["FE09", "Cross-Site Scripting (XSS), DOM-Based XSS & Trusted Types"],
          ["FEN126", "Cross-Site Request Forgery (CSRF)"],
          ["FEN127", "Clickjacking & iframe Sandboxing"],
          ["FEN128", "Secure Contexts & Browser Permissions"],
        ],
      },
      {
        slug: "auth-data-protection",
        name: "Authentication & Data Protection",
        topics: [
          ["FEN129", "Frontend Authentication Architecture"],
          ["FEN130", "Token Storage & Secure Cookies"],
          ["FEN131", "OAuth 2.0, OIDC & PKCE"],
          ["FEN132", "Session Management & Token Refresh"],
          ["FEN133", "Protected Routes & Authorization Boundaries"],
          ["FEN134", "Sensitive Data Handling & Browser Storage Security"],
        ],
      },
      {
        slug: "application-security",
        name: "Application Security",
        topics: [
          ["FEN135", "Third-Party Script Security"],
          ["FEN136", "Frontend Dependency & Supply Chain Security"],
          ["FEN137", "Subresource Integrity (SRI)"],
          ["FEN138", "Secure Client-Side Input Handling"],
          ["FEN139", "Secure Cross-Origin Communication (postMessage)"],
          ["FEN140", "Privacy, Consent Management & Tracking"],
        ],
      },
    ],
  },
  {
    slug: "production",
    name: "Production Engineering",
    description: "Build tooling, forms, testing, observability, delivery and i18n.",
    level: "ADVANCED",
    minutes: 25,
    categories: [
      {
        slug: "build-tooling",
        name: "Build Tooling & Package Management",
        topics: [
          ["FEN141", "Bundlers: Webpack, Vite, Rollup & esbuild"],
          ["FEN142", "Transpilation: Babel & SWC"],
          ["FEN143", "Package Management: npm, Yarn & pnpm"],
          ["FEN144", "Dependency Resolution & Lockfiles"],
          ["FEN145", "Source Maps & Minification"],
          ["FEN146", "Bundle Analysis & Optimization"],
          ["FEN147", "Polyfills & Build-Time Browser Targets"],
        ],
      },
      {
        slug: "forms-ux",
        name: "Forms & User Experience",
        topics: [
          ["FE15", "Enterprise Forms & Schema Validation"],
          ["FEN148", "Dynamic & Multi-Step Forms"],
          ["FEN149", "Form State & Error Handling"],
          ["FEN150", "Skeletons, Spinners & Feedback UX"],
        ],
      },
      {
        slug: "testing",
        name: "Testing & Code Quality",
        topics: [
          ["FE16", "Frontend Testing Strategy"],
          ["FEN151", "Frontend Unit Testing"],
          ["FEN152", "Component Testing"],
          ["FEN153", "Frontend Integration Testing"],
          ["FEN154", "End-to-End Testing: Playwright & Cypress"],
          ["FEN155", "Visual Regression & Cross-Browser Testing"],
          ["FEN156", "API Mocking: MSW"],
          ["FEN157", "Frontend Contract Testing"],
          ["FEN158", "Static Analysis, Linting & Code Quality"],
        ],
      },
      {
        slug: "observability",
        name: "Observability & Reliability",
        topics: [
          ["FEN159", "Frontend Error Monitoring"],
          ["FEN160", "Client-Side Logging & Telemetry"],
          ["FEN161", "Distributed Tracing from Frontend"],
          ["FEN162", "Production Performance Monitoring & Alerts"],
          ["FEN163", "Error Boundaries, Recovery & Graceful Degradation"],
          ["FEN164", "Production Debugging"],
        ],
      },
      {
        slug: "delivery",
        name: "Delivery & Operational Readiness",
        topics: [
          ["FEN165", "Frontend CI/CD"],
          ["FEN166", "Static Asset Deployment & CDN Configuration"],
          ["FEN167", "Environment Configuration & Preview Deployments"],
          ["FEN168", "Cache Busting & Application Versioning"],
          ["FEN169", "Release Strategies, A/B Testing & Progressive Rollouts"],
          ["FEN170", "Runtime Browser Compatibility & Progressive Enhancement"],
        ],
      },
      {
        slug: "i18n-seo",
        name: "Internationalization & Discoverability",
        topics: [
          ["FEN171", "Internationalization (i18n) & Localization"],
          ["FEN172", "RTL Layout & Locale-Aware Formatting"],
          ["FEN173", "Technical SEO"],
          ["FEN174", "Metadata, Structured Data & Social Previews"],
          ["FEN175", "SEO for Client-Side & Server-Rendered Applications"],
        ],
      },
    ],
  },
  {
    slug: "practice",
    name: "Practice",
    description: "Machine coding and frontend system design, easy to hard.",
    level: "INTERMEDIATE",
    minutes: 45,
    categories: [
      {
        slug: "easy",
        name: "Easy",
        topics: [
          ["FEN176", "Todo App"],
          ["FEN177", "Accordion"],
          ["FEN178", "Tabs"],
          ["FEN179", "Modal Dialog"],
          ["FEN180", "Star Rating"],
          ["FEN181", "Progress Bar"],
          ["FEN182", "Toast Notifications"],
          ["FEN183", "Debounce & Throttle"],
          ["FEN184", "Image Carousel"],
          ["FEN185", "Pagination Component"],
          ["FEN186", "Tooltip & Popover"],
          ["FEN187", "Accessible Dropdown Menu"],
        ],
      },
      {
        slug: "medium",
        name: "Medium",
        topics: [
          ["FE12", "Autocomplete / Typeahead"],
          ["FE13", "Infinite Scroll"],
          ["FEN188", "Nested Comments"],
          ["FEN189", "File Explorer Tree"],
          ["FEN190", "Multi-Step Form with Validation"],
          ["FEN191", "Data Table with Sorting & Filtering"],
          ["FEN192", "Drag & Drop List"],
          ["FEN193", "Kanban Board"],
          ["FEN194", "Date Picker"],
          ["FE11", "Virtualized List"],
          ["FEN195", "Shopping Cart"],
          ["FEN196", "Image Upload with Preview & Progress"],
          ["FEN197", "Accessible Combobox"],
          ["FEN198", "Dynamic Form Builder"],
          ["FEN199", "Interactive Calendar"],
        ],
      },
      {
        slug: "hard",
        name: "Hard",
        topics: [
          ["FEN200", "Spreadsheet / Excel Grid"],
          ["FEN201", "Real-Time Chat UI"],
          ["FEN202", "Collaborative Text Editor"],
          ["FEN203", "Design a News Feed"],
          ["FEN204", "Design a Photo Gallery (Pinterest)"],
          ["FEN205", "Design an E-commerce Product Page"],
          ["FEN206", "Design a Video Player"],
          ["FEN207", "Design an Analytics Dashboard"],
          ["FEN208", "Design a Component Library"],
          ["FEN209", "Design a Micro-Frontend Platform"],
          ["FEN210", "Design an Offline-First Web Application"],
          ["FEN211", "Design a Large-Scale Search Interface"],
          ["FEN212", "Design a Multi-Tenant SaaS Frontend"],
          ["FEN213", "Design a Visual Page Builder"],
          ["FEN214", "Design a Real-Time Trading Dashboard"],
        ],
      },
    ],
  },
];

export const FRONTEND_ENGINEERING_SECTIONS: SectionLayout[] = SECTIONS.map((s) => ({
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
export const FRONTEND_ENGINEERING_TOPICS: Record<string, TopicDef> = Object.fromEntries(
  SECTIONS.flatMap((s) =>
    s.categories.flatMap((c) =>
      c.topics.map(([id, title]) => [id, { title, difficulty: s.level, durationMin: s.minutes }] as const),
    ),
  ),
);
