---
title: Upgrading Krkn Operator
description: Upgrade Krkn Operator between versions with Helm or OLM
weight: 10
operator_docs_version: v1.2.0
operator_docs_page_key: installation/upgrade
---

# Upgrading Krkn Operator <a href="/docs/krkn-operator/versions/v1.2.0/#permission-model"><span class="krkn-badge krkn-badge--admin">Admin</span></a>

How you upgrade depends on how you installed the operator — **Helm** (the OCI chart from Quay.io) or **OLM** (OperatorHub / OpenShift). Both paths are designed to upgrade in place and preserve existing runs and configuration.

---

## Before You Upgrade

1. **Read the release notes** for the version you are moving to — the [Releases & Roadmap](../releases/) page lists what each release changes, including breaking changes and deprecations.

2. **Check compatibility** — supported Kubernetes/OpenShift and ACM/OCM versions are listed on the [compatibility page](../compatibility/).

3. **Back up the operator configuration** — see [Backup and Restore](../administration/backup-restore/). The backup covers users, groups, cluster targets, credentials, workflows, and run history. Note that it does **not** include uploaded files or the JWT signing key.

4. **Record your current version and values**:

   ```bash
   RELEASE_NAME=krkn-operator
   RELEASE_NAMESPACE=krkn-operator-system
   helm list --namespace "$RELEASE_NAMESPACE"
   helm get values "$RELEASE_NAME" --namespace "$RELEASE_NAMESPACE" -o yaml > krkn-operator-values-backup.yaml
   ```

   You can also read the installed component versions from the console's top bar, or with `kubectl get krkncomponent -n "$RELEASE_NAMESPACE"`.

5. **Review the version-specific notes** below — some releases add Custom Resource Definitions (CRDs) that new features depend on.

---

## Upgrading with Helm

### Finding available versions

Chart versions track the operator release tags without the leading `v` — release `v1.2.0` is chart version `1.2.0`. To see what's available:

- Browse the chart tags on Quay: [krkn-operator chart repository](https://quay.io/repository/krkn-chaos/charts/krkn-operator?tab=tags)
- List them from the command line (requires `skopeo` or `crane`):

  ```bash
  skopeo list-tags docker://quay.io/krkn-chaos/charts/krkn-operator
  # or
  crane ls quay.io/krkn-chaos/charts/krkn-operator
  ```

- Check [GitHub releases](https://github.com/krkn-chaos/krkn-operator/releases) for the notes accompanying each version

Inspect a specific chart version before upgrading to see its `appVersion` and requirements:

```bash
helm show chart oci://quay.io/krkn-chaos/charts/krkn-operator --version 1.2.0
```

### Upgrading the release

Upgrade the existing release in place, pinning the chart version and layering your previous overrides on top of the new chart's defaults:

```bash
helm upgrade "$RELEASE_NAME" oci://quay.io/krkn-chaos/charts/krkn-operator \
  --version <target-version> \
  --namespace "$RELEASE_NAMESPACE" \
  --reset-then-reuse-values \
  --wait \
  --timeout 10m
```

{{% notice warning %}}
Do **not** use `--reuse-values` for cross-version upgrades. It replaces the new chart's default values with your last release's values, so values keys the new chart introduces (for example `krknAI` in 1.2.0) are missing entirely — templates referencing them fail with `nil pointer evaluating interface {}.enabled`. `--reset-then-reuse-values` starts from the new chart's defaults and applies your previous overrides on top. It requires Helm 3.13+; on older Helm, save your values first (`helm get values "$RELEASE_NAME" --namespace "$RELEASE_NAMESPACE" -o yaml > values.yaml`), edit in any new keys you need, and upgrade with `-f values.yaml` instead of a reuse flag.
{{% /notice %}}

### How CRDs are handled

Helm installs CRDs on a fresh install but never upgrades files in the chart's `crds/` directory on its own. The chart's upgrade hooks take care of it:

- A **pre-upgrade hook** snapshots legacy run fields and activates a migration guard. While the guard exists, run reconciliation is paused and run creation/mutation API endpoints return HTTP 503.
- A **post-upgrade hook** waits for the new Deployment, syncs the CRDs from the chart, completes any run migration, and removes the guard. The hooks have a six-minute deadline.

If a hook fails, the guard stays active. Inspect the hook logs (`kubectl get jobs -n "$RELEASE_NAMESPACE"`), fix the reported cause, and **re-run the same `helm upgrade` command** — it is safe to retry, and the hooks resume from their saved annotations. Do not remove the guard to bypass an incomplete migration.

### Verifying the upgrade

```bash
helm status "$RELEASE_NAME" --namespace "$RELEASE_NAMESPACE"
kubectl get pods -n "$RELEASE_NAMESPACE" -l app.kubernetes.io/name=krkn-operator
```

Then sign in to the console and check the component versions in the top bar. The operator's REST API also exposes them at `GET /api/v1/components`.

---

## Upgrading with OLM

When the operator is installed through OLM, updates are governed by the subscription's **channel** and **approval** mode:

| Setting | Behavior |
|---------|----------|
| Channel | `1.0.x` bundles use `stable-kubernetes` / `stable-ocp`; later lines use versioned channels such as `stable-kubernetes-1.1`. Maintenance releases on one line do not replace bundles from another line — move to the new channel explicitly to upgrade minor versions |
| Approval `Automatic` | OLM installs new bundle versions in the channel as they appear |
| Approval `Manual` | OLM stages the update; approve it from the subscription's upgrade status (`kubectl get subscription -n <namespace> -o yaml` shows the pending installPlan) |

Switching channels is the only path to a minor upgrade under the per-minor channel model. In the OpenShift console: **Installed Operators → Krkn Operator → Subscription → Update channel**. Or with kubectl:

```bash
kubectl patch subscription <subscription-name> -n <namespace> \
  --type merge -p '{"spec":{"channel":"stable-ocp-1.2"}}'
```

Once your catalog source contains the new channel's upgrade edge, OLM upgrades the operator in place. The 1.1.x → 1.2.0 edge was added to the upstream community catalogs in December 2026 — on older catalog snapshots, switching channels prompted an uninstall instead of an upgrade, so make sure your OpenShift version's catalog is current.

Stable releases are published to the public OperatorHub/OpenShift catalogs. Starting with the 1.2 release flow, pre-release tags publish bundle images for testing but are not submitted to catalogs — earlier pre-release bundles were (the 1.1.0 release candidates shipped in the versioned channels) — so `operator-sdk run bundle` is needed to test 1.2 release candidates.

---

## Version-Specific Notes

### 1.0.x → 1.1.x

The 1.1.x chart's upgrade hooks preserve existing custom resources while the CRDs update and legacy run fields migrate — upgrading with `helm upgrade` does not require deleting CRDs or recreating runs. While the migration guard exists, scenario and graph run creation and mutation requests return HTTP 503; if a hook fails, the guard stays active and the same `helm upgrade` command can be retried safely (hooks resume from saved migration annotations). The full walkthrough is preserved in the [v1.1.0 documentation](/docs/krkn-operator/versions/v1.1.0/installation/#upgrade-from-10x-to-110).

### 1.1.x → 1.2.0

Upgrade an existing Helm release in place — no CRD deletion or run recreation is required, and existing run data is preserved. Back up your configuration first (see [Before You Upgrade](#before-you-upgrade)).

1. Save the current Helm values for reference:

   ```bash
   helm get values "$RELEASE_NAME" --namespace "$RELEASE_NAMESPACE" -o yaml > krkn-operator-values-backup.yaml
   ```

2. Upgrade the release to chart version 1.2.0, layering your previous values over the new chart defaults:

   ```bash
   helm upgrade "$RELEASE_NAME" oci://quay.io/krkn-chaos/charts/krkn-operator \
     --version 1.2.0 \
     --namespace "$RELEASE_NAMESPACE" \
     --reset-then-reuse-values \
     --wait \
     --timeout 10m
   ```

   Use `--reset-then-reuse-values` (not `--reuse-values`) — the 1.2.0 chart introduces new values keys such as `krknAI` and `aiService`, and `--reuse-values` suppresses the new defaults, failing with `nil pointer evaluating interface {}.enabled`. If you are enabling Krkn AI on an existing PVC, pass the settings explicitly:

   ```bash
   helm upgrade krkn-operator oci://quay.io/krkn-chaos/charts/krkn-operator \
     --version 1.2.0 \
     -n krkn-operator-system \
     --reset-then-reuse-values \
     --set krknAI.enabled=true \
     --set aiService.storage.existingClaim=krkn-shared-file
   ```

   Values passed with `--set` or `-f` are stored on the release and automatically reused by future upgrades that use `--reset-then-reuse-values` — set them once. They are only lost if you upgrade **without** a reuse flag: Helm's default behavior resets to the chart's built-in defaults and discards previously configured values. Check what is stored with `helm get values "$RELEASE_NAME" --namespace "$RELEASE_NAMESPACE"`.

3. Check the release and operator pods:

   ```bash
   helm status "$RELEASE_NAME" --namespace "$RELEASE_NAMESPACE"
   kubectl get pods -n "$RELEASE_NAMESPACE" -l app.kubernetes.io/name=krkn-operator
   ```

**What the upgrade does:**

- A **pre-upgrade hook** (`…-crd-stage`) stages the CRD migration, and a **post-upgrade hook** (`…-crd-sync`) applies the updated CRDs from the chart's `crds/` directory after the new operator Deployment is ready. Both hook jobs have a six-minute deadline, and the `helm upgrade` command is safe to retry if a hook fails — the hooks resume from saved migration annotations. While the migration is in progress, scenario and graph run requests return HTTP 503.
- **New CRDs** — `KrknWorkspace` (scenario workspaces and rollback) and `KrknComponent` (component versions) are added, and the run CRDs gain resiliency-score baseline fields: `KrknScenarioRun` gains `resiliencyScoreBaseline`, and `KrknGraphRun` gains a `baseline` field in its score spec. Features that depend on the new fields (for example, score baselines) require the updated CRDs, so confirm the post-upgrade hook completed before using them.

**After the upgrade:**

- **Scenario rollback** — rollback runs need a pre-provisioned `ReadWriteMany` PVC in the operator namespace. The upgrade itself does not require one; provision it before enabling rollback on runs.
- **Helm values** — S3 backup storage and the Krkn AI service default to disabled in the chart. With `--reset-then-reuse-values` they stay off unless you previously enabled them or pass them explicitly (for example `--set krknAI.enabled=true`).

---

## Rolling Back

`helm rollback` restores the previous chart revision but does **not** revert CRD changes applied by the upgrade hooks. If you need to return to an older configuration state, restore from your backup (see [Backup and Restore](../administration/backup-restore/)) after rolling back the chart.

{{% notice info %}}
CRDs are intentionally left in place after `helm uninstall` to protect custom resources. To remove them entirely, use the labeled `kubectl delete crds` command in the [Uninstall](./#uninstall) section.
{{% /notice %}}

---

## Versioned Documentation

The website keeps snapshotted documentation for released operator versions under **Versions** (for example [v1.1.0](/docs/krkn-operator/versions/v1.1.0/)). If you are running an older operator, switch to its version in the navigation to read matching documentation.
