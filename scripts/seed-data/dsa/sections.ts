/**
 * DSA learning layout: section → category (shown as a label) → topic → problems (easy to hard).
 * Postgres owns this structure (the area's left menu reads it). Neo4j is not involved.
 * Applied with: npx tsx scripts/apply-curriculum-sections.ts --domain dsa [--apply]
 *
 * Existing topics keep their id (DSA01-DSA40), so candidate progress and their concept questions stay;
 * their title is updated to the name below. DSA41-DSA51 are new topics the apply script creates.
 *
 * Problems are written "<E|M|H><* if must-solve><title>[@company,company]". Their order is the
 * learning order: easy before hard, and a problem that builds on another comes right after it.
 */
import type { SectionLayout, TopicDef } from "../system-design/sections";

type Topic = [id: string, title: string, problems: string[]];
type Cat = { slug: string; name: string; topics: Topic[] };
type Sec = { slug: string; name: string; description: string; level: TopicDef["difficulty"]; minutes: number; categories: Cat[] };

const SECTIONS: Sec[] = [
  {
    slug: "fundamentals",
    name: "Fundamentals",
    description: "Start here: the basics every coding round builds on.",
    level: "BEGINNER",
    minutes: 20,
    categories: [
      {
        slug: "getting-started",
        name: "Getting Started",
        topics: [
          ["DSA41", "Big-O & Complexity", []],
          ["DSA42", "How to Approach a Coding Round", []],
        ],
      },
      {
        slug: "arrays-strings",
        name: "Arrays & Strings",
        topics: [
          [
            "DSA43",
            "Arrays & Hashing Basics",
            [
              "E*Two Sum@All",
              "E Contains Duplicate",
              "E Majority Element",
              "E Move Zeroes",
              "M Rotate Array",
              "M*Product of Array Except Self@Meta,Amazon",
              "M*Longest Consecutive Sequence@Google",
              "M Valid Sudoku",
              "M Encode and Decode Strings",
              "M*Insert Delete GetRandom O(1)@Amazon,Meta,Google",
              "M Next Permutation",
              "M Find the Duplicate Number",
            ],
          ],
          [
            "DSA01",
            "Two Pointers",
            [
              "E Merge Sorted Array",
              "E Remove Duplicates from Sorted Array",
              "M Sort Colors",
              "M*3Sum@Meta,Amazon",
              "M*Container With Most Water",
              "H*Trapping Rain Water@Amazon,Goldman Sachs,Google",
            ],
          ],
          [
            "DSA06",
            "String Parsing & Palindromes",
            [
              "E*Valid Palindrome@Meta",
              "E Valid Palindrome II@Meta",
              "E Longest Common Prefix@Amazon,Microsoft,Google",
              "M String to Integer (atoi)@Meta,Amazon",
            ],
          ],
          [
            "DSA07",
            "Anagrams & Frequency Counting",
            ["E*Valid Anagram", "M*Group Anagrams@Amazon,Meta", "M*Top K Frequent Elements@Amazon,Meta"],
          ],
        ],
      },
      {
        slug: "core-tools",
        name: "Core Tools",
        topics: [
          ["DSA44", "Recursion Basics", ["M Pow(x, n)", "M Generate Parentheses"]],
          [
            "DSA17",
            "Stack Foundations",
            [
              "E*Valid Parentheses@All",
              "M*Min Stack",
              "M Evaluate Reverse Polish Notation",
              "M Simplify Path",
              "M Decode String@Google",
              "M*Minimum Remove to Make Valid Parentheses@Meta",
              "M Basic Calculator II@Meta",
            ],
          ],
          [
            "DSA09",
            "Classic Binary Search",
            [
              "E*Binary Search",
              "E Search Insert Position",
              "E Sqrt(x)",
              "M*First and Last Position",
              "M Time Based Key-Value Store@Google,Uber",
            ],
          ],
        ],
      },
    ],
  },
  {
    slug: "intermediate",
    name: "Intermediate",
    description: "The core patterns asked in most coding rounds.",
    level: "INTERMEDIATE",
    minutes: 30,
    categories: [
      {
        slug: "arrays-intervals",
        name: "Arrays & Intervals",
        topics: [
          [
            "DSA02",
            "Sliding Window",
            [
              "E*Best Time to Buy and Sell Stock@All",
              "M*Longest Substring Without Repeating Characters@Amazon,Meta",
              "M*Longest Repeating Character Replacement",
              "M Permutation in String",
              "M*Find All Anagrams in a String@Amazon,Meta",
              "M Fruit Into Baskets",
              "M Max Consecutive Ones III",
              "M Subarray Product Less Than K",
              "H*Minimum Window Substring@Meta,Google",
              "H*Sliding Window Maximum@Amazon",
            ],
          ],
          [
            "DSA03",
            "Prefix Sums",
            [
              "E Range Sum Query",
              "M*Subarray Sum Equals K@Meta",
              "M Continuous Subarray Sum",
              "M*Random Pick with Weight@Meta,Google",
              "M Count Subarrays with XOR K",
            ],
          ],
          ["DSA04", "Kadane's Algorithm", ["M*Maximum Subarray", "M Maximum Product Subarray"]],
          [
            "DSA05",
            "2D Matrix",
            ["M*Spiral Matrix@Microsoft", "M Rotate Image", "M Set Matrix Zeroes", "M Search a 2D Matrix", "M Game of Life"],
          ],
          [
            "DSA45",
            "Intervals",
            [
              "M*Merge Intervals@Google,Meta",
              "M*Insert Interval",
              "M*Meeting Rooms II@Google,Amazon",
              "M Interval List Intersections",
            ],
          ],
        ],
      },
      {
        slug: "binary-search",
        name: "Binary Search",
        topics: [
          [
            "DSA10",
            "Rotated & Modified Arrays",
            [
              "M*Find Minimum in Rotated Sorted Array",
              "M*Search in Rotated Sorted Array@Meta,Microsoft",
              "M Find Peak Element@Meta",
            ],
          ],
          [
            "DSA11",
            "Binary Search on Answer",
            ["M*Koko Eating Bananas", "M Capacity to Ship Packages Within D Days", "H Split Array Largest Sum"],
          ],
        ],
      },
      {
        slug: "linked-list",
        name: "Linked List",
        topics: [
          [
            "DSA13",
            "Reversal & Fast/Slow Pointers",
            [
              "E*Reverse Linked List@All",
              "E*Linked List Cycle",
              "E Palindrome Linked List",
              "M*Remove Nth Node From End of List",
              "M*Reorder List",
            ],
          ],
          [
            "DSA14",
            "Merging & Arithmetic",
            ["E*Merge Two Sorted Lists", "M Add Two Numbers", "H Merge K Sorted Lists@Amazon,Google"],
          ],
          ["DSA16", "LRU Cache", ["M*LRU Cache@Amazon,Microsoft,Meta,Flipkart"]],
        ],
      },
      {
        slug: "stack",
        name: "Stack",
        topics: [
          [
            "DSA18",
            "Next Greater Element",
            ["E*Next Greater Element@Flipkart,Uber", "M*Daily Temperatures", "M Asteroid Collision", "M Remove K Digits"],
          ],
        ],
      },
      {
        slug: "trees",
        name: "Trees",
        topics: [
          [
            "DSA21",
            "Tree DFS & Depth",
            [
              "E*Maximum Depth of Binary Tree",
              "E*Invert Binary Tree",
              "E*Same Tree and Subtree of Another Tree",
              "E Balanced Binary Tree",
              "E Symmetric Tree",
              "E*Diameter of Binary Tree",
              "M Count Good Nodes in Binary Tree",
            ],
          ],
          [
            "DSA22",
            "Tree BFS & Views",
            [
              "M*Binary Tree Level Order Traversal@Amazon",
              "M*Binary Tree Right Side View@Meta",
              "M Binary Tree Zigzag Level Order Traversal",
              "M Vertical Order Traversal@Meta",
            ],
          ],
          [
            "DSA25",
            "BST Validation",
            [
              "E Convert Sorted Array to BST",
              "M*Validate Binary Search Tree@Amazon,Microsoft",
              "M*Kth Smallest Element in a BST",
            ],
          ],
        ],
      },
      {
        slug: "heap-greedy",
        name: "Heap & Greedy",
        topics: [
          [
            "DSA28",
            "Heaps & Top-K",
            [
              "E Last Stone Weight",
              "M*Kth Largest Element in an Array@Meta,Amazon",
              "E Kth Largest Element in a Stream@Amazon,Flipkart",
              "M*K Closest Points to Origin@Meta,Amazon",
              "M Task Scheduler",
              "M Reorganize String@Amazon",
              "M Kth Smallest Element in a Sorted Matrix",
            ],
          ],
          [
            "DSA30",
            "Greedy Interval Scheduling",
            ["M Non-overlapping Intervals", "M Minimum Number of Arrows to Burst Balloons", "M Partition Labels@Amazon"],
          ],
        ],
      },
      {
        slug: "graphs",
        name: "Graphs",
        topics: [
          [
            "DSA34",
            "Graph Traversals & Islands",
            [
              "E Flood Fill",
              "M*Number of Islands@Amazon,Google,Uber",
              "M Max Area of Island",
              "M*Clone Graph@Meta",
              "M*Rotting Oranges@Amazon",
              "M 01 Matrix",
              "M Pacific Atlantic Water Flow",
              "M Surrounded Regions",
            ],
          ],
          [
            "DSA35",
            "Cycle Detection & Bipartite Graphs",
            ["M Number of Provinces", "M Is Graph Bipartite", "M Graph Valid Tree", "M Redundant Connection"],
          ],
        ],
      },
      {
        slug: "dp-backtracking",
        name: "DP & Backtracking",
        topics: [
          [
            "DSA38",
            "1D Dynamic Programming & LIS",
            [
              "E*Climbing Stairs",
              "E Min Cost Climbing Stairs",
              "M*House Robber",
              "M House Robber II",
              "M*Coin Change@Amazon,Google",
              "M Decode Ways@Meta",
              "M*Word Break@Amazon,Meta",
              "M*Longest Increasing Subsequence@Google,Microsoft",
              "M Palindromic Substrings",
              "M Partition Equal Subset Sum",
            ],
          ],
          [
            "DSA40",
            "Backtracking",
            [
              "M*Subsets",
              "M Subsets II",
              "M*Permutations",
              "M*Combination Sum",
              "M Combination Sum II",
              "M Letter Combinations of a Phone Number@Amazon",
              "M*Word Search@Amazon,Microsoft",
              "M Palindrome Partitioning",
              "H N-Queens",
            ],
          ],
        ],
      },
    ],
  },
  {
    slug: "advanced",
    name: "Advanced",
    description: "Deeper patterns for senior and product-company rounds.",
    level: "ADVANCED",
    minutes: 40,
    categories: [
      {
        slug: "strings-pointers",
        name: "Strings & Pointers",
        topics: [
          ["DSA08", "Pattern Matching: KMP & Rabin-Karp", []],
          ["DSA15", "Complex Pointer Manipulation", ["M Copy List with Random Pointer@Amazon", "H Reverse Nodes in K-Group"]],
          [
            "DSA19",
            "Monotonic Stack: Histograms & Water",
            ["M Sum of Subarray Minimums", "H*Largest Rectangle in Histogram@Google"],
          ],
        ],
      },
      {
        slug: "advanced-trees",
        name: "Trees",
        topics: [
          [
            "DSA24",
            "Tree Construction & Flattening",
            ["M*Construct Binary Tree from Preorder and Inorder", "M Flatten Binary Tree to Linked List"],
          ],
          [
            "DSA23",
            "Lowest Common Ancestor & Path Sums",
            [
              "M*Lowest Common Ancestor of a Binary Tree@Meta,Amazon",
              "M Path Sum II",
              "M Path Sum III",
              "M*All Nodes Distance K in Binary Tree@Amazon,Meta",
              "H*Binary Tree Maximum Path Sum@Amazon,Google",
            ],
          ],
          ["DSA26", "BST Conversions & Iterators", ["M Lowest Common Ancestor of a BST", "M BST Iterator"]],
          ["DSA46", "Tree DP", ["M House Robber III"]],
        ],
      },
      {
        slug: "advanced-heap-greedy",
        name: "Heap & Greedy",
        topics: [
          ["DSA29", "Two Heaps & Streaming Medians", ["H*Find Median from Data Stream@Amazon,Google"]],
          ["DSA31", "Greedy Optimization", ["M*Jump Game", "M Jump Game II", "M Gas Station", "M Hand of Straights", "H Candy"]],
        ],
      },
      {
        slug: "trie",
        name: "Trie",
        topics: [
          [
            "DSA32",
            "Trie Foundations",
            [
              "M*Implement Trie (Prefix Tree)@Amazon,Google",
              "M Design Add and Search Words Data Structure",
              "M Search Suggestions System@Amazon",
            ],
          ],
          ["DSA33", "Trie & Word Search", ["H Word Search II@Amazon"]],
        ],
      },
      {
        slug: "advanced-graphs",
        name: "Graphs",
        topics: [
          ["DSA36", "Topological Sort", ["M*Course Schedule I and II@Amazon,Uber", "H*Alien Dictionary@Google,Meta,Airbnb"]],
          [
            "DSA37",
            "Shortest Paths & Disjoint Set Union",
            [
              "M*Network Delay Time",
              "M Shortest Path in Binary Matrix",
              "M Path With Minimum Effort",
              "M Cheapest Flights Within K Stops",
              "M Accounts Merge@Meta,Google",
              "M Evaluate Division",
              "H*Word Ladder@Amazon,Google",
              "H Bus Routes@Google,Uber",
              "H Making A Large Island@Meta,Google",
            ],
          ],
          ["DSA47", "Minimum Spanning Tree", ["M Min Cost to Connect All Points"]],
        ],
      },
      {
        slug: "dp-bits",
        name: "DP & Bits",
        topics: [
          [
            "DSA39",
            "Knapsack, Grid & String DP",
            [
              "M Unique Paths",
              "M*0/1 Knapsack",
              "M Coin Change II",
              "M Target Sum",
              "M*Longest Common Subsequence",
              "M*Longest Palindromic Substring@Amazon,Microsoft",
              "M*Edit Distance@Google,Amazon",
              "M Maximal Square",
              "M Interleaving String",
              "H Longest Increasing Path in a Matrix@Google",
              "H Distinct Subsequences",
              "H Burst Balloons",
              "H Regular Expression Matching",
            ],
          ],
          [
            "DSA48",
            "DP on Subsequences & Stocks",
            ["M Best Time to Buy and Sell Stock with Cooldown", "H Maximum Profit in Job Scheduling"],
          ],
          [
            "DSA49",
            "Bit Manipulation",
            [
              "E*Single Number",
              "E Number of 1 Bits",
              "E Counting Bits",
              "E Reverse Bits",
              "E Missing Number",
              "M Sum of Two Integers",
            ],
          ],
        ],
      },
    ],
  },
  {
    slug: "expert",
    name: "Expert",
    description: "Optional depth for Google and Meta level rounds.",
    level: "EXPERT",
    minutes: 45,
    categories: [
      {
        slug: "expert-extras",
        name: "Expert Extras",
        topics: [
          ["DSA12", "Median of Two Sorted Arrays", ["H Median of Two Sorted Arrays@Google"]],
          ["DSA27", "Serialize & Largest BST", ["H*Serialize and Deserialize Binary Tree@Amazon,Google"]],
          ["DSA20", "Monotonic Deque & Circular Queue", []],
          ["DSA50", "Segment Tree & Fenwick Tree", []],
          ["DSA51", "Math & Number Theory", ["E Happy Number", "M Count Primes"]],
        ],
      },
    ],
  },
];

export const DSA_SECTIONS: SectionLayout[] = SECTIONS.map((s) => ({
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
export const DSA_TOPICS: Record<string, TopicDef> = Object.fromEntries(
  SECTIONS.flatMap((s) =>
    s.categories.flatMap((c) =>
      c.topics.map(([id, title]) => [id, { title, difficulty: s.level, durationMin: s.minutes }] as const),
    ),
  ),
);

export type ProblemDef = { title: string; difficulty: "EASY" | "MEDIUM" | "HARD"; mustSolve: boolean; companies: string[] };
const LEVEL = { E: "EASY", M: "MEDIUM", H: "HARD" } as const;

/** Problems per topic id, in learning order. */
export const DSA_PROBLEMS: Record<string, ProblemDef[]> = Object.fromEntries(
  SECTIONS.flatMap((s) =>
    s.categories.flatMap((c) =>
      c.topics.map(([id, , problems]) => [
        id,
        problems.map((p) => {
          const [head, tags = ""] = p.split("@");
          return {
            difficulty: LEVEL[head[0] as keyof typeof LEVEL],
            mustSolve: head[1] === "*",
            title: head.slice(2).trim(),
            companies: tags ? tags.split(",") : [],
          };
        }),
      ]),
    ),
  ),
);
