/**
 * Low-Level Design learning layout: section → category → topics (in learning order).
 * Postgres owns this structure (the area's left menu reads it). Neo4j is not involved.
 * Applied with: npx tsx scripts/apply-curriculum-sections.ts --domain low-level-design [--apply]
 *
 * Existing topics keep their id (LLDP / LLDC / LLDS), so candidate progress and questions stay;
 * their title is updated to the name below. Ids starting LLDN are new topics (no questions yet).
 * Old SOLID/pattern/concurrency topics were split; each old id sits on one new topic until its questions are re-mapped.
 */
import type { SectionLayout, TopicDef } from "../system-design/sections";

type Cat = { slug: string; name: string; topics: [id: string, title: string][] };
type Sec = { slug: string; name: string; description: string; level: TopicDef["difficulty"]; minutes: number; categories: Cat[] };

const SECTIONS: Sec[] = [
  {
    slug: "fundamentals",
    name: "Fundamentals",
    description: "OOP, SOLID, object modelling and clean code.",
    level: "BEGINNER",
    minutes: 20,
    categories: [
      {
        slug: "getting-started",
        name: "Getting Started",
        topics: [
          ["LLDN012", "Introduction to Low-Level Design"],
          ["LLDN001", "How to Approach LLD & Machine Coding Interviews"],
          ["LLDN002", "UML & Class Diagrams"],
          ["LLDN013", "Sequence, State & Activity Diagrams"],
        ],
      },
      {
        slug: "oop-solid",
        name: "OOP & SOLID",
        topics: [
          ["LLDP01", "OOP Pillars"],
          ["LLDP04", "Single Responsibility Principle (SRP)"],
          ["LLDN014", "Open/Closed Principle (OCP)"],
          ["LLDP05", "Liskov Substitution Principle (LSP)"],
          ["LLDN015", "Interface Segregation Principle (ISP)"],
          ["LLDP06", "Dependency Inversion Principle (DIP)"],
        ],
      },
      {
        slug: "object-modelling",
        name: "Object Modelling",
        topics: [
          ["LLDP03", "Object-Oriented Analysis & Design (OOAD)"],
          ["LLDN016", "Object Relationships — Association, Aggregation, Composition & Dependency"],
          ["LLDN017", "Composition vs Inheritance & Delegation"],
        ],
      },
      {
        slug: "clean-code",
        name: "Clean Code",
        topics: [
          ["LLDP02", "Clean Code & Code Smells"],
          ["LLDN018", "DRY, KISS, YAGNI, Coupling & Cohesion"],
        ],
      },
    ],
  },
  {
    slug: "design-patterns",
    name: "Design Patterns",
    description: "All 23 GoF patterns plus architectural and enterprise patterns.",
    level: "INTERMEDIATE",
    minutes: 25,
    categories: [
      {
        slug: "creational-patterns",
        name: "Creational Patterns",
        topics: [
          ["LLDC01", "Singleton Pattern"],
          ["LLDN019", "Factory Method Pattern"],
          ["LLDN020", "Abstract Factory Pattern"],
          ["LLDN021", "Builder Pattern"],
          ["LLDN022", "Prototype Pattern"],
        ],
      },
      {
        slug: "structural-patterns",
        name: "Structural Patterns",
        topics: [
          ["LLDC02", "Adapter Pattern"],
          ["LLDN023", "Bridge Pattern"],
          ["LLDN024", "Composite Pattern"],
          ["LLDN025", "Decorator Pattern"],
          ["LLDN026", "Facade Pattern"],
          ["LLDN027", "Flyweight Pattern"],
          ["LLDN028", "Proxy Pattern"],
        ],
      },
      {
        slug: "behavioral-patterns",
        name: "Behavioral Patterns",
        topics: [
          ["LLDN029", "Chain of Responsibility Pattern"],
          ["LLDN030", "Command Pattern"],
          ["LLDN031", "Interpreter Pattern"],
          ["LLDN032", "Iterator Pattern"],
          ["LLDN033", "Mediator Pattern"],
          ["LLDN034", "Memento Pattern"],
          ["LLDC03", "Observer Pattern"],
          ["LLDC04", "State Pattern"],
          ["LLDN035", "Strategy Pattern"],
          ["LLDN036", "Template Method Pattern"],
          ["LLDN037", "Visitor Pattern"],
        ],
      },
      {
        slug: "architectural-patterns",
        name: "Architectural Patterns",
        topics: [
          ["LLDN038", "Layered Architecture"],
          ["LLDN039", "Model-View-Controller (MVC)"],
          ["LLDN040", "Model-View-Presenter (MVP)"],
          ["LLDN041", "Model-View-ViewModel (MVVM)"],
          ["LLDC05", "Clean Architecture"],
          ["LLDN042", "Hexagonal Architecture (Ports & Adapters)"],
          ["LLDN043", "Onion Architecture"],
        ],
      },
      {
        slug: "enterprise-patterns",
        name: "Enterprise Application Patterns",
        topics: [
          ["LLDN044", "Repository Pattern"],
          ["LLDN045", "Data Access Object (DAO) Pattern"],
          ["LLDN046", "Unit of Work Pattern"],
          ["LLDN047", "Data Transfer Object (DTO) Pattern"],
          ["LLDN048", "Service Layer Pattern"],
          ["LLDN049", "Specification Pattern"],
          ["LLDN050", "Domain Model Pattern"],
          ["LLDN051", "Dependency Injection & Inversion of Control (IoC)"],
        ],
      },
    ],
  },
  {
    slug: "advanced-concepts",
    name: "Advanced Concepts",
    description: "Concurrency, domain modelling, contracts, resilience and design quality.",
    level: "ADVANCED",
    minutes: 30,
    categories: [
      {
        slug: "concurrency",
        name: "Concurrency & Thread Safety",
        topics: [
          ["LLDN052", "Concurrency, Parallelism & Asynchronous Programming"],
          ["LLDP07", "Race Conditions & Thread Safety"],
          ["LLDN053", "Synchronization, Mutex & Semaphore"],
          ["LLDN054", "Atomic Operations & Memory Visibility"],
          ["LLDN055", "Deadlocks, Starvation & Livelocks"],
          ["LLDN003", "Producer-Consumer & Blocking Queue"],
          ["LLDN056", "Thread Pools, Executors & Task Scheduling"],
          ["LLDN057", "Concurrent Collections & Lock-Free Programming"],
        ],
      },
      {
        slug: "domain-modelling",
        name: "Domain Modelling & Business Logic",
        topics: [
          ["LLDN058", "Domain-Driven Design (DDD) Fundamentals"],
          ["LLDN059", "Entities, Value Objects & Aggregates"],
          ["LLDN060", "Domain Services & Domain Events"],
          ["LLDN061", "State Machines & Workflow Modelling"],
          ["LLDN062", "Business Rules, Invariants & Validation"],
        ],
      },
      {
        slug: "interface-design",
        name: "Interface & Contract Design",
        topics: [
          ["LLDN063", "Interface Design & Contract-Based Programming"],
          ["LLDN064", "API & Method Signature Design"],
          ["LLDN065", "Immutability & Mutable State Management"],
          ["LLDN066", "Backward Compatibility & Interface Evolution"],
        ],
      },
      {
        slug: "component-communication",
        name: "Component Communication",
        topics: [
          ["LLDN067", "Synchronous vs Asynchronous Communication"],
          ["LLDN068", "Event-Driven Programming & Event Dispatching"],
          ["LLDN069", "Callbacks, Futures & Promises"],
          ["LLDN070", "Command & Event Handling"],
        ],
      },
      {
        slug: "data-resources",
        name: "Data & Resource Management",
        topics: [
          ["LLDN071", "Object Lifecycle & Resource Management"],
          ["LLDN072", "Object Pooling & Resource Pooling"],
          ["LLDN073", "Serialization & Deserialization"],
          ["LLDN074", "Transaction Management & Data Consistency"],
          ["LLDN075", "In-Memory Data Structures & Caching Strategies"],
        ],
      },
      {
        slug: "error-handling",
        name: "Error Handling & Resilience",
        topics: [
          ["LLDN076", "Exception Handling & Error Modelling"],
          ["LLDN077", "Retry, Backoff & Timeout Handling"],
          ["LLDN078", "Idempotency & Duplicate Operation Handling"],
          ["LLDN079", "Fail-Fast, Graceful Degradation & Fault Isolation"],
        ],
      },
      {
        slug: "design-quality",
        name: "Software Design & Quality",
        topics: [
          ["LLDN080", "Extensibility & Maintainability"],
          ["LLDN081", "Testable Design & Test Doubles"],
          ["LLDN082", "Unit Testing & Integration Testing Strategies"],
          ["LLDN083", "Refactoring Techniques"],
          ["LLDN084", "Defensive Programming & Secure Coding"],
          ["LLDN085", "Design Trade-offs & Overengineering"],
        ],
      },
    ],
  },
  {
    slug: "practice",
    name: "Practice",
    description: "Machine coding problems, easy to hard.",
    level: "INTERMEDIATE",
    minutes: 45,
    categories: [
      {
        slug: "easy",
        name: "Easy",
        topics: [
          ["LLDN004", "Design Tic-Tac-Toe"],
          ["LLDS08", "Design Snake & Ladder"],
          ["LLDN005", "Design a Logger"],
          ["LLDS03", "Design a Vending Machine"],
          ["LLDN009", "Design a Library Management System"],
          ["LLDS11", "Design a Meeting Room Scheduler"],
          ["LLDS07", "Design Blackjack / Card Game"],
        ],
      },
      {
        slug: "medium",
        name: "Medium",
        topics: [
          ["LLDS01", "Design a Parking Lot"],
          ["LLDS02", "Design an Elevator System"],
          ["LLDS04", "Design an ATM"],
          ["LLDC06", "Design an LRU / LFU Cache"],
          ["LLDN006", "Design a Key-Value Store with TTL"],
          ["LLDC07", "Design a Rate Limiter"],
          ["LLDS10", "Design Splitwise"],
          ["LLDS15", "Design a Shopping Cart & Checkout System"],
          ["LLDS13", "Design a Hotel Reservation System"],
          ["LLDS12", "Design a Car Rental System"],
          ["LLDN010", "Design a Notification Service"],
          ["LLDS20", "Design a Restaurant & Kitchen Order Ticket (KOT) System"],
          ["LLDS05", "Design a Smart Locker"],
          ["LLDS17", "Design a Q&A Platform (StackOverflow)"],
          ["LLDS19", "Design a Live Scoreboard"],
        ],
      },
      {
        slug: "hard",
        name: "Hard",
        topics: [
          ["LLDS06", "Design Chess"],
          ["LLDC08", "Design a Pub-Sub Message Broker"],
          ["LLDS09", "Design a Movie Ticket Booking System (BookMyShow)"],
          ["LLDN007", "Design a Digital Wallet (Paytm/PhonePe)"],
          ["LLDS14", "Design a Stock Brokerage System"],
          ["LLDS16", "Design a Food Delivery System (Swiggy/Zomato)"],
          ["LLDN008", "Design a Cab Booking System (Uber/Ola)"],
          ["LLDN011", "Design a Task Scheduler"],
          ["LLDS18", "Design a Social Feed"],
        ],
      },
    ],
  },
];

export const LOW_LEVEL_DESIGN_SECTIONS: SectionLayout[] = SECTIONS.map((s) => ({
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
export const LOW_LEVEL_DESIGN_TOPICS: Record<string, TopicDef> = Object.fromEntries(
  SECTIONS.flatMap((s) =>
    s.categories.flatMap((c) =>
      c.topics.map(([id, title]) => [id, { title, difficulty: s.level, durationMin: s.minutes }] as const),
    ),
  ),
);
