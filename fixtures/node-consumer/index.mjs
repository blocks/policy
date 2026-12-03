// Runs the packed @blocks/policy under plain Node, imported by name from the
// installed tarball. Any wrong result throws, so the process exits non-zero.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import * as policy from "@blocks/policy";
import { CurrentUser, Policy } from "@blocks/policy";

assert.deepEqual(Object.keys(policy).sort(), ["CurrentUser", "Policy"]);
const { version } = createRequire(import.meta.url)("@blocks/policy/package.json");

class PostPolicy extends Policy {
  update() {
    return this.user.isOwner(this.resource.authorId);
  }
  destroy() {
    return this.user.hasRole("admin");
  }
  preview() {
    return this.user.hasFlag("preview");
  }
  broken() {
    throw new Error("broken on purpose");
  }
}

// CurrentUser
const author = new CurrentUser({ id: "u1", role: "member" });
const admin = new CurrentUser({ id: "u2", role: "admin", flags: { preview: true, beta: "yes" } });
assert.equal(author.id, "u1");
assert.equal(author.role, "member");
assert.deepEqual(author.flags, {});
assert.equal(author.hasRole("member"), true);
assert.equal(author.hasRole("admin", "member"), true);
assert.equal(author.hasRole("admin"), false);
assert.equal(author.hasRole(), false);
assert.equal(author.isOwner("u1"), true);
assert.equal(author.isOwner("u2"), false);
assert.equal(author.isOwner(null), false);
assert.equal(author.isOwner(undefined), false);
assert.equal(author.isOwner(""), false);
assert.equal(author.hasFlag("preview"), false);
assert.equal(admin.hasFlag("preview"), true);
assert.equal(admin.hasFlag("beta"), false);

// Policy: an action is a method called on the policy
const post = { authorId: "u1" };
const asAuthor = new PostPolicy(author, post);
const asAdmin = new PostPolicy(admin, post);
assert.ok(asAuthor instanceof Policy);
assert.deepEqual(Object.getOwnPropertyNames(Policy.prototype), ["constructor"]);
assert.equal(asAuthor.update(), true);
assert.equal(asAuthor.destroy(), false);
assert.equal(asAdmin.update(), false);
assert.equal(asAdmin.destroy(), true);
assert.equal(asAdmin.preview(), true);
assert.equal(asAuthor.preview(), false);
assert.equal(new PostPolicy(author, { authorId: null }).update(), false);
assert.throws(() => asAuthor.broken(), /broken on purpose/);

console.log(`node ${process.version}: @blocks/policy ${version} passed`);
