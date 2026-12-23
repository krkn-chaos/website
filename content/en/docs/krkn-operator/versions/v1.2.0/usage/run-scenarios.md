---
title: Run Scenarios
description: Execute single chaos scenarios on target clusters
weight: 3
operator_docs_version: v1.2.0
operator_docs_page_key: usage/run-scenarios
---

# Run Scenarios <a href="/docs/krkn-operator/versions/v1.2.0/#permission-run"><span class="krkn-badge krkn-badge--run">Run</span></a>

Use the guided wizard to execute a chaos scenario on one or more target clusters in parallel.

<div class="krkn-video">
  <iframe src="https://www.youtube.com/embed/RwSCc1OBu9M" title="Run Scenarios Walkthrough" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>
<p class="krkn-operator-docs-video-caption">This walkthrough is retained with v1.2.0 documentation and may show an earlier interface.</p>
</div>

---

## Execution Flow

### 1. Select Target Clusters

Choose one or more clusters to run the scenario on. All selected clusters execute the scenario simultaneously.

### 2. Select Registry

Choose the container registry for scenario images:

| Registry | Description |
|----------|-------------|
| **Public** (Quay.io) | Default registry with all community scenarios |
| **Private** | Configured by admin, only mirrored scenarios available. Visibility controlled by group permissions |

For a disconnected target, follow [Mirror Signed Images](../../administration/mirroring-signed-images/) before selecting a private registry. Scenario signatures and any helper workload images must be available in the mirror.

### 3. Select Scenario

Browse and select a chaos scenario from the chosen registry.

### 4. Configure Parameters

Each scenario defines its own parameter set, divided into three categories:

| Category | Description |
|----------|-------------|
| **Mandatory** | Must be configured before execution. Not all scenarios have them |
| **Optional** | Fine-grained control over scenario behavior (label selectors, timing, filters) |
| **Global** | Framework-level settings (Elasticsearch, Prometheus, Cerberus integration). Applied only if modified from defaults |

When a scenario starts a helper workload, set its **`IMAGE`** parameter to the mirrored `workload-*` image URL. Selecting a private scenario registry does not change the workload image automatically. See [Mirror Signed Images](../../administration/mirroring-signed-images/) for an example.

#### Elasticsearch in Global Parameters

When configuring **Global** parameters, you can select a saved Elasticsearch endpoint to index scenario metrics and telemetry:

1. Expand the **Global** parameters section
2. Locate the **Elasticsearch** dropdown
3. Select from available saved configurations (configured by your [admin](../../administration/elasticsearch-management/))

{{% notice info %}}
You can **select** from saved Elasticsearch configurations but **cannot add** new ones. Contact your administrator to add additional Elasticsearch endpoints.
{{% /notice %}}

Selecting an Elasticsearch configuration automatically applies connection details (URL, index, credentials) without requiring manual input.

#### Load Cloud Credential

When a scenario declares cloud-related fields (`CLOUD_TYPE`, `AWS_*`, `AZURE_*`, and similar), a **Load Cloud Credential** section appears:

1. Open **Load Cloud Credential**
2. Select a saved credential from the dropdown (configured by your [admin](../../administration/cloud-credentials-management/))
3. Matching cloud fields become read-only and show masked placeholders (`••••••••`)
4. Fields belonging to **other** cloud providers are hidden from the form
5. Continue configuring non-cloud parameters as usual

The dropdown only lists credentials your group can access.

{{% notice info %}}
You can **select** from saved cloud credentials but **cannot create** new ones. Contact your administrator to add or rotate cloud credentials.
{{% /notice %}}

Selecting a credential stores only the credential **name** on the run (`cloudCredentialRef`). The console and API **strip** plaintext cloud environment variables from the payload so they cannot land in the Custom Resource. The operator injects secret values into the scenario pod via `SecretKeyRef`.

#### File Parameters

When a scenario declares a file-based parameter (for example `ALERTS_PATH` or `METRICS_PATH`), the field renders a **managed-file dropdown** instead of a free-text path:

1. Select a file previously uploaded through [File Management](../file-management/). The dropdown lists files visible to your group, with each option showing the file's **type** (for example `alerts`, or the derived `workflow`/`resiliency` labels) and **category colors** to help you find the right file. The operator mounts the selected file at the parameter's declared mount path and points the scenario at it — you never type a mount path.
2. Or keep **Use default (`<path>`)** to use the scenario image's built-in default file.

{{% notice info %}}
The default file ships inside the krkn scenario image — it is already present at the declared path when the scenario runs, so nothing needs to be uploaded or configured in [File Management](../file-management/) to use it. Select a managed file only when you want to replace the built-in default with your own.
{{% /notice %}}

{{% notice info %}}
Replaying or rerunning a past job leaves file parameters unset, so the scenario defaults apply. Select a file from the dropdown only if the replay should use a different one.
{{% /notice %}}

Additional behavior to be aware of:

- A file already mounted at a different path for another parameter cannot be selected again — each file is mounted at exactly one path per run
- If the scenario schema declares no mount path for a file parameter, the field shows a warning instead of a dropdown. Contact the scenario author, or enter a path manually if the field allows it
- Parameters declared as `file_base64` keep their direct upload control
- File-parameter dropdowns require scenario images that declare `type: file` with a `mount_path` in their parameter schema

#### Cluster-Populated Fields

Parameters that identify cluster objects — node names (for example `NODE_NAME`, `NODE_NAMES`), pod names, namespaces, PVC names, and VM names — render as **searchable dropdowns with values discovered from the selected target cluster**:

- Options are fetched read-only from the target cluster and cached briefly; use the field's refresh control to re-fetch
- You are not limited to the suggestions — you can still enter a custom value
- Fields masked by a loaded cloud credential show `***` instead of their real value
- Discovery requires the Run permission on the target cluster; if a discovery command is unavailable on a cluster, the field falls back to manual entry

### 5. Preview

Review a summary of all configured parameters before execution.

### 6. Run

Launch the scenario. You are redirected to the [Jobs](../jobs/) page where you can monitor the execution in real time.
