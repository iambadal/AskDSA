import { pool } from "./pool.js";

const companies = [
  ["amazon", "Amazon", "PRODUCT"],
  ["microsoft", "Microsoft", "PRODUCT"],
  ["google", "Google", "PRODUCT"],
  ["meta", "Meta", "PRODUCT"],
  ["apple", "Apple", "PRODUCT"],
  ["atlassian", "Atlassian", "PRODUCT"],
  ["adobe", "Adobe", "PRODUCT"],
  ["goldman-sachs", "Goldman Sachs", "FINTECH"],
  ["salesforce", "Salesforce", "PRODUCT"],
  ["uber", "Uber", "PRODUCT"],
  ["flipkart", "Flipkart", "PRODUCT"],
  ["swiggy", "Swiggy", "STARTUP"],
  ["tcs", "TCS", "SERVICE"],
  ["infosys", "Infosys", "SERVICE"],
  ["accenture", "Accenture", "SERVICE"],
  ["cognizant", "Cognizant", "SERVICE"],
  ["wipro", "Wipro", "SERVICE"],
  ["deloitte", "Deloitte", "SERVICE"],
  ["hcltech", "HCLTech", "SERVICE"],
  ["zoho", "Zoho", "PRODUCT"],
];

const topics = [
  ["arrays", "Arrays"],
  ["sorting", "Sorting"],
  ["hashing", "Hashing"],
  ["strings", "Strings"],
  ["two-pointers", "Two Pointers"],
  ["sliding-window", "Sliding Window"],
  ["linked-lists", "Linked Lists"],
  ["stacks", "Stacks"],
  ["queues", "Queues"],
  ["binary-search", "Binary Search"],
  ["trees", "Trees"],
  ["binary-search-trees", "Binary Search Trees"],
  ["heaps", "Heaps and Priority Queues"],
  ["graphs", "Graphs"],
  ["breadth-first-search", "Breadth-First Search"],
  ["depth-first-search", "Depth-First Search"],
  ["backtracking", "Backtracking"],
  ["greedy", "Greedy"],
  ["dynamic-programming", "Dynamic Programming"],
  ["tries", "Tries"],
  ["union-find", "Union-Find"],
  ["bit-manipulation", "Bit Manipulation"],
  ["math", "Math"],
];

const problems = [
  {
    canonicalKey: "leetcode:1",
    slug: "two-sum",
    title: "Two Sum",
    difficulty: "EASY",
    summary: "Find two values in an array that add up to a target.",
    descriptionMd: "Given an array of integers and a target sum, return the indices of two different elements whose values add up to the target.",
    constraintsMd: "The array contains at least two elements. There is one answer for the sample input.",
    examples: [{ input: "nums = [2, 7, 11, 15], target = 9", output: "[0, 1]" }],
    timeComplexity: "O(n)",
    spaceComplexity: "O(n)",
    topics: [["arrays", true], ["hashing", true]],
    companies: [["amazon", 12], ["google", 8], ["microsoft", 7]],
    hints: ["Track values you have already seen while scanning from left to right.", "For the current value, check whether target minus value has already appeared."],
    solutions: {
      PYTHON: "def two_sum(nums, target):\n    seen = {}\n    for index, value in enumerate(nums):\n        needed = target - value\n        if needed in seen:\n            return [seen[needed], index]\n        seen[value] = index\n    return []",
      JS: "function twoSum(nums, target) {\n  const seen = new Map();\n  for (let index = 0; index < nums.length; index += 1) {\n    const needed = target - nums[index];\n    if (seen.has(needed)) return [seen.get(needed), index];\n    seen.set(nums[index], index);\n  }\n  return [];\n}",
    },
  },
  {
    canonicalKey: "leetcode:20",
    slug: "valid-parentheses",
    title: "Valid Parentheses",
    difficulty: "EASY",
    summary: "Check whether brackets are correctly paired and ordered.",
    descriptionMd: "Given a string containing brackets, parentheses, and braces, determine whether every opening delimiter has a matching closing delimiter in the correct order.",
    constraintsMd: "The input contains only bracket characters.",
    examples: [{ input: "s = \"([{}])\"", output: "true" }],
    timeComplexity: "O(n)",
    spaceComplexity: "O(n)",
    topics: [["strings", true], ["stacks", true]],
    companies: [["amazon", 9], ["microsoft", 6], ["meta", 5]],
    hints: ["An opening bracket should be pushed until its matching close appears.", "A closing bracket must match the most recent unmatched opening bracket."],
    solutions: {
      PYTHON: `def is_valid(s):
    stack = []
    pairs = {')': '(', ']': '[', '}': '{'}
    for char in s:
        if char in '([{':
            stack.append(char)
        elif not stack or stack.pop() != pairs[char]:
            return False
    return not stack`,
      JS: "function isValid(s) {\n  const stack = [];\n  const pairs = { ')': '(', ']': '[', '}': '{' };\n  for (const char of s) {\n    if ('([{'.includes(char)) stack.push(char);\n    else if (!stack.length || stack.pop() !== pairs[char]) return false;\n  }\n  return stack.length === 0;\n}",
    },
  },
  {
    canonicalKey: "leetcode:121",
    slug: "best-time-to-buy-and-sell-stock",
    title: "Best Time to Buy and Sell Stock",
    difficulty: "EASY",
    summary: "Choose a buying day and later selling day for maximum profit.",
    descriptionMd: "Given daily stock prices, find the largest profit obtainable by buying on one day and selling on a later day.",
    constraintsMd: "The prices array can contain one or more values.",
    examples: [{ input: "prices = [7, 1, 5, 3, 6, 4]", output: "5" }],
    timeComplexity: "O(n)",
    spaceComplexity: "O(1)",
    topics: [["arrays", true], ["greedy", false]],
    companies: [["amazon", 11], ["adobe", 8], ["goldman-sachs", 6]],
    hints: ["Keep the lowest price encountered so far.", "At each later price, compare the possible profit with the best profit so far."],
    solutions: {
      PYTHON: "def max_profit(prices):\n    lowest = float('inf')\n    best = 0\n    for price in prices:\n        lowest = min(lowest, price)\n        best = max(best, price - lowest)\n    return best",
      JS: "function maxProfit(prices) {\n  let lowest = Infinity;\n  let best = 0;\n  for (const price of prices) {\n    lowest = Math.min(lowest, price);\n    best = Math.max(best, price - lowest);\n  }\n  return best;\n}",
    },
  },
  {
    canonicalKey: "leetcode:53",
    slug: "maximum-subarray",
    title: "Maximum Subarray",
    difficulty: "MEDIUM",
    summary: "Find the contiguous subarray with the greatest sum.",
    descriptionMd: "Given an integer array, return the largest sum of a contiguous non-empty subarray.",
    constraintsMd: "The array contains at least one integer.",
    examples: [{ input: "nums = [-2, 1, -3, 4, -1, 2, 1, -5, 4]", output: "6" }],
    timeComplexity: "O(n)",
    spaceComplexity: "O(1)",
    topics: [["arrays", true], ["dynamic-programming", true]],
    companies: [["amazon", 10], ["microsoft", 9], ["flipkart", 5]],
    hints: ["A running sum can be restarted when its negative value makes a new start preferable.", "Track the best sum seen at any point, not only the final running sum."],
    solutions: {
      PYTHON: "def max_subarray(nums):\n    running = nums[0]\n    best = nums[0]\n    for value in nums[1:]:\n        running = max(value, running + value)\n        best = max(best, running)\n    return best",
      JS: "function maxSubarray(nums) {\n  let running = nums[0];\n  let best = nums[0];\n  for (let i = 1; i < nums.length; i += 1) {\n    running = Math.max(nums[i], running + nums[i]);\n    best = Math.max(best, running);\n  }\n  return best;\n}",
    },
  },
  {
    canonicalKey: "leetcode:15",
    slug: "three-sum",
    title: "3Sum",
    difficulty: "MEDIUM",
    summary: "Find unique triplets in an array that sum to zero.",
    descriptionMd: "Given an integer array, return all unique groups of three indices whose values sum to zero.",
    constraintsMd: "The answer should not contain duplicate triplets.",
    examples: [{ input: "nums = [-1, 0, 1, 2, -1, -4]", output: "[[-1, -1, 2], [-1, 0, 1]]" }],
    timeComplexity: "O(n²)",
    spaceComplexity: "O(1) excluding the output",
    topics: [["arrays", true], ["two-pointers", true]],
    companies: [["amazon", 8], ["meta", 7], ["adobe", 5]],
    hints: ["Sort the values first so duplicates are easy to skip.", "After fixing one value, use two pointers to search for the remaining pair."],
    solutions: {
      PYTHON: "def three_sum(nums):\n    nums.sort()\n    result = []\n    for i, value in enumerate(nums):\n        if i > 0 and value == nums[i - 1]:\n            continue\n        left, right = i + 1, len(nums) - 1\n        while left < right:\n            total = value + nums[left] + nums[right]\n            if total == 0:\n                result.append([value, nums[left], nums[right]])\n                left += 1\n                while left < right and nums[left] == nums[left - 1]:\n                    left += 1\n            elif total < 0:\n                left += 1\n            else:\n                right -= 1\n    return result",
      JS: "function threeSum(nums) {\n  nums.sort((a, b) => a - b);\n  const result = [];\n  for (let i = 0; i < nums.length; i += 1) {\n    if (i > 0 && nums[i] === nums[i - 1]) continue;\n    let left = i + 1;\n    let right = nums.length - 1;\n    while (left < right) {\n      const total = nums[i] + nums[left] + nums[right];\n      if (total === 0) {\n        result.push([nums[i], nums[left], nums[right]]);\n        left += 1;\n        while (left < right && nums[left] === nums[left - 1]) left += 1;\n      } else if (total < 0) left += 1;\n      else right -= 1;\n    }\n  }\n  return result;\n}",
    },
  },
  {
    canonicalKey: "leetcode:49",
    slug: "group-anagrams",
    title: "Group Anagrams",
    difficulty: "MEDIUM",
    summary: "Group strings that contain the exact same letters.",
    descriptionMd: "Given an array of strings, place strings that are anagrams of one another into the same group.",
    constraintsMd: "Strings may contain only lowercase English letters.",
    examples: [{ input: "strs = [\"eat\", \"tea\", \"tan\", \"ate\", \"nat\", \"bat\"]", output: "[[\"eat\", \"tea\", \"ate\"], [\"tan\", \"nat\"], [\"bat\"]]" }],
    timeComplexity: "O(nk)",
    spaceComplexity: "O(nk)",
    topics: [["strings", true], ["hashing", true]],
    companies: [["amazon", 9], ["google", 7], ["uber", 6]],
    hints: ["An anagram can be identified by sorting its characters.", "Use the sorted character sequence as a key in a hash map."],
    solutions: {
      PYTHON: "def group_anagrams(strs):\n    groups = {}\n    for word in strs:\n        key = ''.join(sorted(word))\n        groups.setdefault(key, []).append(word)\n    return list(groups.values())",
      JS: "function groupAnagrams(strs) {\n  const groups = new Map();\n  for (const word of strs) {\n    const key = [...word].sort().join('');\n    if (!groups.has(key)) groups.set(key, []);\n    groups.get(key).push(word);\n  }\n  return [...groups.values()];\n}",
    },
  },
  {
    canonicalKey: "leetcode:56",
    slug: "merge-intervals",
    title: "Merge Intervals",
    difficulty: "MEDIUM",
    summary: "Combine overlapping ranges into one continuous range.",
    descriptionMd: "Given intervals with start and end positions, merge every pair or group that overlaps.",
    constraintsMd: "Each interval is represented by a two-item array.",
    examples: [{ input: "intervals = [[1,3],[2,6],[8,10],[15,18]]", output: "[[1,6],[8,10],[15,18]]" }],
    timeComplexity: "O(n log n)",
    spaceComplexity: "O(n)",
    topics: [["arrays", true], ["sorting", false]],
    companies: [["google", 10], ["amazon", 8], ["microsoft", 6]],
    hints: ["Sort intervals by their start position.", "If the next interval starts after the current end, they cannot overlap."],
    solutions: {
      PYTHON: "def merge(intervals):\n    intervals.sort(key=lambda interval: interval[0])\n    merged = []\n    for start, end in intervals:\n        if not merged or start > merged[-1][1]:\n            merged.append([start, end])\n        else:\n            merged[-1][1] = max(merged[-1][1], end)\n    return merged",
    },
  },
  {
    canonicalKey: "leetcode:146",
    slug: "lru-cache",
    title: "LRU Cache",
    difficulty: "MEDIUM",
    summary: "Build a cache that evicts the least recently used entry.",
    descriptionMd: "Implement get and put operations for a fixed-capacity cache. When it is full, evict the entry that was used least recently.",
    constraintsMd: "The cache capacity is positive.",
    examples: [{ input: "capacity = 2; put(1,1); put(2,2); get(1); put(3,3); get(2)", output: "1, -1" }],
    timeComplexity: "O(1) per operation",
    spaceComplexity: "O(capacity)",
    topics: [["linked-lists", true], ["hashing", true]],
    companies: [["amazon", 12], ["microsoft", 10], ["meta", 9]],
    hints: ["Use a hash map for constant-time key lookup.", "Use a doubly linked list to move recently used entries and remove the least recently used entry in constant time."],
    solutions: {
      PYTHON: "from collections import OrderedDict\n\nclass LRUCache:\n    def __init__(self, capacity):\n        self.capacity = capacity\n        self.values = OrderedDict()\n\n    def get(self, key):\n        if key not in self.values:\n            return -1\n        value = self.values.pop(key)\n        self.values[key] = value\n        return value\n\n    def put(self, key, value):\n        if key in self.values:\n            self.values.pop(key)\n        elif len(self.values) == self.capacity:\n            self.values.popitem(last=False)\n        self.values[key] = value",
    },
  },
];

try {
  for (const [slug, name, type] of companies) {
    await pool.query(
      `INSERT INTO companies (slug, name, type)
       VALUES ($1, $2, $3)
       ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name, type = EXCLUDED.type`,
      [slug, name, type],
    );
  }

  for (const [position, [slug, name]] of topics.entries()) {
    await pool.query(
      `INSERT INTO topics (slug, name, position)
       VALUES ($1, $2, $3)
       ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name, position = EXCLUDED.position`,
      [slug, name, position],
    );
  }

  for (const problem of problems) {
    const { rows } = await pool.query(
      `INSERT INTO problems (
         canonical_key, slug, title, difficulty, summary, description_md,
         constraints_md, examples, time_complexity, space_complexity,
         is_featured, status
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9, $10, $11, 'PUBLISHED')
       ON CONFLICT (slug) DO UPDATE SET
         canonical_key = EXCLUDED.canonical_key,
         title = EXCLUDED.title,
         difficulty = EXCLUDED.difficulty,
         summary = EXCLUDED.summary,
         description_md = EXCLUDED.description_md,
         constraints_md = EXCLUDED.constraints_md,
         examples = EXCLUDED.examples,
         time_complexity = EXCLUDED.time_complexity,
         space_complexity = EXCLUDED.space_complexity,
         is_featured = EXCLUDED.is_featured,
         status = 'PUBLISHED',
         deleted_at = NULL,
         updated_at = now()
       RETURNING id`,
      [
        problem.canonicalKey,
        problem.slug,
        problem.title,
        problem.difficulty,
        problem.summary,
        problem.descriptionMd,
        problem.constraintsMd,
        JSON.stringify(problem.examples),
        problem.timeComplexity,
        problem.spaceComplexity,
        problem.slug === "two-sum",
      ],
    );
    const problemId = rows[0].id;

    for (const [topicSlug, isPrimary] of problem.topics) {
      await pool.query(
        `INSERT INTO problem_topics (problem_id, topic_id, is_primary)
         SELECT $1, id, $3
         FROM topics
         WHERE slug = $2
         ON CONFLICT (problem_id, topic_id) DO UPDATE SET is_primary = EXCLUDED.is_primary`,
        [problemId, topicSlug, isPrimary],
      );
    }

    for (const [companySlug, frequency] of problem.companies) {
      await pool.query(
        `INSERT INTO company_problems (
           company_id, problem_id, frequency, source_type,
           source_name, confidence, verification_status
         )
         SELECT id, $1, $3, 'CURATED', 'AskDSA starter library', 'LOW', 'COMMUNITY'
         FROM companies
         WHERE slug = $2
         ON CONFLICT (company_id, problem_id) DO UPDATE SET
           frequency = EXCLUDED.frequency,
           verification_status = EXCLUDED.verification_status`,
        [problemId, companySlug, frequency],
      );
    }

    for (const [index, content] of problem.hints.entries()) {
      await pool.query(
        `INSERT INTO problem_hints (problem_id, position, content_md)
         VALUES ($1, $2, $3)
         ON CONFLICT (problem_id, position) DO UPDATE SET content_md = EXCLUDED.content_md`,
        [problemId, index + 1, content],
      );
    }

    for (const [language, code] of Object.entries(problem.solutions)) {
      await pool.query(
        `INSERT INTO problem_solutions (problem_id, language, kind, code, explanation_md)
         VALUES ($1, $2, 'OPTIMAL', $3, NULL)
         ON CONFLICT (problem_id, language, kind) DO UPDATE SET code = EXCLUDED.code`,
        [problemId, language, code],
      );
    }
  }

  await pool.query(
    `UPDATE companies c
     SET problem_count = counts.problem_count,
         easy_count = counts.easy_count,
         medium_count = counts.medium_count,
         hard_count = counts.hard_count,
         data_as_of = now()
     FROM (
       SELECT c.id,
              COUNT(cp.problem_id)::int AS problem_count,
              COUNT(cp.problem_id) FILTER (WHERE p.difficulty = 'EASY')::int AS easy_count,
              COUNT(cp.problem_id) FILTER (WHERE p.difficulty = 'MEDIUM')::int AS medium_count,
              COUNT(cp.problem_id) FILTER (WHERE p.difficulty = 'HARD')::int AS hard_count
       FROM companies c
       JOIN company_problems cp ON cp.company_id = c.id
       JOIN problems p ON p.id = cp.problem_id
       WHERE p.status = 'PUBLISHED' AND p.deleted_at IS NULL
       GROUP BY c.id
     ) counts
     WHERE c.id = counts.id`,
  );

  console.log(`Seeded ${companies.length} companies, ${topics.length} topics, and ${problems.length} starter problems`);
} catch (error) {
  console.error("Initial content seed failed:", error);
  process.exitCode = 1;
} finally {
  await pool.end();
}
