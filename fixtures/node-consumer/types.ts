// Typechecked against the installed package's declarations, once with
// moduleResolution "nodenext" and once with "bundler". Never run.
import { CurrentUser, type CurrentUserData, Policy } from "@blocks/policy";

interface Post {
  authorId: string | null;
}

// A policy with the default user.
class PostPolicy extends Policy<Post> {
  update(): boolean {
    return this.user.isOwner(this.resource.authorId);
  }
  destroy(): boolean {
    return this.user.hasRole("admin");
  }
  async publish(): Promise<boolean> {
    return true;
  }
  share(to: string): boolean {
    return to.length > 0;
  }
}

const user = new CurrentUser({ id: "u1", role: "member" });
// With the defaults any role and flag name is accepted.
user.hasRole("admin", "anything");
user.hasFlag("any-flag");

const post: Post = { authorId: "u1" };
const policy = new PostPolicy(user, post);
const allowed: boolean = policy.update();
const pending: Promise<boolean> = policy.publish();
const shared: boolean = policy.share("u2");
// @ts-expect-error the user is protected
policy.user;
// @ts-expect-error the resource is protected
policy.resource;
// @ts-expect-error a misspelled action does not compile
policy.updaet();

// A typed user, extended with a field.
type Role = "teacher" | "school_admin";
type Flag = "unified-import-alpha";

class AppUser extends CurrentUser<Role, Flag> {
  readonly schoolId: string;
  constructor(data: CurrentUserData<Role, Flag> & { schoolId: string }) {
    super(data);
    this.schoolId = data.schoolId;
  }
}

const data: CurrentUserData<Role, Flag> = { id: "u2", role: "teacher", flags: { "unified-import-alpha": true } };
const teacher = new AppUser({ ...data, schoolId: "s1" });
teacher.hasRole("teacher", "school_admin");
teacher.hasFlag("unified-import-alpha");
// @ts-expect-error a misspelled role does not compile
teacher.hasRole("techer");
// @ts-expect-error a misspelled flag does not compile
teacher.hasFlag("unified-import-beta");
// @ts-expect-error a role outside the union does not compile
new AppUser({ id: "u3", role: "parent", schoolId: "s1" });

interface School {
  id: string;
}

abstract class AppPolicy<TResource> extends Policy<TResource, AppUser> {}

class SchoolPolicy extends AppPolicy<School> {
  manage(): boolean {
    return this.user.hasRole("school_admin") && this.user.schoolId === this.resource.id;
  }
}

const school: School = { id: "s1" };
const managed: boolean = new SchoolPolicy(teacher, school).manage();

// A subclass instance is accepted by a policy declared with the default user.
const asDefault: boolean = new PostPolicy(teacher, post).update();

export { allowed, asDefault, managed, pending, shared };
