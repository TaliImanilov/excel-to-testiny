//only mashsh atom left OMGGGGGGG
const BASE_URL = "https://app.testiny.io/api/v1";
let apiKey = process.env.TESTINY_API_KEY ?? "";

// Overrides the API key at runtime (used when the key is supplied from the web UI).
export function setApiKey(key: string): void {
  apiKey = key;
}

// ─── Interfaces ───────────────────────────────────────────────────────────────

export interface Step {
  action?: string;
  expectedResult?: string;
}

export interface TestCaseOptions {
  precondition?: string;
  folderId?: number;
}

export interface Row {
  title?: string | null;
  action?: string | null;
  expectedResult?: string | null;
  precondition?: string | null;
}

export interface TestCase {
  title?: string;
  precondition?: string;
  steps?: Step[];
  options?: TestCaseOptions;
}

// The building-block actions the web UI can assign to each case.
export type ActionId =
  | "folderTop"
  | "folderSub"
  | "folderSubAct"
  | "folderForTC"
  | "newTCtitle"
  | "newTCaction"
  | "stepAction"
  | "stepExpected"
  | "stepBoth";

// Maps a case key (T / A / E / TA / TE / AE / TAE) to an ordered list of actions.
export type Mapping = Record<string, ActionId[]>;

// The default mapping — mirrors the behavior previously hard-coded in the switch.
export const DEFAULT_MAPPING: Mapping = {
  T: ["folderTop"],
  A: ["stepAction"],
  E: ["stepExpected"],
  TA: ["newTCtitle", "stepAction"],
  TE: ["folderSub", "newTCtitle", "stepExpected"],
  AE: ["stepBoth"],
  TAE: ["newTCtitle", "stepBoth"],
  "": [],
};

// ─── Private helpers ──────────────────────────────────────────────────────────

function randomId(): string {
  return Math.random().toString(36).slice(2, 8);
}

function buildSlateParagraph(text: string): string {
  return JSON.stringify({
    t: "slate",
    v: 1,
    c: [{ t: "p", children: [{ text }] }],
  });
}

function buildSlateSteps(steps: Step[]): string {
  if (steps.length === 0) return buildSlateParagraph("");
  return JSON.stringify({
    t: "slate",
    v: 1,
    c: [
      {
        t: "t",
        columns: 2,
        children: steps.map((s) => ({
          t: "tr",
          rid: randomId(),
          children: [
            { t: "td", children: [{ t: "p", children: [{ text: s.action ?? "" }] }] },
            { t: "td", children: [{ t: "p", children: [{ text: s.expectedResult ?? "" }] }] },
          ],
        })),
      },
    ],
  });
}

async function request<T>(path: string, method: "GET" | "POST", body?: unknown): Promise<T> {
  if (!apiKey) throw new Error("Testiny API key is not set");
  const response = await fetch(`${BASE_URL}/${path}`, {
    method,
    headers: { "Content-Type": "application/json", "X-Api-Key": apiKey },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!response.ok) throw new Error(`Testiny API error ${response.status}: ${await response.text()}`);
  return response.json() as Promise<T>;
}

export async function createFolder(title: string, parentFolderId?: number): Promise<number> {
  const folder = await request<{ id: number }>("testcase-folder", "POST", {
    title,
    project_id: 1,
    testcase_folder_parent_id: parentFolderId ?? 0,
  });
  return folder.id;
}

async function addToFolder(testcaseId: number, folderId: number): Promise<void> {
  await request("testcase-folder/mapping/bulk/testcase_folder:testcase?op=add", "POST", [
    { ids: { testcase_folder_id: folderId, testcase_id: testcaseId } },
  ]);
}

function mergeCases(cases: TestCase[]): TestCase[] {
  const merged: TestCase[] = [];
  for (const c of cases) {
    const isExpectedResultOnly = !c.title && (c.steps ?? []).every((s) => !s.action);
    if (isExpectedResultOnly && merged.length > 0) {
      const prev = merged[merged.length - 1];
      merged[merged.length - 1] = {
        ...prev,
        steps: [...(prev.steps ?? []), ...(c.steps ?? [])],
      };
    } else {
      merged.push({ ...c, steps: [...(c.steps ?? [])] });
    }
  }
  return merged;
}

// ─── Public exports ───────────────────────────────────────────────────────────

export async function createFromRows(rows: Row[], defaultFolderId?: number, mapping: Mapping = DEFAULT_MAPPING) {
  let topFolderId: number | undefined = defaultFolderId;
  let currentFolderId: number | undefined = defaultFolderId;
  let currentFolderName = "";
  let pending: { title: string; steps: Step[]; folderId?: number; precondition?: string } | null = null;

  async function flushPending() {
    if (!pending) return;
    const result = await createTestCase(pending.title, pending.steps, {
      folderId: pending.folderId,
      precondition: pending.precondition,
    });
    console.log(`Test case: ${pending.title} (TC-${result.id})`);
    pending = null;
  }

  // Creates a top-level, sub, or super-sub folder and updates the current folder context
  async function newFolder(name: string, type: "top" | "sub" | "super-sub") {
    await flushPending();
    const parentId = type === "top" ? defaultFolderId
      : type === "sub" ? topFolderId
        : currentFolderId;     // super-sub goes inside the current sub-folder
    const folderId = await createFolder(name, parentId);
    if (type === "top") topFolderId = folderId;
    currentFolderId = folderId;
    currentFolderName = name;
    const label = type === "top" ? "Folder" : type === "sub" ? "Sub-folder" : "Super-sub-folder";
    console.log(`${label}: ${name}`);
  }

  // Creates a dedicated folder inside the current folder to hold a single test case
  async function createFolderForTestCase(name: string): Promise<number> {
    await flushPending();
    return createFolder(name, currentFolderId);
  }

  // Queues a new empty test case, placed in the given folder (defaults to current)
  async function startNewEmptyTestCase(title: string, folderId = currentFolderId, precondition?: string) {
    await flushPending();
    pending = {
      title,
      steps: [],
      folderId,
      precondition,
    };
  }

  // Appends a step to the pending test case — action, expectedResult, or both (creates pending if none exists)
  function appendStep(action?: string | null, expectedResult?: string | null) {
    if (!pending) {
      pending = { title: currentFolderName, steps: [], folderId: currentFolderId };
    }
    pending.steps.push({
      action: action ?? undefined,
      expectedResult: expectedResult ?? undefined,
    });
  }

  // Executes a single mapped action against the current row.
  async function execAction(id: ActionId, row: Row) {
    switch (id) {
      case "folderTop": await newFolder(row.title!, "top"); break;
      case "folderSub": await newFolder(row.title!, "sub"); break;
      case "folderSubAct": await newFolder(row.action!, "sub"); break;
      case "folderForTC": currentFolderId = await createFolderForTestCase(row.title!); break;
      case "newTCtitle": await startNewEmptyTestCase(row.title!, currentFolderId, row.precondition ?? undefined); break;
      case "newTCaction": await startNewEmptyTestCase(row.action!, currentFolderId, row.precondition ?? undefined); break;
      case "stepAction": appendStep(row.action, null); break;
      case "stepExpected": appendStep(null, row.expectedResult); break;
      case "stepBoth": appendStep(row.action, row.expectedResult); break;
    }
  }

  for (const row of rows) {
    const hasTitle = !!(row.title?.trim());
    const hasAction = !!(row.action?.trim());
    const hasExpected = !!(row.expectedResult?.trim());
    const key = `${hasTitle ? "T" : ""}${hasAction ? "A" : ""}${hasExpected ? "E" : ""}`;

    for (const id of mapping[key] ?? []) {
      await execAction(id, row);
    }
  }

  await flushPending();
}

export async function createTestCases(cases: TestCase[], defaultFolderId?: number) {
  const results: { id: number }[] = [];
  let lastFolderId: number | undefined = defaultFolderId;
  for (const c of mergeCases(cases)) {
    const folderId = c.options?.folderId ?? lastFolderId;
    if (folderId) lastFolderId = folderId;
    const firstAction = (c.steps ?? [])[0]?.action;
    const title = c.title ?? firstAction ?? "";
    const steps = (c.steps ?? []).map((s, i) => ({
      ...s,
      action: s.action ?? (i === 0 ? title : ""),
    }));
    const result = await createTestCase(title, steps, { ...c.options, folderId, precondition: c.precondition });
    results.push(result);
    console.log(`Created: ${title || "(no title)"} (TC-${result.id})`);
  }
  return results;
}

export async function createTestCase(title: string, steps: Step[], options: TestCaseOptions = {}) {
  const testCase = await request<{ id: number }>("testcase", "POST", {
    title,
    precondition_text: buildSlateParagraph(options.precondition ?? title),
    content_text: buildSlateSteps(steps),
    template: "STEPS",
    project_id: 1,
    cf__automated: false,
    cf__humantestable: true,
  });

  if (options.folderId) {
    await addToFolder(testCase.id, options.folderId);
  }

  return testCase;
}
