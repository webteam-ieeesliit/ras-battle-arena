/**
 * Automatic checks for IMPLEMENTATION_RULES.md. They read the source code, so a
 * pull request that breaks a rule fails the required `verify` check.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";

const SRC = join(__dirname, "..", "src");
/** The query helpers themselves pass the SQL through. */
const SQL_EXEMPT = ["lib/db/client.ts"];
/** Actions that take no input and need no guard. */
const OPEN_ACTIONS = ["signOut"];

type Source = { path: string; text: string; tree: ts.SourceFile };

const files: Source[] = readdirSync(SRC, { recursive: true, encoding: "utf8" })
  .filter((name) => /\.(ts|tsx|js|jsx|mjs)$/.test(name) && !name.endsWith(".d.ts"))
  .map((name) => {
    const full = join(SRC, name);
    const text = readFileSync(full, "utf8");
    return {
      path: relative(SRC, full).replace(/\\/g, "/"),
      text,
      tree: ts.createSourceFile(full, text, ts.ScriptTarget.Latest, true),
    };
  });

const isServerActions = (f: Source) => /^\s*(\/\*[\s\S]*?\*\/\s*)?["']use server["']/.test(f.text);

/** Exported functions of a file, with their source text. */
function exportedFunctions(file: Source) {
  const found: { name: string; body: string; takesInput: boolean }[] = [];
  const exported = (node: ts.Node) =>
    ts.canHaveModifiers(node) &&
    ts.getModifiers(node)?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword);
  for (const node of file.tree.statements) {
    if (!exported(node)) continue;
    if (ts.isFunctionDeclaration(node) && node.name) {
      found.push({ name: node.name.text, body: node.getText(), takesInput: node.parameters.length > 0 });
    } else if (ts.isVariableStatement(node)) {
      for (const d of node.declarationList.declarations) {
        const init = d.initializer;
        if (init && (ts.isArrowFunction(init) || ts.isFunctionExpression(init))) {
          found.push({ name: d.name.getText(), body: init.getText(), takesInput: init.parameters.length > 0 });
        }
      }
    }
  }
  return found;
}

/** Calls whose SQL argument is built rather than written out. */
export function unsafeSql(tree: ts.SourceFile): string[] {
  const bad: string[] = [];
  const walk = (node: ts.Node) => {
    if (ts.isCallExpression(node)) {
      const callee = node.expression;
      const name = ts.isIdentifier(callee)
        ? callee.text
        : ts.isPropertyAccessExpression(callee)
          ? callee.name.text
          : "";
      const sql = node.arguments[0];
      if ((name === "query" || name === "q") && sql && !ts.isStringLiteralLike(sql)) {
        const { line } = tree.getLineAndCharacterOfPosition(node.getStart());
        bad.push(`line ${line + 1}`);
      }
    }
    ts.forEachChild(node, walk);
  };
  walk(tree);
  return bad;
}

const problems = (check: (file: Source) => string[]) =>
  files.flatMap((file) => check(file).map((p) => `${file.path}: ${p}`));

describe("implementation rules", () => {
  it("reads the source tree", () => {
    expect(files.length).toBeGreaterThan(20);
  });

  it("R2: SQL is written out, with values passed as parameters", () => {
    const sample = (code: string) =>
      unsafeSql(ts.createSourceFile("s.ts", code, ts.ScriptTarget.Latest, true)).length;
    expect(sample("query(`select * from t where a = ${a}`)")).toBe(1);
    expect(sample("q('select ' + column)")).toBe(1);
    expect(sample("client.query(sql)")).toBe(1);
    expect(sample("query('select * from t where a = $1', [a])")).toBe(0);

    expect(problems((f) => (SQL_EXEMPT.includes(f.path) ? [] : unsafeSql(f.tree)))).toEqual([]);
  });

  it("R1: admin pages, actions and routes check who is asking", () => {
    expect(
      problems((f) => {
        if (!f.path.startsWith("app/admin/") || f.path.startsWith("app/admin/login/")) return [];
        if (f.path.endsWith("/page.tsx")) {
          return /requireAdminPage\(|<Placeholder\b/.test(f.text) ? [] : ["page has no requireAdminPage"];
        }
        if (isServerActions(f) || f.path.endsWith("/route.ts")) {
          return exportedFunctions(f)
            .filter((fn) => !fn.body.includes("requireAdmin("))
            .map((fn) => `${fn.name} has no requireAdmin`);
        }
        return [];
      })
    ).toEqual([]);
  });

  it("R4: public actions and routes are rate limited", () => {
    expect(
      problems((f) => {
        const route = /^app\/.*route\.ts$/.test(f.path);
        if (!route && !isServerActions(f)) return [];
        return exportedFunctions(f)
          .filter((fn) => !OPEN_ACTIONS.includes(fn.name))
          .filter((fn) => !/requireAdmin\(|allowAttempt\(/.test(fn.body))
          .map((fn) => `${fn.name} has neither requireAdmin nor allowAttempt`);
      })
    ).toEqual([]);
  });

  it("R3: actions that take input validate it with zod", () => {
    expect(
      problems((f) =>
        isServerActions(f)
          ? exportedFunctions(f)
              .filter((fn) => fn.takesInput && !/\.(safeParse|parse|safeParseAsync)\(/.test(fn.body))
              .map((fn) => `${fn.name} does not call safeParse`)
          : []
      )
    ).toEqual([]);
  });

  it("R5 and R7: no public secrets, raw HTML or eval", () => {
    expect(
      problems((f) =>
        [
          /NEXT_PUBLIC_\w*(SECRET|TOKEN|PASSWORD|DATABASE|PRIVATE|API_KEY)/,
          /dangerouslySetInnerHTML/,
          /\beval\(|new Function\(/,
          /postgres(ql)?:\/\/[^\s"'`]+:[^\s"'`]+@/,
        ]
          .filter((pattern) => pattern.test(f.text))
          .map((pattern) => `matches ${pattern}`)
      )
    ).toEqual([]);
  });
});
