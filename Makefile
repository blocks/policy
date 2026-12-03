# Release @blocks/policy to npm from a verified revision of main.
#
#   make release          patch release (the default)
#   make release patch
#   make release minor
#   make release major
#
# Before releasing, describe the changes under "## Unreleased" in
# packages/policy/CHANGELOG.md and commit them. The release then:
#
#   1. preflight  checks you are on an up-to-date, clean main, logged in to npm,
#                 and the changelog has notes for the next version
#   2. version    bumps package.json, renames "## Unreleased" to the version,
#                 refreshes bun.lock and commits "Release @blocks/policy X.Y.Z"
#   3. verify     bun run verify on that commit (the full shipping gate)
#   4. pack       bun run pack, checks .pack/pack.json came from that clean commit,
#                 and tags vX.Y.Z with the tarball's SHA-256 and Git SHA
#   5. push       pushes the commit to main and the tag, atomically
#   6. publish    npm publish of the verified tarball in .pack/, with --access
#                 public (a scoped package is private by default and the
#                 manifest has no publishConfig)
#
# Each step is also a target (make release-verify, ...). If publishing fails
# after the push, fix the cause and run `make release-publish` to retry.
# With npm two-factor auth, pass the code: make release OTP=123456 (or
# make release-publish OTP=123456). Codes expire in about 30 seconds, so
# for a full release prefer letting it stop and then retrying the publish.

SHELL := /bin/bash

PKG := packages/policy
NAME := @blocks/policy
REMOTE := origin
BRANCH := main
BUMP_TYPES := patch minor major

BUMP ?= patch
ifneq ($(filter $(BUMP_TYPES),$(MAKECMDGOALS)),)
BUMP := $(filter $(BUMP_TYPES),$(MAKECMDGOALS))
endif

VERSION := node -p "require('./$(PKG)/package.json').version"

.DEFAULT_GOAL := help
.NOTPARALLEL:
.PHONY: help release release-preflight release-version release-verify release-pack release-push release-publish $(BUMP_TYPES)

help:
	@echo "make release [patch|minor|major]   verify, pack, tag, push and publish $(NAME) (default: patch)"

# `make release minor` passes "minor" as a goal; it only selects the bump.
$(BUMP_TYPES):
	@:

release:
	@start=$$(git rev-parse HEAD); \
	$(MAKE) --no-print-directory release-preflight release-version release-verify release-pack release-push release-publish BUMP="$(BUMP)" || { \
	  v=$$($(VERSION)); \
	  echo ""; \
	  echo "Release stopped."; \
	  if git merge-base --is-ancestor HEAD $(REMOTE)/$(BRANCH) 2>/dev/null && [ "$$(git rev-parse HEAD)" != "$$start" ]; then \
	    echo "  $$v is on $(REMOTE)/$(BRANCH) but not published. Fix the cause, then: make release-publish"; \
	  elif [ "$$(git rev-parse HEAD)" != "$$start" ]; then \
	    echo "  Nothing was pushed or published. To undo the local release commit and tag:"; \
	    echo "    git reset --hard $$start && git tag -d v$$v"; \
	  fi; \
	  exit 1; \
	}

release-preflight:
	@if [ "$(words $(BUMP))" != 1 ] || [ -z "$(filter $(BUMP_TYPES),$(BUMP))" ]; then \
	  echo "Choose one release type: make release [patch|minor|major]"; exit 1; fi
	@if [ "$$(git rev-parse --abbrev-ref HEAD)" != "$(BRANCH)" ]; then \
	  echo "Release from $(BRANCH), not $$(git rev-parse --abbrev-ref HEAD)."; exit 1; fi
	@if [ -n "$$(git status --porcelain)" ]; then \
	  echo "The working tree has changes. Commit or stash them first."; git status --short; exit 1; fi
	@git fetch --quiet $(REMOTE) $(BRANCH)
	@if ! git merge-base --is-ancestor $(REMOTE)/$(BRANCH) HEAD; then \
	  echo "$(BRANCH) is behind $(REMOTE)/$(BRANCH). Pull or rebase first."; exit 1; fi
	@if ! npm whoami >/dev/null 2>&1; then \
	  echo "Not logged in to the npm registry. Run: npm login"; exit 1; fi
	@next=$$(bun scripts/release-version.ts next $(BUMP)) || exit 1; \
	if git rev-parse -q --verify "refs/tags/v$$next" >/dev/null; then \
	  echo "Tag v$$next already exists."; exit 1; fi; \
	ahead=$$(git rev-list --count $(REMOTE)/$(BRANCH)..HEAD); \
	echo "Releasing $(NAME) $$($(VERSION)) -> $$next ($(BUMP)) as $$(npm whoami)"; \
	if [ "$$ahead" != 0 ]; then echo "  includes $$ahead local commit(s) not yet on $(REMOTE)/$(BRANCH)"; fi

release-version:
	@v=$$(bun scripts/release-version.ts apply $(BUMP)) && \
	bun install --silent && \
	git add $(PKG)/package.json $(PKG)/CHANGELOG.md bun.lock && \
	git commit --quiet -m "Release $(NAME) $$v" && \
	echo "Committed $$(git rev-parse --short HEAD): Release $(NAME) $$v"

release-verify:
	bun run verify

release-pack:
	bun run pack
	@v=$$($(VERSION)); \
	tarball=$$(bun scripts/release-version.ts pack) || exit 1; \
	sha256=$$(node -p "require('./.pack/pack.json').sha256"); \
	git tag -a "v$$v" -m "$(NAME) $$v" \
	  -m "Tarball: $$(basename $$tarball)" -m "SHA-256: $$sha256" -m "Git SHA: $$(git rev-parse HEAD)" && \
	echo "Tagged v$$v (sha256 $$sha256)"

release-push:
	@v=$$($(VERSION)); \
	git push --atomic $(REMOTE) HEAD:refs/heads/$(BRANCH) "refs/tags/v$$v"

release-publish:
	@v=$$($(VERSION)); \
	tarball=$$(bun scripts/release-version.ts pack) || exit 1; \
	git fetch --quiet $(REMOTE) $(BRANCH) "refs/tags/v$$v:refs/tags/v$$v" 2>/dev/null; \
	if ! git merge-base --is-ancestor HEAD $(REMOTE)/$(BRANCH); then \
	  echo "HEAD is not on $(REMOTE)/$(BRANCH). Push the release before publishing it."; exit 1; fi; \
	if [ "$$(git rev-parse -q --verify "v$$v^{commit}")" != "$$(git rev-parse HEAD)" ]; then \
	  echo "Tag v$$v does not point at HEAD."; exit 1; fi; \
	npm publish "$$tarball" --access public $(if $(OTP),--otp=$(OTP)) && \
	echo "Published $(NAME) $$v from $$(git rev-parse --short HEAD) ($$tarball)"
