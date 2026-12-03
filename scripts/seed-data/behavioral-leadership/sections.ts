/**
 * Behavioral & Leadership learning layout: section → category → topics (in learning order).
 * Postgres owns this structure (the area's left menu reads it). Neo4j is not involved.
 * Applied with: npx tsx scripts/apply-curriculum-sections.ts --domain behavioral-leadership [--apply]
 *
 * Existing topics keep their id (BEH01-BEH28), so candidate progress and questions stay. Ids starting BEHN are new.
 */
import type { SectionLayout, TopicDef } from "../system-design/sections";

type Cat = { slug: string; name: string; topics: [id: string, title: string][] };
type Sec = { slug: string; name: string; description: string; level: TopicDef["difficulty"]; minutes: number; categories: Cat[] };

const SECTIONS: Sec[] = [
  {
    slug: "interview-foundations",
    name: "Interview Foundations",
    description: "How behavioral interviews work and how to tell strong stories.",
    level: "BEGINNER",
    minutes: 20,
    categories: [
      {
        slug: "how-behavioral-interviews-work",
        name: "How Behavioral Interviews Work",
        topics: [
          ["BEHN001", "What Interviewers Evaluate in Behavioral Rounds"],
          ["BEHN002", "Tailoring Stories to Your Level: Junior to Staff & EM"],
          ["BEHN003", "Handling Follow-Up & Probing Questions"],
          ["BEHN004", "Common Behavioral Interview Mistakes"],
        ],
      },
      {
        slug: "storytelling",
        name: "Storytelling",
        topics: [
          ["BEH01", "STAR, CAR & SOAR Frameworks"],
          ["BEH02", "Quantifying Engineering & Business Impact"],
          ["BEHN005", "Building Your Story Bank"],
        ],
      },
      {
        slug: "common-openers",
        name: "Common Openers",
        topics: [
          ["BEHN006", "Tell Me About Yourself"],
          ["BEHN007", "Why This Company & Why Are You Leaving"],
          ["BEHN008", "Questions to Ask the Interviewer"],
        ],
      },
    ],
  },
  {
    slug: "ownership-execution",
    name: "Ownership & Execution",
    description: "Owning outcomes, prioritising and delivering.",
    level: "INTERMEDIATE",
    minutes: 20,
    categories: [
      {
        slug: "ownership",
        name: "Ownership",
        topics: [
          ["BEH03", "End-to-End Ownership & Unblocking Dependencies"],
          ["BEH04", "Bias for Action vs Calculated Risk"],
          ["BEHN009", "Going Beyond Your Scope"],
          ["BEHN010", "Delivering Under Ambiguity"],
        ],
      },
      {
        slug: "prioritization-delivery",
        name: "Prioritization & Delivery",
        topics: [
          ["BEH05", "Prioritization & Scope Negotiation"],
          ["BEHN011", "Handling Missed Deadlines"],
          ["BEHN012", "Quality vs Speed Trade-offs"],
          ["BEHN013", "Driving a Project from Zero to Launch"],
        ],
      },
    ],
  },
  {
    slug: "collaboration-conflict",
    name: "Collaboration & Conflict",
    description: "Teamwork, disagreements and feedback.",
    level: "INTERMEDIATE",
    minutes: 20,
    categories: [
      {
        slug: "teamwork",
        name: "Teamwork",
        topics: [
          ["BEH06", "Cross-Functional Collaboration"],
          ["BEHN014", "Working with Difficult Teammates"],
          ["BEHN015", "Helping & Unblocking Teammates"],
          ["BEHN016", "Collaborating Across Time Zones"],
        ],
      },
      {
        slug: "conflict-feedback",
        name: "Conflict & Feedback",
        topics: [
          ["BEH07", "Technical Disagreements & Disagree and Commit"],
          ["BEH08", "Difficult Stakeholders & Escalation"],
          ["BEHN017", "Conflict with Your Manager"],
          ["BEHN018", "Giving Difficult Feedback"],
          ["BEHN019", "Receiving Critical Feedback"],
        ],
      },
    ],
  },
  {
    slug: "failure-learning",
    name: "Failure, Learning & Adaptability",
    description: "Failures, mistakes, learning and handling change.",
    level: "INTERMEDIATE",
    minutes: 20,
    categories: [
      {
        slug: "failure-recovery",
        name: "Failure & Recovery",
        topics: [
          ["BEH09", "Major Project Failures & Architectural Regrets"],
          ["BEH10", "Production Outages & Post-Mortem Leadership"],
          ["BEHN020", "Your Biggest Mistake"],
          ["BEHN021", "Rebuilding Lost Trust"],
        ],
      },
      {
        slug: "learning-adaptability",
        name: "Learning & Adaptability",
        topics: [
          ["BEHN022", "Learning a New Technology Quickly"],
          ["BEHN023", "Adapting to Change & Reorgs"],
          ["BEHN024", "Growth Mindset & Self-Improvement"],
          ["BEHN025", "Working Under Pressure"],
        ],
      },
    ],
  },
  {
    slug: "customer-business",
    name: "Customer & Business Impact",
    description: "Customer focus and business-minded decisions.",
    level: "INTERMEDIATE",
    minutes: 20,
    categories: [
      {
        slug: "customer-focus",
        name: "Customer Focus",
        topics: [
          ["BEH11", "Customer Obsession & Working Backwards"],
          ["BEHN026", "Product Thinking for Engineers"],
          ["BEHN027", "Tech Debt vs Feature Delivery"],
        ],
      },
      {
        slug: "business-decisions",
        name: "Business Decisions",
        topics: [
          ["BEH12", "Frugality & Cost-Conscious Engineering"],
          ["BEHN028", "Data-Driven Decision Making"],
          ["BEHN029", "Decisions with Incomplete Information"],
        ],
      },
    ],
  },
  {
    slug: "technical-leadership",
    name: "Technical Leadership & Influence",
    description: "For senior and staff engineers: influence, strategy and mentorship.",
    level: "ADVANCED",
    minutes: 25,
    categories: [
      {
        slug: "influence",
        name: "Influence",
        topics: [
          ["BEH16", "Influence Without Authority"],
          ["BEHN030", "Driving Consensus Across Teams"],
          ["BEHN031", "Leading Without Being the Manager"],
          ["BEH27", "Ethical Leadership & Integrity"],
        ],
      },
      {
        slug: "technical-strategy",
        name: "Technical Strategy",
        topics: [
          ["BEH15", "Technical Vision & Multi-Year Roadmaps"],
          ["BEH17", "Architectural Governance & Legacy Migration"],
          ["BEH28", "Organizational Change & Transformation"],
          ["BEHN032", "Raising Engineering Standards"],
        ],
      },
      {
        slug: "mentorship-culture",
        name: "Mentorship & Culture",
        topics: [
          ["BEH18", "Mentoring & Coaching Engineers"],
          ["BEH19", "Psychological Safety & Code Review Culture"],
          ["BEHN033", "Knowledge Sharing: Tech Talks, Docs & Design Reviews"],
        ],
      },
    ],
  },
  {
    slug: "people-management",
    name: "People Management",
    description: "For engineering managers: team health, hiring, performance and managing up.",
    level: "ADVANCED",
    minutes: 25,
    categories: [
      {
        slug: "team-health-growth",
        name: "Team Health & Growth",
        topics: [
          ["BEH20", "1-on-1s, Career Pathing & Burnout Prevention"],
          ["BEHN034", "Delegation & Empowering the Team"],
          ["BEHN035", "Handling Attrition & Retention"],
          ["BEHN036", "Building a New Team from Scratch"],
        ],
      },
      {
        slug: "hiring-organization",
        name: "Hiring & Organization",
        topics: [
          ["BEH21", "Hiring Bar & Interview Loops"],
          ["BEH22", "Team Topologies & Reorganizations"],
          ["BEH26", "Leading Remote & Distributed Teams"],
        ],
      },
      {
        slug: "performance-delivery",
        name: "Performance & Delivery",
        topics: [
          ["BEH23", "Performance Management & PIPs"],
          ["BEH24", "Engineering Metrics: DORA & SPACE"],
          ["BEHN037", "Handling Layoffs & Difficult Announcements"],
        ],
      },
      {
        slug: "managing-up-across",
        name: "Managing Up & Across",
        topics: [
          ["BEH25", "Executive Communication & Buy-In"],
          ["BEHN038", "Managing Managers"],
          ["BEHN039", "Balancing Team, Product & Business Priorities"],
        ],
      },
    ],
  },
  {
    slug: "company-frameworks",
    name: "Company Frameworks",
    description: "Company-specific behavioral expectations.",
    level: "INTERMEDIATE",
    minutes: 25,
    categories: [
      {
        slug: "company-frameworks",
        name: "Company Frameworks",
        topics: [
          ["BEH13", "Amazon Leadership Principles & Bar Raiser"],
          ["BEH14", "Googleyness & Intellectual Humility"],
          ["BEHN040", "Meta Core Values"],
          ["BEHN041", "Microsoft Growth Mindset Culture"],
          ["BEHN042", "Netflix Culture: Freedom & Responsibility"],
          ["BEHN043", "Startup Culture-Fit Interviews"],
        ],
      },
    ],
  },
  {
    slug: "practice",
    name: "Practice",
    description: "Real behavioral questions to answer with a STAR story.",
    level: "INTERMEDIATE",
    minutes: 30,
    categories: [
      {
        slug: "easy",
        name: "Easy",
        topics: [
          ["BEHN044", "A Project You're Proud Of"],
          ["BEHN045", "A Time You Helped a Teammate"],
          ["BEHN046", "A Time You Learned Something Quickly"],
          ["BEHN047", "A Time You Received Feedback"],
          ["BEHN048", "A Time You Met a Tight Deadline"],
          ["BEHN049", "A Time You Improved a Process"],
          ["BEHN050", "A Time You Worked with Another Team"],
          ["BEHN051", "A Time You Went Beyond Your Role"],
          ["BEHN052", "A Small Mistake You Made"],
          ["BEHN053", "Explaining Something Complex Simply"],
        ],
      },
      {
        slug: "medium",
        name: "Medium",
        topics: [
          ["BEHN054", "A Time You Disagreed with Your Manager"],
          ["BEHN055", "A Conflict with a Teammate"],
          ["BEHN056", "A Project That Failed"],
          ["BEHN057", "Pushing Back on a Product Request"],
          ["BEHN058", "A Decision with Incomplete Data"],
          ["BEHN059", "A Time You Missed a Deadline"],
          ["BEHN060", "Prioritizing Competing Requests"],
          ["BEHN061", "Leading a Production Incident"],
          ["BEHN062", "Changing Someone's Mind with Data"],
          ["BEHN063", "Saying No to a Stakeholder"],
        ],
      },
      {
        slug: "hard",
        name: "Hard",
        topics: [
          ["BEHN064", "Influencing Multiple Teams Without Authority"],
          ["BEHN065", "Turning Around a Failing Project"],
          ["BEHN066", "Managing an Underperformer"],
          ["BEHN067", "A Decision You Regret"],
          ["BEHN068", "An Ethical Dilemma at Work"],
          ["BEHN069", "Leading Through a Reorg or Layoff"],
          ["BEHN070", "Setting a Multi-Year Technical Direction"],
          ["BEHN071", "Rebuilding Trust After a Major Outage"],
          ["BEHN072", "Disagreeing with Senior Leadership"],
          ["BEHN073", "Growing an Engineer into a Senior Role"],
        ],
      },
    ],
  },
];

export const BEHAVIORAL_LEADERSHIP_SECTIONS: SectionLayout[] = SECTIONS.map((s) => ({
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
export const BEHAVIORAL_LEADERSHIP_TOPICS: Record<string, TopicDef> = Object.fromEntries(
  SECTIONS.flatMap((s) =>
    s.categories.flatMap((c) =>
      c.topics.map(([id, title]) => [id, { title, difficulty: s.level, durationMin: s.minutes }] as const),
    ),
  ),
);
