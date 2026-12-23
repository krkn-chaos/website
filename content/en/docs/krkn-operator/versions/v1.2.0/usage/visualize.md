---
title: Visualize
description: Deploy krkn-visualize on target clusters and browse its Grafana
  dashboards directly from the console
weight: 7
operator_docs_version: v1.2.0
operator_docs_page_key: usage/visualize
---

# Visualize

The **Visualize** page embeds [krkn-visualize](/docs/krkn-visualize/) — a Grafana instance pre-loaded with chaos and cluster dashboards — directly into the console. Instead of switching to a separate Grafana URL, you can analyze scenario results and cluster health metrics from the same UI you use to run experiments.

Visualize has two parts:

- **Browsing dashboards** — available to all users from the **Visualize** navigation item
- **Installing and managing krkn-visualize instances** — admin-only, from **Settings → krkn-visualize**

---

## Browsing Dashboards

1. Navigate to **Visualize** from the main navigation
2. Select a **krkn-visualize instance** — only instances in `Ready` state are selectable (one instance per target cluster)
3. Select a **dashboard** — dashboards are grouped by Grafana folder (**Chaos**, **General**, **k8s**); the first dashboard is auto-selected so panels load immediately
4. The dashboard renders embedded in the console, with the variables row and time range picker visible so you can filter Chaos dashboards by run UUID without leaving the page

Use the **Refresh** button to reload the embedded dashboard, or the external link icon to open it in Grafana directly.

{{% notice info %}}
The embedded view uses Grafana's kiosk mode with anonymous Viewer access — no Grafana credentials are needed to browse dashboards in the console. Sign in to Grafana directly (as the admin user) to edit dashboards or import new ones.
{{% /notice %}}

See [krkn-visualize dashboards](/docs/krkn-visualize/#dashboards-by-category) for the full catalog of dashboards and which scenario types each one covers.

---

## Installing krkn-visualize

Administrators install and manage krkn-visualize instances from **Settings → krkn-visualize**. Each instance deploys Grafana with the chaos dashboards and its datasources onto a target cluster.

### Installation Form

| Field | Required | Description |
|-------|----------|-------------|
| Instance Name | Yes | A unique name for the instance (e.g. `my-krkn-visualize`) |
| Target Clusters | Yes | One or more target clusters; only clusters in ready state can be selected. Configure clusters in the **Settings → Cluster Targets** tab first |
| Namespace | No | Namespace for the deployment — defaults to `krkn-visualize` |
| Elasticsearch Configuration | No | A saved Elasticsearch endpoint to wire the per-run chaos datasource; can also be configured manually later. Endpoints are managed in [Elasticsearch Management](/docs/krkn-operator/versions/v1.2.0/administration/elasticsearch-management/); see [Elasticsearch](/docs/krkn/elastic/) for indexing krkn run data |
| Grafana Admin Password | Yes | Password for the Grafana `admin` user |
| Prometheus Configuration | No | **Auto-detect Prometheus (OpenShift)** uses the cluster's built-in monitoring; otherwise provide a Prometheus URL and optional bearer token |

### Instance Lifecycle

Instances move through the following statuses:

- **Pending** — the request was accepted and the deployment job is being created
- **Installing** — the deployment job is running on the target cluster
- **Ready** — Grafana is up, the Route is exposed, and the instance is selectable in the Visualize page
- **Failed** — the deployment job failed; the error message and job logs are available from the instance's action menu

Administrators can view deployment logs and delete an instance from the **krkn-visualize** tab. Deleting an instance tears down Grafana and the associated resources on the target cluster.

---

## How It Works

When an instance is created, the operator launches a Kubernetes Job in the operator's namespace that runs the [krkn-visualize deploy image](https://quay.io/krkn-chaos/krkn-visualize) (`krknctl visualize`) against the selected target cluster using that target's kubeconfig:

- **Deployment** — Grafana (11.6.0 or newer) is deployed with the chaos dashboards and the Elasticsearch and Prometheus datasources pre-configured
- **Exposure** — on OpenShift, a Route named `krkn-visualize` exposes Grafana; the console reads the assigned host to build the instance URL
- **State tracking** — instance configuration and status are stored in ConfigMaps in the operator namespace, and a dedicated controller reconciles the deployment jobs
- **Dashboard listing** — the operator proxies Grafana's search API to list the dashboards installed in each instance, so the console's dashboard picker always reflects what is actually deployed

Installation and deletion requests are restricted to administrators; all authenticated users can browse the dashboards of `Ready` instances.
