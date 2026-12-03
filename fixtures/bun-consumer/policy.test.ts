// Runs the packed @blocks/policy under `bun test`, imported by name from the
// installed tarball.
import { describe, expect, test } from "bun:test";
import * as exports from "@blocks/policy";
import { CurrentUser, Policy } from "@blocks/policy";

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
  broken(): boolean {
    throw new Error("broken on purpose");
  }
}

const author = new CurrentUser({ id: "u1", role: "member" });
const admin = new CurrentUser({ id: "u2", role: "admin", flags: { preview: true } });
const post: Post = { authorId: "u1" };

test("exports exactly the two runtime values", () => {
  expect(Object.keys(exports).sort()).toEqual(["CurrentUser", "Policy"]);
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

describe("Policy", () => {
  test("an action is a method called on the policy", () => {
    const asAuthor = new PostPolicy(author, post);
    const asAdmin = new PostPolicy(admin, post);
    expect(asAuthor).toBeInstanceOf(Policy);
    expect(asAuthor.update()).toBe(true);
    expect(asAuthor.destroy()).toBe(false);
    expect(asAdmin.update()).toBe(false);
    expect(asAdmin.destroy()).toBe(true);
    expect(asAdmin.preview()).toBe(true);
    expect(new PostPolicy(author, { authorId: null }).update()).toBe(false);
  });

  test("adds no methods of its own", () => {
    expect(Object.getOwnPropertyNames(Policy.prototype)).toEqual(["constructor"]);
  });

  test("errors in a policy method propagate", () => {
    expect(() => new PostPolicy(author, post).broken()).toThrow("broken on purpose");
  });
});
