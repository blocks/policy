// Runs the packed @blocks/policy under `bun test`, imported by name from the
// installed tarball.
import { describe, expect, test } from "bun:test";
import * as exports from "@blocks/policy";
import { authorize, CurrentUser, can, NotAuthorizedError, Policy } from "@blocks/policy";

interface Post {
  authorId: string | null;
}

class PostPolicy extends Policy<Post> {
  update() {
    return this.user.isOwner(this.resource.authorId);
  }
  destroy() {
    return this.user.hasRole("admin");
  }
  preview() {
    return this.user.hasFlag("preview");
  }
  truthy() {
    return 1 as unknown as boolean;
  }
  async publish() {
    return true;
  }
  broken(): boolean {
    throw new Error("broken on purpose");
  }
}

const author = new CurrentUser({ id: "u1", role: "member" });
const admin = new CurrentUser({ id: "u2", role: "admin", flags: { preview: true } });
const post: Post = { authorId: "u1" };
// Names outside ActionOf, passed the way untyped callers (a router, a form) would.
const loose = (name: string) => name as "update";

test("exports exactly the five runtime values", () => {
  expect(Object.keys(exports).sort()).toEqual(["CurrentUser", "NotAuthorizedError", "Policy", "authorize", "can"]);
});

describe("CurrentUser", () => {
  test("roles", () => {
    expect(author.hasRole("member")).toBe(true);
    expect(author.hasRole("admin", "member")).toBe(true);
    expect(author.hasRole("admin")).toBe(false);
    expect(author.hasRole()).toBe(false);
  });

  test("ownership", () => {
    expect(author.isOwner("u1")).toBe(true);
    expect(author.isOwner("u2")).toBe(false);
    expect(author.isOwner(null)).toBe(false);
    expect(author.isOwner(undefined)).toBe(false);
    expect(author.isOwner("")).toBe(false);
  });

  test("flags", () => {
    expect(author.flags).toEqual({});
    expect(author.hasFlag("preview")).toBe(false);
    expect(admin.hasFlag("preview")).toBe(true);
    const odd = new CurrentUser({ id: "u3", role: "member", flags: { beta: "yes" as unknown as boolean } });
    expect(odd.hasFlag("beta")).toBe(false);
  });
});

describe("can", () => {
  test("allows only a method that returns exactly true", () => {
    const asAuthor = new PostPolicy(author, post);
    const asAdmin = new PostPolicy(admin, post);
    expect(asAuthor).toBeInstanceOf(Policy);
    expect(can(asAuthor, "update")).toBe(true);
    expect(can(asAuthor, "destroy")).toBe(false);
    expect(can(asAdmin, "update")).toBe(false);
    expect(can(asAdmin, "destroy")).toBe(true);
    expect(can(asAdmin, "preview")).toBe(true);
    expect(can(asAuthor, loose("truthy"))).toBe(false);
    expect(can(asAuthor, loose("publish"))).toBe(false);
    expect(can(asAuthor, loose("missing"))).toBe(false);
    expect(can(asAuthor, loose("user"))).toBe(false);
  });

  test("inherited names never allow", () => {
    const policy = new PostPolicy(author, post);
    for (const name of ["toString", "valueOf", "hasOwnProperty", "__proto__", "constructor"]) {
      expect(can(policy, loose(name))).toBe(false);
    }
  });

  test("errors in a policy method propagate", () => {
    const policy = new PostPolicy(author, post);
    expect(() => can(policy, "broken")).toThrow("broken on purpose");
    expect(() => authorize(policy, "broken")).toThrow("broken on purpose");
  });
});

describe("authorize", () => {
  test("returns when allowed and throws NotAuthorizedError when not", () => {
    const policy = new PostPolicy(author, post);
    expect(authorize(policy, "update")).toBeUndefined();
    let caught: unknown;
    try {
      authorize(policy, "destroy");
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(NotAuthorizedError);
    expect(caught).toBeInstanceOf(Error);
    const error = caught as NotAuthorizedError;
    expect(error.name).toBe("NotAuthorizedError");
    expect(error.policy).toBe("PostPolicy");
    expect(error.action).toBe("destroy");
    expect(error.message).toBe("PostPolicy does not allow destroy");
    expect(JSON.parse(JSON.stringify(error))).toEqual({ name: "NotAuthorizedError", policy: "PostPolicy", action: "destroy" });
  });
});
