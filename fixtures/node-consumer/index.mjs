// Runs the packed @blocks/policy under plain Node, imported by name from the
// installed tarball. Any wrong result throws, so the process exits non-zero.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import * as policy from "@blocks/policy";
import { authorize, CurrentUser, can, NotAuthorizedError, Policy } from "@blocks/policy";

assert.deepEqual(Object.keys(policy).sort(), ["CurrentUser", "NotAuthorizedError", "Policy", "authorize", "can"]);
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
  truthy() {
    return 1;
  }
  async publish() {
    return true;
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

// Policy and can
const post = { authorId: "u1" };
const asAuthor = new PostPolicy(author, post);
const asAdmin = new PostPolicy(admin, post);
assert.ok(asAuthor instanceof Policy);
assert.equal(asAuthor.update(), true);
assert.equal(can(asAuthor, "update"), true);
assert.equal(can(asAuthor, "destroy"), false);
assert.equal(can(asAdmin, "update"), false);
assert.equal(can(asAdmin, "destroy"), true);
assert.equal(can(asAdmin, "preview"), true);
assert.equal(can(asAuthor, "truthy"), false, "a truthy non-boolean denies");
assert.equal(can(asAuthor, "publish"), false, "an async action denies");
assert.equal(can(asAuthor, "missing"), false, "an unknown name denies");
assert.equal(can(asAuthor, "user"), false, "a non-function denies");
for (const inherited of ["toString", "valueOf", "hasOwnProperty", "__proto__", "constructor"]) {
  assert.equal(can(asAuthor, inherited), false, `${inherited} denies`);
}
assert.throws(() => can(asAuthor, "broken"), /broken on purpose/);

// authorize and NotAuthorizedError
assert.equal(authorize(asAuthor, "update"), undefined);
assert.throws(
  () => authorize(asAuthor, "destroy"),
  (error) => {
    assert.ok(error instanceof NotAuthorizedError);
    assert.ok(error instanceof Error);
    assert.equal(error.name, "NotAuthorizedError");
    assert.equal(error.policy, "PostPolicy");
    assert.equal(error.action, "destroy");
    assert.equal(error.message, "PostPolicy does not allow destroy");
    assert.deepEqual(JSON.parse(JSON.stringify(error)), { name: "NotAuthorizedError", policy: "PostPolicy", action: "destroy" });
    return true;
  },
);
assert.throws(() => authorize(asAuthor, "broken"), /broken on purpose/);
const direct = new NotAuthorizedError("PostPolicy", "update");
assert.equal(direct.message, "PostPolicy does not allow update");

console.log(`node ${process.version}: @blocks/policy ${version} passed`);
