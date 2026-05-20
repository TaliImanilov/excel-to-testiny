export interface StepParts {
  action: string | null;
  result: string;
}

export function parseStepString(a: string, e: string): StepParts {
  const colonIndex = e.indexOf(":");
  if (colonIndex === -1) {
    return { action: a, result: e };
  }
  return {
    action: e.slice(0, colonIndex + 1), // includes the ":"
    result: e.slice(colonIndex + 1),
  };
}
