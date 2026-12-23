---
title: Scenario Workspaces & Rollback
description: Bind runs to PVC-backed workspaces and roll back failed scenarios
  from the console
weight: 8
operator_docs_version: v1.2.0
operator_docs_page_key: usage/workspaces-rollback
---

# Scenario Workspaces & Rollback

Scenario runs can bind to a **workspace** — shared storage backed by a PVC — and persist the rollback version files that krkn generates during execution. When a scenario leaves the cluster in an unwanted state, the retained files let you inspect and revert the changes from the console instead of undoing them by hand.

This is the operator-level companion to krkn's [versioned-file rollback mechanism](/docs/rollback-scenarios/): scenario images write human-readable version files during a run, the workspace persists them across pod restarts and attempts, and the operator uses them to execute a rollback later.

---

## Prerequisites (Admin)

The operator never creates, resizes, or deletes storage. Provision the backing PVC **before** publishing a workspace:

- **Bound**, **Filesystem** access mode, requesting **ReadWriteMany** (scenario pods run across nodes)
- Located in the **operator namespace**
- Scenario pods run as UID/GID `1001:1001` and write to new directories directly under the PVC root. A **setgid root** (`chown 1001:1001`, `chmod 2775`) passes group ownership down to the per-attempt directories

{{% notice warning %}}
Kubelet-created subdirectories can carry different ownership than the PVC root (for example `99:99` on NFS), which blocks the `1001:1001` pods from writing. With rollback enabled, the scenario pod pre-tests writability and fails fast with `rollback workspace is not writable` — fix the PVC root ownership and mode instead of disabling the feature.
{{% /notice %}}

---

## Publishing a Workspace (Admin)

1. Open **Settings → Workspaces** (admin only)
2. Select an eligible PVC — only Bound `ReadWriteMany`/`Filesystem` claims in the operator namespace are offered
3. Name the workspace and choose its visibility: available to **everyone** or to specific **groups**
4. Publish

Unpublishing a workspace removes its `KrknWorkspace` resource only — **data on the PVC is preserved**. Non-admin users never see PVC claim names; workspace references are visibility-filtered in run, replay, and workflow responses.

---

## Enabling Rollback on a Run

Scenario runs and Chaos Studio nodes expose a **workspace selector** and a **rollback switch**:

- A workspace can be selected without rollback (shared storage for scenario outputs)
- **Rollback requires a workspace** — the console warns when rollback is on but no workspace is selected

With rollback enabled:

- The run pins the workspace and backing PVC identity; each attempt writes to its own unique subdirectory under the PVC root, mounted at `/var/lib/krkn/workspace`
- **Orchestrator retries are disabled** for the run — every attempt is deliberate
- The scenario image must map the `ROLLBACK_VERSIONS_DIRECTORY` and `UUID` environment variables into its generated config; older images that don't will fail the run

---

## Inspecting and Executing a Rollback

Runs with rollback enabled show a **Rollback** item in the run's overflow menu, next to **Replay**:

1. Choose **Rollback** to inspect the retained version files — the operator launches a digest-pinned, read-only inspection pod against the original attempt's directory
2. When a run targeted multiple clusters or made several attempts, pick the cluster/attempt to roll back
3. Confirm — the operator creates a separate rollback run, grouped beneath the source run in the [Jobs](jobs/) list and marked **Rollback**

Keep in mind:

- Rollback availability is determined by the **retained files on the PVC**, not by the run's status
- Replaying a run keeps the original workspace and PVC identity, with a fresh subdirectory per attempt. If the PVC was deleted and recreated, replay is **rejected** rather than silently writing to a different claim
- View-only users cannot trigger inspection pods

{{% notice info %}}
See [Chaos Scenario Rollback](/docs/rollback-scenarios/) for how version files are generated, what they contain, and which scenario types support rollback.
{{% /notice %}}
