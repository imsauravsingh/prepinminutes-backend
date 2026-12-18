/**
 * Apply a domain's section layout to Postgres.
 *
 *   npx tsx scripts/apply-curriculum-sections.ts [--domain <slug>]           # dry run: prints the plan, changes nothing
 *   npx tsx scripts/apply-curriculum-sections.ts [--domain <slug>] --apply   # writes, in one transaction
 *
 * --domain defaults to system-design.
 *
 * Creates/updates sections and categories, moves existing topics to their new category and sets
 * their order. Topic ids never change, so candidate progress is untouched. Old categories are left
 * in place (emptied); nothing is deleted. Safe to run more than once.
 *
 * A layout can also pass topic definitions: existing topics get that title, and listed ids that do
 * not exist yet are created (priority P1, no questions).
 */
import "dotenv/config";
import { getDb } from "../src/server/db/client";
import {
  SYSTEM_DESIGN_HIDDEN,
  SYSTEM_DESIGN_SECTIONS,
  SYSTEM_DESIGN_TOPICS,
  type SectionLayout,
  type TopicDef,
} from "./seed-data/system-design/sections";
import { AI_SYSTEM_DESIGN_SECTIONS, AI_SYSTEM_DESIGN_TOPICS } from "./seed-data/ai-system-design/sections";
import { DSA_PROBLEMS, DSA_SECTIONS, DSA_TOPICS, type ProblemDef } from "./seed-data/dsa/sections";
import { LOW_LEVEL_DESIGN_SECTIONS, LOW_LEVEL_DESIGN_TOPICS } from "./seed-data/low-level-design/sections";
import {
  FRONTEND_ENGINEERING_SECTIONS,
  FRONTEND_ENGINEERING_TOPICS,
  FRONTEND_KEEP_IN_PLACE,
} from "./seed-data/frontend-engineering/sections";
import {
  BACKEND_ENGINEERING_SECTIONS,
  BACKEND_ENGINEERING_TOPICS,
  BACKEND_KEEP_IN_PLACE,
} from "./seed-data/backend-engineering/sections";
import { CLOUD_DEVOPS_KEEP_IN_PLACE, CLOUD_DEVOPS_SECTIONS, CLOUD_DEVOPS_TOPICS } from "./seed-data/cloud-devops/sections";
import { BEHAVIORAL_LEADERSHIP_SECTIONS, BEHAVIORAL_LEADERSHIP_TOPICS } from "./seed-data/behavioral-leadership/sections";
import { DATABASES_SECTIONS, DATABASES_TOPICS } from "./seed-data/databases/sections";
import { NODEJS_SECTIONS, NODEJS_TOPICS } from "./seed-data/nodejs/sections";
import { JAVA_SECTIONS, JAVA_TOPICS } from "./seed-data/java/sections";
import { PYTHON_SECTIONS, PYTHON_TOPICS } from "./seed-data/python/sections";
import { GO_SECTIONS, GO_TOPICS } from "./seed-data/go/sections";
import { PHP_SECTIONS, PHP_TOPICS } from "./seed-data/php/sections";
import { CSHARP_SECTIONS, CSHARP_TOPICS } from "./seed-data/csharp/sections";
import { JAVASCRIPT_SECTIONS, JAVASCRIPT_TOPICS } from "./seed-data/javascript/sections";
import { TYPESCRIPT_SECTIONS, TYPESCRIPT_TOPICS } from "./seed-data/typescript/sections";
import { REACT_SECTIONS, REACT_TOPICS } from "./seed-data/react/sections";
import { NEXTJS_SECTIONS, NEXTJS_TOPICS } from "./seed-data/nextjs/sections";
import { ANGULAR_SECTIONS, ANGULAR_TOPICS } from "./seed-data/angular/sections";
import { VUE_SECTIONS, VUE_TOPICS } from "./seed-data/vue/sections";

const LAYOUTS: Record<
  string,
  {
    sections: SectionLayout[];
    topics?: Record<string, TopicDef>;
    problems?: Record<string, ProblemDef[]>;
    keepInPlace?: string[];
    /** Existing topics taken out of the menu: moved to a category outside every section. Nothing is deleted. */
    hidden?: string[];
    /** Name and description used to create the domain when it does not exist yet. */
    newDomain?: { name: string; description: string };
  }
> = {
  "system-design": { sections: SYSTEM_DESIGN_SECTIONS, topics: SYSTEM_DESIGN_TOPICS, hidden: SYSTEM_DESIGN_HIDDEN },
  "ai-system-design": { sections: AI_SYSTEM_DESIGN_SECTIONS, topics: AI_SYSTEM_DESIGN_TOPICS },
  dsa: { sections: DSA_SECTIONS, topics: DSA_TOPICS, problems: DSA_PROBLEMS },
  "low-level-design": { sections: LOW_LEVEL_DESIGN_SECTIONS, topics: LOW_LEVEL_DESIGN_TOPICS },
  "backend-engineering": {
    sections: BACKEND_ENGINEERING_SECTIONS,
    topics: BACKEND_ENGINEERING_TOPICS,
    keepInPlace: BACKEND_KEEP_IN_PLACE,
  },
  "frontend-engineering": {
    sections: FRONTEND_ENGINEERING_SECTIONS,
    topics: FRONTEND_ENGINEERING_TOPICS,
    keepInPlace: FRONTEND_KEEP_IN_PLACE,
  },
  "cloud-devops": { sections: CLOUD_DEVOPS_SECTIONS, topics: CLOUD_DEVOPS_TOPICS, keepInPlace: CLOUD_DEVOPS_KEEP_IN_PLACE },
  "behavioral-leadership": { sections: BEHAVIORAL_LEADERSHIP_SECTIONS, topics: BEHAVIORAL_LEADERSHIP_TOPICS },
  databases: {
    sections: DATABASES_SECTIONS,
    topics: DATABASES_TOPICS,
    newDomain: {
      name: "Databases",
      description:
        "SQL, schema design, transactions, indexing, NoSQL, caching, replication, sharding and running databases in production.",
    },
  },
  nodejs: {
    sections: NODEJS_SECTIONS,
    topics: NODEJS_TOPICS,
    newDomain: {
      name: "Node.js",
      description:
        "Node.js runtime, async programming, streams, frameworks, architecture, security, performance and running Node.js in production.",
    },
  },
  java: {
    sections: JAVA_SECTIONS,
    topics: JAVA_TOPICS,
    newDomain: {
      name: "Java",
      description:
        "Core Java, collections, JVM internals, concurrency, Spring Boot, persistence, architecture, security, performance and running Java in production.",
    },
  },
  python: {
    sections: PYTHON_SECTIONS,
    topics: PYTHON_TOPICS,
    newDomain: {
      name: "Python",
      description:
        "Core Python, typing, CPython internals, asyncio and concurrency, Django and FastAPI, data access, architecture, security, performance and running Python in production.",
    },
  },
  go: {
    sections: GO_SECTIONS,
    topics: GO_TOPICS,
    newDomain: {
      name: "Go",
      description:
        "Core Go, generics, runtime internals, goroutines and channels, net/http and gRPC, data access, architecture, security, performance and running Go in production.",
    },
  },
  php: {
    sections: PHP_SECTIONS,
    topics: PHP_TOPICS,
    newDomain: {
      name: "PHP",
      description:
        "Core PHP and OOP, engine internals, PHP-FPM and OPcache, Laravel and Symfony, queues, data access, architecture, security, performance and running PHP in production.",
    },
  },
  csharp: {
    sections: CSHARP_SECTIONS,
    topics: CSHARP_TOPICS,
    newDomain: {
      name: "C# & .NET",
      description:
        "Core C#, generics and LINQ, CLR and GC internals, async/await, ASP.NET Core, EF Core, architecture, security, performance and running .NET in production.",
    },
  },
  javascript: {
    sections: JAVASCRIPT_SECTIONS,
    topics: JAVASCRIPT_TOPICS,
    newDomain: {
      name: "JavaScript",
      description:
        "Core JavaScript, the event loop and async, engine internals, the DOM and browser APIs, rendering, frameworks, Node.js, tooling, security, testing, performance and production.",
    },
  },
  typescript: {
    sections: TYPESCRIPT_SECTIONS,
    topics: TYPESCRIPT_TOPICS,
    newDomain: {
      name: "TypeScript",
      description:
        "TypeScript's type system, generics, advanced and type-level types, declaration files, runtime validation, typing frontend and server code, architecture, compiler performance and debugging.",
    },
  },
  react: {
    sections: REACT_SECTIONS,
    topics: REACT_TOPICS,
    newDomain: {
      name: "React",
      description:
        "React fundamentals, hooks, rendering internals, component patterns, state management, data and forms, Server Components, styling, performance, testing, security and architecture.",
    },
  },
  nextjs: {
    sections: NEXTJS_SECTIONS,
    topics: NEXTJS_TOPICS,
    newDomain: {
      name: "Next.js",
      description:
        "Next.js App Router, Server and Client Components, data fetching and caching, Server Actions, APIs, auth and security, SEO, performance, deployment and architecture.",
    },
  },
  angular: {
    sections: ANGULAR_SECTIONS,
    topics: ANGULAR_TOPICS,
    newDomain: {
      name: "Angular",
      description:
        "Angular components and templates, dependency injection, signals and change detection, RxJS, routing, forms, HTTP and state, SSR, performance, testing, security and architecture.",
    },
  },
  vue: {
    sections: VUE_SECTIONS,
    topics: VUE_TOPICS,
    newDomain: {
      name: "Vue",
      description:
        "Vue fundamentals, reactivity, components, composables, rendering internals, routing, Pinia, forms and data, Nuxt, styling, performance, testing and architecture.",
    },
  },
};

const slugify = (title: string) =>
  title
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
const domainArg = process.argv.indexOf("--domain");
const DOMAIN_SLUG = domainArg > -1 ? process.argv[domainArg + 1] : "system-design";
const HIDDEN_CATEGORY = "hidden-topics";
const STEP = 10; // gaps so later topics can slot in between

async function main() {
  const apply = process.argv.includes("--apply");
  const LAYOUT = LAYOUTS[DOMAIN_SLUG]?.sections;
  const DEFS = LAYOUTS[DOMAIN_SLUG]?.topics ?? {};
  const PROBLEMS = LAYOUTS[DOMAIN_SLUG]?.problems;
  // Existing topics deliberately left in their current category (e.g. waiting for another domain).
  const KEEP = new Set(LAYOUTS[DOMAIN_SLUG]?.keepInPlace ?? []);
  const HIDDEN = LAYOUTS[DOMAIN_SLUG]?.hidden ?? [];
  if (!LAYOUT) throw new Error(`No layout for "${DOMAIN_SLUG}". Known: ${Object.keys(LAYOUTS).join(", ")}`);
  const db = getDb();

  let domain = await db.curriculumDomain.findUnique({ where: { slug: DOMAIN_SLUG } });
  const NEW_DOMAIN = LAYOUTS[DOMAIN_SLUG]?.newDomain;
  if (!domain && !NEW_DOMAIN) throw new Error(`Domain ${DOMAIN_SLUG} not found`);
  if (!domain) {
    console.log(`Domain ${DOMAIN_SLUG} does not exist yet: ${apply ? "creating" : "would create"} "${NEW_DOMAIN!.name}"`);
    domain = apply
      ? await db.curriculumDomain.create({ data: { slug: DOMAIN_SLUG, ...NEW_DOMAIN! } })
      : { id: "(new)", slug: DOMAIN_SLUG, ...NEW_DOMAIN!, createdAt: new Date() };
  }

  const topics = await db.curriculumTopic.findMany({
    where: { domainId: domain.id },
    select: { id: true, topicId: true, title: true, categoryId: true },
  });
  const byTopicId = new Map(topics.map((t) => [t.topicId, t]));

  // Every existing topic must be placed exactly once, and every listed id must exist.
  const listed = LAYOUT.flatMap((s) => s.categories.flatMap((c) => c.topicIds));
  const dupes = listed.filter((id, i) => listed.indexOf(id) !== i);
  const toCreate = listed.filter((id) => !byTopicId.has(id) && DEFS[id]);
  const unknown = listed.filter((id) => !byTopicId.has(id) && !DEFS[id]);
  const unplaced = topics
    .filter((t) => !listed.includes(t.topicId) && !KEEP.has(t.topicId) && !HIDDEN.includes(t.topicId))
    .map((t) => t.topicId);
  const badHidden = HIDDEN.filter((id) => !byTopicId.has(id) || listed.includes(id));
  if (dupes.length || unknown.length || unplaced.length || badHidden.length) {
    throw new Error(`Layout mismatch. duplicates=${dupes} unknown=${unknown} unplaced=${unplaced} hidden=${badHidden}`);
  }

  const newSlugs = new Set(LAYOUT.flatMap((s) => s.categories.map((c) => c.slug)));
  const clashes = await db.curriculumCategory.findMany({
    where: { domainId: domain.id, sectionId: null, slug: { in: [...newSlugs] } },
    select: { slug: true },
  });
  if (clashes.length) throw new Error(`New category slugs clash with old categories: ${clashes.map((c) => c.slug)}`);

  // New topics need a slug that is unique across all domains.
  const newTopicSlugs = new Map(toCreate.map((id) => [id, DEFS[id].slug ?? slugify(DEFS[id].title)]));
  const takenSlugs = await db.curriculumTopic.findMany({
    where: { slug: { in: [...newTopicSlugs.values()] } },
    select: { slug: true },
  });
  if (takenSlugs.length) throw new Error(`New topic slugs already used: ${takenSlugs.map((t) => t.slug)}`);
  const renames = topics.filter((t) => DEFS[t.topicId] && DEFS[t.topicId].title !== t.title);

  console.log(`${apply ? "APPLY" : "DRY RUN"}: ${DOMAIN_SLUG}, ${topics.length} existing topics`);
  console.log(`   new topics to create: ${toCreate.length}, existing topics renamed: ${renames.length}`);
  if (PROBLEMS) {
    const all = Object.values(PROBLEMS).flat();
    console.log(`   problems: ${all.length} (${all.filter((p) => p.mustSolve).length} must solve)`);
  }
  for (const t of renames) console.log(`   rename ${t.topicId}: "${t.title}" -> "${DEFS[t.topicId].title}"`);
  for (const id of HIDDEN) console.log(`   hide ${id}: "${byTopicId.get(id)!.title}" (kept, out of the menu)`);
  for (const [si, s] of LAYOUT.entries()) {
    const n = s.categories.reduce((a, c) => a + c.topicIds.length, 0);
    console.log(`\n${si + 1}. ${s.name} (${n} topics)`);
    for (const c of s.categories) {
      const ids = c.topicIds.map((id) => (byTopicId.has(id) ? id : `${id}*`));
      console.log(`   ${c.showLabel ? "[label] " : ""}${c.name}: ${ids.join(", ") || "(empty for now)"}`);
    }
  }
  if (!apply) {
    console.log("\nNothing written. Re-run with --apply.");
    return db.$disconnect();
  }

  await db.$transaction(
    async (tx) => {
      for (const [si, s] of LAYOUT.entries()) {
        const section = await tx.curriculumSection.upsert({
          where: { domainId_slug: { domainId: domain.id, slug: s.slug } },
          create: { domainId: domain.id, slug: s.slug, name: s.name, description: s.description, order: si + 1 },
          update: { name: s.name, description: s.description, order: si + 1 },
        });
        for (const [ci, c] of s.categories.entries()) {
          const fields = {
            name: c.name,
            description: c.description,
            order: ci + 1,
            sectionId: section.id,
            showLabel: Boolean(c.showLabel),
          };
          const category = await tx.curriculumCategory.upsert({
            where: { domainId_slug: { domainId: domain.id, slug: c.slug } },
            create: { domainId: domain.id, slug: c.slug, ...fields },
            update: fields,
          });
          for (const [ti, topicId] of c.topicIds.entries()) {
            const sortOrder = (ti + 1) * STEP;
            const def = DEFS[topicId];
            const existing = byTopicId.get(topicId);
            let topicDbId = existing?.id;
            if (existing) {
              await tx.curriculumTopic.update({
                where: { id: existing.id },
                data: { categoryId: category.id, sortOrder, ...(def ? { title: def.title } : {}) },
              });
            } else {
              const slug = newTopicSlugs.get(topicId)!;
              const created = await tx.curriculumTopic.create({
                data: {
                  domainId: domain.id,
                  categoryId: category.id,
                  topicId,
                  slug,
                  title: def.title,
                  description: def.title,
                  difficulty: def.difficulty,
                  durationMin: def.durationMin,
                  priority: "P1",
                  rubricAtoms: [],
                  practiceHref: `/practice/session/${DOMAIN_SLUG}?topic=${slug}`,
                  sortOrder,
                },
              });
              topicDbId = created.id;
            }
            if (PROBLEMS?.[topicId]) await syncProblems(tx, topicDbId!, PROBLEMS[topicId]);
          }
        }
      }
      if (HIDDEN.length) {
        const fields = {
          name: "Hidden topics",
          description: "Not shown in the menu; kept so candidate progress and questions stay linked.",
          order: 999,
          sectionId: null,
          showLabel: false,
        };
        const hiddenCat = await tx.curriculumCategory.upsert({
          where: { domainId_slug: { domainId: domain.id, slug: HIDDEN_CATEGORY } },
          create: { domainId: domain.id, slug: HIDDEN_CATEGORY, ...fields },
          update: fields,
        });
        for (const id of HIDDEN)
          await tx.curriculumTopic.update({ where: { id: byTopicId.get(id)!.id }, data: { categoryId: hiddenCat.id } });
      }
    },
    { timeout: 120_000, maxWait: 20_000 },
  ); // remote DBs (Neon) need longer than the 5s default

  const left = await db.curriculumCategory.findMany({
    where: { domainId: domain.id, sectionId: null },
    select: { slug: true, _count: { select: { topics: true } } },
  });
  console.log(
    `\nDone. Old categories now empty (kept, not deleted): ${left.filter((c) => c._count.topics === 0).length}/${left.length}`,
  );
  await db.$disconnect();
}

type Tx = Parameters<Parameters<ReturnType<typeof getDb>["$transaction"]>[0]>[0];

/** Make a topic's problems match the layout: upsert by slug in order, remove any no longer listed. */
async function syncProblems(tx: Tx, topicDbId: string, problems: ProblemDef[]) {
  const slugs = problems.map((p) => slugify(p.title));
  await tx.curriculumProblem.deleteMany({ where: { topicId: topicDbId, slug: { notIn: slugs } } });
  for (const [i, p] of problems.entries()) {
    const data = {
      title: p.title,
      difficulty: p.difficulty,
      mustSolve: p.mustSolve,
      companies: p.companies,
      sortOrder: (i + 1) * STEP,
    };
    await tx.curriculumProblem.upsert({
      where: { topicId_slug: { topicId: topicDbId, slug: slugs[i] } },
      create: { topicId: topicDbId, slug: slugs[i], ...data },
      update: data,
    });
  }
}

main().catch((err) => {
  console.error("Failed:", err?.message || err);
  process.exit(1);
});
