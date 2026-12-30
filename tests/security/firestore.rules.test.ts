import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

/**
 * Static and structural verification of Firestore & Storage Security Rules.
 * Full emulator execution test can run via Firebase Emulator Suite when installed.
 */
describe("security-rules-verification", () => {
  const rulesPath = resolve(process.cwd(), "firestore.rules");
  const rulesText = readFileSync(rulesPath, "utf8");

  it("enforces owner UID isolation on all user collections and denies public wildcards", () => {
    expect(rulesText).toContain("function isOwner(uid)");
    expect(rulesText).toContain("return isSignedIn() && request.auth.uid == uid;");
    expect(rulesText).toContain("allow read: if isOwner(uid);");
    expect(rulesText).not.toContain("allow read, write: if true");
    expect(rulesText).not.toContain("allow write: if true");
  });

  it("protects admin roles, audit logs, and aggregate analytics from client tampering", () => {
    expect(rulesText).toContain('request.auth.token.role == "admin"');
    expect(rulesText).toContain("match /systemAuditLogs/{logId}");
    expect(rulesText).toContain("allow write: if false;");
    expect(rulesText).toContain('request.resource.data.computedBy == "client_budget_mode"');
  });

  it("enforces role-based authorization on Family Workspaces and scopes Business/Vault docs to owner", () => {
    expect(rulesText).toContain("match /familyWorkspaces/{workspaceId}");
    expect(rulesText).toContain('familyRole(resource.data) in ["owner", "editor"]');
    expect(rulesText).toContain("match /familyInviteIndex/{inviteCode}");
    expect(rulesText).toContain("allow list: if false;");
    expect(rulesText).toContain("request.resource.data.memberUids.hasAll(resource.data.memberUids)");
    expect(rulesText).toContain("match /businessInvoices/{docId}");
    expect(rulesText).toContain("match /vaultDocuments/{docId}");
    expect(rulesText.toLowerCase()).not.toContain("judge");
  });
});
