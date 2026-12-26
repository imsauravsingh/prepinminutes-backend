/**
 * Universal Knowledge Graph Types & Data Contracts
 * Supports multi-domain architectures: System Design, Coding, AI System Design, DevOps
 */

export type PriorityLevel = 'P0' | 'P1' | 'P2' | 'P3';
export type DifficultyLevel = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'EXPERT';
export type LearningProgressionLevel = 'L1' | 'L2' | 'L3' | 'L4' | 'L5';
export type TrendDirection = 'SURGING' | 'RISING' | 'STABLE' | 'FALLING';

export type QuestionArchetype =
  | 'conceptual'
  | 'mechanism'
  | 'implementation'
  | 'comparison'
  | 'scenario-based'
  | 'troubleshooting'
  | 'architecture'
  | 'trade-off'
  | 'failure-analysis'
  | 'follow-up-probe';

// ============================================================
// 1. Canonical Core Node Interfaces (Universal across all domains)
// ============================================================

export interface BaseDomainNode {
  slug: string;
  name: string;
  description: string;
  pillarCount?: number;
  categoryCount: number;
  topicCount: number;
  questionCount: number;
  version: string;
  updatedAt: string;
}

export interface BaseCategoryNode {
  slug: string;
  name: string;
  description: string;
  pillar?: string;
  sortOrder: number;
  updatedAt: string;
}

export interface BaseTopicNode {
  slug: string;
  topicId: string;
  title: string;
  pillar?: string;
  priority: PriorityLevel;
  difficulty: DifficultyLevel;
  durationMin: number;
  frequency: number;
  weight: number;
  trend: TrendDirection;
  description: string;
  rubricAtoms: string[];
  updatedAt?: string;
}

export interface BaseQuestionNode {
  id: string;
  title: string;
  difficulty: DifficultyLevel;
  learningLevel: LearningProgressionLevel;
  archetype: QuestionArchetype;
  prompt: string;
  scaleAnchor?: string;
  rubricGuide: string;
  rubricAtoms: string[];
  hints: string[];
  followUpProbes: string[];
  expectedKeywords: string[];
  antiPatterns?: string[];
  updatedAt?: string;
}

// ============================================================
// 2. Query Result Contracts (Normalized for API & Frontend)
// ============================================================

export interface TopicCatalogSummary {
  slug: string;
  topicId: string;
  title: string;
  priority: PriorityLevel;
  difficulty: DifficultyLevel;
  durationMin: number;
  frequency: number;
  trend: TrendDirection;
}

export interface CategoryHierarchyResult {
  slug: string;
  name: string;
  pillar?: string;
  sortOrder: number;
  topics: TopicCatalogSummary[];
}

export interface DomainHierarchyResponse {
  domainSlug: string;
  domainName: string;
  description: string;
  version: string;
  totalTopics: number;
  totalQuestions: number;
  categories: CategoryHierarchyResult[];
}

export interface TopicGraphReference {
  slug: string;
  title?: string;
  topicId?: string;
  name?: string;
}

export interface TopicDetailResponse {
  success?: boolean;
  domain: {
    slug: string;
    name: string;
  };
  category: {
    slug: string;
    name: string;
    pillar?: string;
  };
  topic: BaseTopicNode;
  graphRelationships: {
    prerequisites: TopicGraphReference[];
    dependents: TopicGraphReference[];
    usedComponents: TopicGraphReference[];
    foundedOn: TopicGraphReference[];
    algorithmPatterns?: TopicGraphReference[];
    modelFamilies?: TopicGraphReference[];
    optimizationTechniques?: TopicGraphReference[];
  };
  questions: BaseQuestionNode[];
}

// ============================================================
// 3. Phase 3: Unified Curriculum API & Edge Gateway Contracts
// ============================================================

export interface CurriculumTopicSummary {
  slug: string;
  topicId: string;
  title: string;
  priority: "P0" | "P1" | "P2";
  difficulty: "BEGINNER" | "INTERMEDIATE" | "ADVANCED" | "EXPERT";
  durationMin: number;
  frequency: number;
  weight?: number | null;
  trend: TrendDirection;
  trendExpiresAt?: string | null;
  rubricAtomsCount: number;
  questionsCount: number;
  practiceHref: string;
  /** Coding problems to solve, in learning order (DSA). Omitted when the topic has none. */
  problems?: CurriculumProblemSummary[];
}

export interface CurriculumProblemSummary {
  slug: string;
  title: string;
  difficulty: "EASY" | "MEDIUM" | "HARD";
  mustSolve: boolean;
  companies: string[];
}

export interface CurriculumCategoryHierarchy {
  slug: string;
  name: string;
  pillar: string;
  sortOrder: number;
  topicsCount: number;
  topics: CurriculumTopicSummary[];
  /** Learning section this category belongs to (Postgres layout); null for domains without sections. */
  section?: { slug: string; name: string; order: number } | null;
  /** Show the category name as a plain label inside its section in the menu. */
  showLabel?: boolean;
}

export interface CurriculumSectionSummary {
  slug: string;
  name: string;
  description: string;
  order: number;
  topicsCount: number;
}

export interface CurriculumHierarchyResponse {
  domainSlug: string;
  domainName: string;
  description: string;
  version: string;
  totalCategories: number;
  totalTopics: number;
  totalQuestions: number;
  categories: CurriculumCategoryHierarchy[];
  /** Ordered learning sections (Fundamentals → … → Practice); empty when the domain has none. */
  sections?: CurriculumSectionSummary[];
}

export interface DomainCatalogItem {
  slug: string;
  name: string;
  shortName: string;
  description: string;
  version: string;
  sortOrder: number;
  categoriesCount: number;
  topicsCount: number;
  questionsCount: number;
  icon: string;
  colorTheme: string;
}

export interface CurriculumDomainsResponse {
  domains: DomainCatalogItem[];
  meta: {
    curriculumVersion: string;
    totalDomains: number;
    totalCategories: number;
    totalTopics: number;
    totalQuestions: number;
    dataSource: string;
  };
}

export interface TopicQuestionsQueryOptions {
  targetLevel?: string;
  difficulty?: string;
  limit?: number;
}

export interface TopicQuestionsResponse {
  success?: boolean;
  topicSlug: string;
  topicTitle: string;
  domainSlug: string;
  totalQuestions: number;
  questions: BaseQuestionNode[];
}

export interface ICurriculumRepository {
  getDomains(): Promise<DomainCatalogItem[]>;
  getDomainHierarchy(domainSlug: string): Promise<CurriculumHierarchyResponse | null>;
  getTopicDetail(topicSlug: string): Promise<TopicDetailResponse | null>;
  getTopicQuestions(
    topicSlug: string,
    options?: TopicQuestionsQueryOptions
  ): Promise<TopicQuestionsResponse | null>;
}



