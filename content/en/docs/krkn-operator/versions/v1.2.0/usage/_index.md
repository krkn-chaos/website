---
title: Usage
description: Operational features for running chaos experiments
weight: 3
operator_docs_version: v1.2.0
operator_docs_page_key: usage
---

# Usage

The operational features of Krkn Operator are available to all users, scoped by the permissions assigned to their group. This section covers the day-to-day workflow: running scenarios, designing workflows, monitoring jobs and managing files.

---

## Permission Summary

| Feature | Required Permission |
|---------|-------------------|
| View Jobs | <a href="/docs/krkn-operator/versions/v1.2.0/#permission-view"><span class="krkn-badge krkn-badge--view">View</span></a> |
| Cancel Jobs | <a href="/docs/krkn-operator/versions/v1.2.0/#permission-cancel"><span class="krkn-badge krkn-badge--cancel">Cancel</span></a> |
| Cluster Terminal | <a href="/docs/krkn-operator/versions/v1.2.0/#permission-run"><span class="krkn-badge krkn-badge--run">Run</span></a> |
| Run Scenarios | <a href="/docs/krkn-operator/versions/v1.2.0/#permission-run"><span class="krkn-badge krkn-badge--run">Run</span></a> |
| Chaos Studio | <a href="/docs/krkn-operator/versions/v1.2.0/#permission-run"><span class="krkn-badge krkn-badge--run">Run</span></a> |
| File Management | Group visibility |
| Visualize — browse dashboards | All authenticated users |
| Visualize — install/manage instances | Admin |
| Scenario Workspaces — publish/manage | Admin |
| Rollback — inspect and execute | <a href="/docs/krkn-operator/versions/v1.2.0/#permission-run"><span class="krkn-badge krkn-badge--run">Run</span></a> |
| Select Cloud Credentials | Group visibility (credentials managed by Admin) |
| <a href="/docs/krkn-operator/versions/v1.2.0/#permission-view"><span class="krkn-badge krkn-badge--view">View</span></a> | View jobs and Krkn AI run results |
| <a href="/docs/krkn-operator/versions/v1.2.0/#permission-run"><span class="krkn-badge krkn-badge--run">Run</span></a> | Run scenarios, use Chaos Studio and Cluster Terminal, and discover/start Krkn AI runs |
| <a href="/docs/krkn-operator/versions/v1.2.0/#permission-cancel"><span class="krkn-badge krkn-badge--cancel">Cancel</span></a> | Cancel or delete jobs; delete Krkn AI runs |
| Group visibility | Manage files and select cloud credentials available to your group |

{{% notice info %}}
Users only see data from their own group. A cluster-wide indicator shows the names of currently running scenarios across all groups, but without details.
{{% /notice %}}

---

## Features

- [Jobs](jobs/) — Monitor and inspect scenario execution results
- [Cluster Terminal](cluster-terminal/) — Explore target clusters with read-only commands
- [Run Scenarios](run-scenarios/) — Execute single chaos scenarios (including selecting saved cloud credentials)
- [Chaos Studio](chaos-studio/) — Design visual workflows with serial and parallel execution
- [File Management](file-management/) — Upload and manage configuration files
- [Job Categories & Resiliency Score Report](job-categories-resiliency-score-report/) — Group scenario runs and compare resiliency scores
- [Visualize](visualize/) — Deploy krkn-visualize (Grafana) on target clusters and browse its dashboards in the console
- [Scenario Workspaces & Rollback](workspaces-rollback/) — Bind runs to PVC-backed workspaces and revert failed scenarios
- [Krkn AI](krkn-ai/) — Explore experiments with AI, inspect results and replay a finding

Cloud credentials themselves are configured by administrators — see [Cloud Credentials Management](../administration/cloud-credentials-management/).
