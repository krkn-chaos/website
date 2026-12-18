---
title: Usage
weight: 1
---


## Commands:
Commands are grouped by action and may include one or more subcommands to further define the specific action.

### `list <subcommand>`:

- #### `available`:
    Builds a list of all the available scenarios in krkn-hub

    ```bash
    % krknctl list available
    ```

    | Name | Size | Digest | Last Modified | 
    | -------- | --- | ------- | --------- |
    | network-chaos | ** | sha256:** | 2025-01-01 00:00:00+0000 +0000 |
    | service-disruption-scenarios | ** | sha256:** | 2025-01-01 00:00:00+0000 +0000 |
    | node-memory-hog | ** | sha256:** | 2025-01-01 00:00:00+0000 +0000 |
    | application-outages | ** | sha256:** | 2025-01-01 00:00:00+0000 +0000 |
    | node-cpu-hog| ** | sha256:** | 2025-01-01 00:00:00+0000 +0000 |
    | time-scenarios | **  | sha256:** | 2025-01-01 00:00:00+0000 +0000 |
    | node-scenarios| ** |sha256:** | 2025-01-01 00:00:00+0000 +0000 |
    | service-hijacking| ** | sha256:** | 2025-01-01 00:00:00+0000 +0000 |
    | pvc-scenarios | **  | sha256:** | 2025-01-01 00:00:00+0000 +0000 |
    | chaos-recommender| ** | sha256:** | 2025-01-01 00:00:00+0000 +0000 |
    | syn-flood | **  | sha256:** | 2025-01-01 00:00:00+0000 +0000 |
    | container-scenarios| ** | sha256:** |  2025-01-01 00:00:00+0000 +0000 |
    | pod-network-chaos| ** | sha256:** |  2025-01-01 00:00:00+0000 +0000 |
    | pod-scenarios | **  | sha256:** |  2025-01-01 00:00:00+0000 +0000 |
    | node-io-hog | **  | sha256:** |  2025-01-01 00:00:00+0000 +0000 |
    | power-outages | **  | sha256:** |  2025-01-01 00:00:00+0000 +0000 |
    | zone-outages| ** | sha256:** |  2025-01-01 00:00:00+0000 +0000 |
    | dummy-scenario | **  |  sha256:** |  2025-01-01 00:00:00+0000 +0000 |



- #### `running`:
    Builds a list of all the scenarios currently running in the system. The scenarios are filtered based on the tool's naming conventions.

<br/>

### `describe <scenario name>`:
Describes the specified scenario giving to the user an overview of what are the actions that the scenario will perform on
the target system. It will also show all the available flags that the scenario will accept as input to modify the behaviour 
of the scenario.

<br/>

### `run <scenario name> [flags]`:
Will run the selected scenarios with the specified options

{{% alert title="Tip" %}}
Because the kubeconfig file may reference external certificates stored on the filesystem, 
which won't be accessible once mounted inside the container, it will be automatically 
copied to the directory where the tool is executed. During this process, the kubeconfig
will be flattened by encoding the certificates in base64 and inlining them directly into the file.
{{% /alert %}}

{{% alert title="Tip" %}}
if you want interrupt the scenario while running in attached mode simply hit `CTRL+C` the
container will be killed and the scenario interrupted immediately
{{% /alert %}}

__Common flags:__

| Flag              | Description                                                  |
|-------------------|--------------------------------------------------------------|
| --kubeconfig      | kubeconfig path (if empty will default to ~/.kube/config)    |
| --detached        | will run the scenario in detached mode (background) will <br/>be possible to reattach the tool to the container logs with the attach command |
| --alerts-profile  | will mount in the container a custom alert profile <br/>(check krkn [documentation](https://github.com/krkn-chaos/krkn) for further information) |
| --metrics-profile | will mount in the container scenario a custom metrics<br/> profile (check krkn [documentation](https://github.com/krkn-chaos/krkn) for further information) |
| --dry-run         | validate the scenario configuration locally without cluster access, kubeconfig, or execution |

See [all global krknctl variables](/docs/scenarios/all-scenario-env-krknctl/) for the full list of common flags available across all scenarios.

<br/>

### `graph <subcommand>`:
In addition to running individual scenarios, the tool can also orchestrate 
multiple scenarios in serial, parallel, or mixed execution by utilizing a 
scenario dependency graph resolution algorithm.

- #### `scaffold <scenario names> [flags]`:

Scaffolds a basic execution plan structure in json format for all the scenario names provided.
The default structure is a serial execution with a root node and each node depends on the 
other starting from the root. Starting from this configuration it is possible to define complex 
scenarios changing the dependencies between the nodes.
Will be provided a random id for each scenario and the dependency will be defined through the 
`depends_on` attribute. The scenario id is not strictly dependent on the scenario type so it's 
perfectly legit to repeat the same scenario type (with the same or different attributes) varying the
scenario Id and the dependencies accordingly.

```bash
krknctl graph scaffold node-cpu-hog node-memory-hog node-io-hog service-hijacking node-cpu-hog > plan.json
```
will generate an execution plan (serial) containing all the available options for each of the scenarios mentioned with default values
when defined, or a description of the content expected for the field.

{{% alert title="Note" %}}
Any graph configuration is supported except cycles (self dependencies or transitive)
{{% /alert %}}

##### Supported flags:
| Flag              | Description                                                  |
|-------------------|--------------------------------------------------------------|
| --global-env      | if set this flag will add global environment variables to each scenario in the graph|
| --weight          | set resiliency weights for scenarios by name (format: scenario-name=weight or scenario-name:weight, e.g. --weight pod-scenarios=2.0) |


- #### `run <json execution plan path> [flags]`:

It will display the resolved dependency graph, detailing all the scenarios executed at each dependency step, and will instruct 
the container runtime to execute the krkn scenarios accordingly.

##### Wait for a trigger node

Use `nodeType: "trigger"` to add a wait-only node to a graph. krknctl runs the built-in trigger image for this node; do not set an `image` field. The node waits for its configured event conditions to match before dependent nodes start.

```json
{
  "before-trigger": {
    "name": "dummy-scenario",
    "depends_on": null
  },
  "wait-for-service": {
    "nodeType": "trigger",
    "name": "trigger",
    "depends_on": "before-trigger",
    "env": {
      "TRIGGER_HTTP_URL": "https://app.example.com/health",
      "TRIGGER_HTTP_METHOD": "GET",
      "TRIGGER_HTTP_EXPECTED_STATUS": "200",
      "TRIGGERS_MODE": "all_of",
      "TRIGGERS_TIMEOUT": "600",
      "TRIGGERS_INTERVAL": "5",
      "TRIGGERS_ON_TIMEOUT": "fail"
    }
  },
  "after-trigger": {
    "name": "dummy-scenario",
    "depends_on": "wait-for-service"
  }
}
```

This example uses `dummy-scenario` to keep the focus on graph ordering. Replace it and the health URL with values for your graph. You can make the trigger node a graph root by setting `depends_on` to `null` or omitting it.

The trigger conditions are selected by which condition variables you provide:

| Condition | Environment variables |
|-----------|-----------------------|
| Command | `TRIGGER_COMMAND`, optionally `TRIGGER_EXPECTED_RC` |
| HTTP | `TRIGGER_HTTP_URL`, optionally `TRIGGER_HTTP_METHOD`, `TRIGGER_HTTP_EXPECTED_STATUS`, `TRIGGER_HTTP_BEARER_TOKEN`, and `TRIGGER_HTTP_BODY_CONTAINS` |
| Kubernetes resource | `TRIGGER_K8S_API_VERSION`, `TRIGGER_K8S_KIND`, `TRIGGER_K8S_NAME`, `TRIGGER_K8S_CONDITION`, and optionally `TRIGGER_K8S_NAMESPACE` |
| Prometheus | `TRIGGER_PROM_QUERY`, `TRIGGER_PROM_URL`, and optionally `TRIGGER_PROM_TOKEN` |

Set variables for more than one condition to wait on multiple events. `TRIGGERS_MODE` controls how they are combined: `all_of` waits for every configured condition, while `any_of` continues when one condition matches. `TRIGGERS_TIMEOUT` and `TRIGGERS_INTERVAL` set the maximum wait and polling interval in seconds. When the timeout expires, `TRIGGERS_ON_TIMEOUT` can be `skip`, `fail`, or `run_anyway`.

For graph runs, choose `fail` if downstream nodes must not run when the event does not occur before timeout. `skip` lets the trigger image exit successfully after skipping its own scenario list, and `run_anyway` also exits successfully; in both cases dependent graph nodes can continue.

In graph JSON, `nodeType` selects the trigger node. There is no separate `TRIGGER_TYPE` environment variable for CLI graph files; include the environment variables for the condition types you want to configure.

To run the graph, use the regular command:

```bash
krknctl graph run graph.json --kubeconfig ~/.kube/config
```

If the trigger exits unsuccessfully, krknctl marks nodes that depend on it as skipped. Nodes on independent branches can still run.

{{% alert title="Note" %}}
Since multiple scenarios can be executed within a single running plan, the output is redirected 
to files in the directory where the command is run. These files are named using the following 
format: krknctl-<scenario-name>-<scenario-id>-<timestamp>.log.
{{% /alert %}}


#### Supported flags:

| Flag              | Description                                                  |
|-------------------|--------------------------------------------------------------|
| --kubeconfig      | kubeconfig path (if empty will default to ~/.kube/config)    |
| --alerts-profile  | will mount in the container a custom alert profile <br/>(check krkn [documentation](https://github.com/krkn-chaos/krkn) for further information)|
| --metrics-profile | will mount in the container scenario a custom metrics <br/>profile (check krkn [documentation](https://github.com/krkn-chaos/krkn) for further information)|
| --exit-on-error   | if set this flag will the workflow will be interrupted and the tool will exit with a status greater than 0 |
| --weight          | override resiliency weights for scenarios by Scenario ID (format: ScenarioID=weight or ScenarioID:weight, e.g. --weight critical-service=3.0) |


#### Supported graph configurations:
![Execution Plans](/images/execution-plans.jpg)
##### Serial execution:
All the nodes depend on each other building a chain, the execution will start from the last item of the chain.

##### Mixed execution:
The graph is structured in different "layers" so the execution will happen step-by-step executing all the scenarios of the
step in parallel and waiting the end

##### Parallel execution:
To achieve full parallel execution, where each step can run concurrently (if it involves multiple scenarios), 
the approach is to use a root scenario as the entry point, with several other scenarios dependent on it. 
While we could have implemented a completely new command to handle this, doing so would have introduced additional
code to support what is essentially a specific case of graph execution.

Instead, we developed a scenario called `dummy-scenario`. This scenario performs no actual actions but simply pauses 
for a set duration. It serves as an ideal root node, allowing all dependent nodes to execute in parallel without adding 
unnecessary complexity to the codebase.

##### Weighted Graph Scenarios:

The `--weight` flag allows you to assign different importance levels to scenarios in a dependency graph. This affects how the final resiliency score is calculated, prioritizing critical services in your test results.

###### Overview:

When running chaos scenarios, each scenario produces a resiliency score. By default, all scenarios have equal weight (1.0) in the final score calculation. Using weights, you can emphasize the impact of critical services or de-emphasize less critical ones.

**Resiliency Score Formula:**
```
ResiliencyScore = (score₁ × weight₁ + score₂ × weight₂ + ...) / (weight₁ + weight₂ + ...)
```

###### Weight Format:

Both `graph run` and `graph scaffold` commands accept weights using either `=` or `:` as separators. Weights can be integers or floats:

```bash
--weight scenario-id=2.5    # float with =
--weight scenario-id:2.5    # float with :
--weight scenario-id=2      # integer with =
--weight scenario-id:2      # integer with :
```

###### Graph Run with Weights:

Define `resiliencyWeight` in your graph JSON:

```json
{
  "critical-service": {
    "image": "quay.io/krkn-chaos/krkn-hub:pod-scenarios",
    "name": "pod-scenarios",
    "resiliencyWeight": 3.0,
    "depends_on": null
  },
  "important-service": {
    "resiliencyWeight": 2.0,
    "depends_on": "critical-service"
  }
}
```

Override weights at runtime using **Scenario ID** (the JSON top-level key):

```bash
krknctl graph run my-graph.json \
  --kubeconfig ~/.kube/config \
  --weight critical-service=5.0 \
  --weight important-service=3.0
```

**Important**: Use the **Scenario ID** (JSON key), not the `name` field:
- ✓ `--weight critical-service=2.0` (Scenario ID)
- ✗ `--weight pod-scenarios=2.0` (name field)

###### Graph Scaffold with Weights:

When scaffolding, reference scenarios by their **scenario name** (the type, e.g., `pod-scenarios`):

```bash
krknctl graph scaffold pod-scenarios node-scenarios \
  --weight pod-scenarios=3 \
  --weight node-scenarios=2 > my-graph.json
```

The generated graph includes the weights:

```json
{
  "pod-delete-scenarios-abc123": {
    "name": "pod-scenarios",
    "resiliencyWeight": 3.0
  },
  "node-drain-scenarios-def456": {
    "name": "node-scenarios",
    "resiliencyWeight": 2.0,
    "depends_on": "pod-delete-scenarios-abc123"
  }
}
```

**Key Difference**: When scaffolding, use scenario **names**. When running, use Scenario **IDs** for overrides.

###### Complete Workflow:

```bash
# Step 1: Scaffold with weights
krknctl graph scaffold pod-scenarios node-scenarios \
  --weight pod-scenarios=2.0 \
  --weight node-scenarios=1.0 > my-graph.json

# Step 2: Run with JSON weights
krknctl graph run my-graph.json --kubeconfig ~/.kube/config

# Step 3: Override at runtime using Scenario ID
krknctl graph run my-graph.json \
  --kubeconfig ~/.kube/config \
  --weight "pod-delete-scenarios-xyz123=3.5"
```

###### Error Handling:

**Unknown Scenario ID:**
```bash
krknctl graph run graph.json --weight unknown-node=2.0
# Error: unknown scenario 'unknown-node' in --weight flag. 
#        Available scenarios: critical-service, important-service
```

**Invalid weight (must be > 0):**
```bash
krknctl graph run graph.json --weight critical-service=0
# Error: invalid weight value 0.00 for scenario 'critical-service': weight must be greater than 0
```

**Invalid format:**
```bash
krknctl graph run graph.json --weight critical-service-2.0
# Error: invalid --weight format 'critical-service-2.0'. 
#        Expected format: ScenarioID=weight or ScenarioID:weight (e.g., critical-service=2 or critical-service=2.5)
```

###### Resiliency Score Calculation Example:

If three scenarios produce these scores:
- `critical-service`: 95.0
- `important-service`: 90.0
- `background-job`: 70.0

**Without weights** (all = 1.0):
```
(95×1 + 90×1 + 70×1) / (1+1+1) = 255/3 = 85.0
```

**With weights** (3.0, 2.0, 0.5):
```
(95×3.0 + 90×2.0 + 70×0.5) / (3.0+2.0+0.5) = 500/5.5 = 90.9
```

The weighted score (90.9) is higher because critical services that performed well have more influence.


### `random <subcommand>`
Random orchestration can be used to test parallel scenario generating random graphs from a set of preconfigured scenarios.
Differently from the graph command, the scenarios in the json plan don't have dependencies between them since the dependencies
are generated at runtime.
This is might be also helpful to run multiple chaos scenarios at large scale.


- #### `scaffold <scenario names> [flags]`

Will create the structure for a random plan execution, so without any dependency between the scenarios. Once properly configured this can
be used as a `seed` to generate large test plans for large scale tests.
This subcommand supports base scaffolding mode by allowing users to specify desired scenario names or generate a plan file of any size using pre-configured scenarios as a template (or seed). This mode is extensively covered in the [randomized chaos testing](../randomized-chaos-testing/) section.



##### Supported flags:
| Flag              | Description                                                  |
|-------------------|--------------------------------------------------------------|
| --global-env      | if set this flag will add global environment variables to each scenario in the graph |
| --number-of-scenarios | the number of scenarios that will be created from the template file |
| --seed-file | template file with already configured scenarios used to generate the random test plan |

- #### `run <json execution plan path> [flags]`

##### Supported flags:
| Flag              | Description                                                  |
|-------------------|--------------------------------------------------------------|
| --alerts-profile  | custom alerts profile file path |
| --exit-on-error   | if set this flag will the workflow will be interrupted and the tool will exit with a status greater than 0 |
| --graph-dump      | specifies the name of the file where the randomly generated dependency graph will be persisted |
| --kubeconfig      | kubeconfig path (if not set will default to ~/.kube/config) |
| --max-parallel    | maximum number of parallel scenarios |
| --metrics-profile | custom metrics profile file path |
| --number-of-scenarios | allows you to specify the number of elements to select from the execution plan |


### `attach <scenario ID>`:
If a scenario has been executed in detached mode or through a graph plan and you want to attach to the container
standard output this command comes into help.

{{% alert title="Tip" %}}
to interrupt the output hit `CTRL+C`, this won't interrupt the container, but only the output 
{{% /alert %}}

{{% alert title="Tip" %}}
if shell completion is enabled, pressing TAB twice will display a list of running 
containers along with their respective IDs, helping you select the correct one.
{{% /alert %}}

<br/>

### `completion <shell>`:
Generates shell completion scripts for bash or zsh.

```bash
# Bash
krknctl completion bash > /etc/bash_completion.d/krknctl

# Zsh
krknctl completion zsh > "${fpath[1]}/_krknctl"
```

<br/>

### `clean`:
will remove all the krkn containers from the container runtime, will delete all the kubeconfig files
and logfiles created by the tool in the current folder.

### `query-status <container Id or Name> [--graph <graph file path>]`:

The tool will query the container platform to retrieve information about a container by its name or ID if the `--graph` 
flag is not provided. If the `--graph` flag is set, it will instead query the status of all container names 
listed in the graph file. When a single container name or ID is specified, 
the tool will exit with the same status as that container.

{{% alert title="Tip" %}}
This function can be integrated into CI/CD pipelines to halt execution if the chaos run encounters any failure.
{{% /alert %}}

### `visualize [flags]`:

Deploys [krkn-visualize](https://github.com/krkn-chaos/visualize) — a Grafana dashboard — to the
current Kubernetes cluster. The command pulls and runs the `quay.io/krkn-chaos/krkn-visualize:latest`
container image via the local container runtime, wiring up Elasticsearch and an optional Prometheus datasource.

{{% alert title="Tip" %}}
Like the `run` command, the kubeconfig file is automatically flattened and mounted into the container,
so external certificate references are resolved before the container starts.
{{% /alert %}}

```bash
krknctl visualize --grafana-password secret --es-url http://elasticsearch:9200 --namespace krkn-visualize
```

To tear down an existing deployment, pass the `--delete` flag (no password required):

```bash
krknctl visualize --delete
```

#### Supported flags:

| Flag | Default | Description |
|------|---------|-------------|
| `--es-url` | | Elasticsearch URL |
| `--es-username` | | Elasticsearch username |
| `--es-password` | | Elasticsearch password *(masked in output)* |
| `--prometheus-url` | | Prometheus URL for the datasource (optional) |
| `--prometheus-bearer-token` | | Prometheus bearer token for authentication *(masked in output, optional)* |
| `--namespace` | `krkn-visualize` | Kubernetes namespace to deploy into |
| `--grafana-password` | `` | Grafana admin password, required other than when using --delete  *(masked in output)*|
| `--kubectl` | `kubectl` | kubectl binary to use (e.g. `oc` for OpenShift) |
| `--kubeconfig` | `~/.kube/config` | kubeconfig path |
| `--delete` | `false` | Delete an existing krkn-visualize deployment |

<br/>

### `operator <subcommand>`:
Commands for installing and managing the krkn operator on a Kubernetes cluster.

The operator exposes the krkn chaos engine as a native Kubernetes API, and includes a web console
accessible at port `3000` inside the cluster. Two cluster targets are supported:

- **KinD** — krknctl creates a fresh single-node cluster for you (requires `kind` in `PATH`)
- **Existing cluster** — provide a kubeconfig to deploy onto any reachable cluster

---

- #### `install [flags]`:

Installs the krkn operator using Helm. Exactly one of `--kind` or `--kubeconfig` must be provided.

After a successful install the console is automatically port-forwarded in the background
(default: `http://localhost:8080` → service port `3000`). The port-forward runs as a detached
daemon process — the `install` command returns immediately and the tunnel keeps running until
you call `krknctl operator uninstall` or manually stop it.

```bash
# Deploy onto a fresh single-node KinD cluster
krknctl operator install --kind

# Deploy onto an existing cluster
krknctl operator install --kubeconfig ~/.kube/config

# Use a local chart checkout instead of the remote OCI chart
krknctl operator install --kubeconfig ~/.kube/config \
  --chart-path /path/to/krkn-operator/charts/krkn-operator

# Install a specific chart version without port-forwarding
krknctl operator install --kubeconfig ~/.kube/config \
  --operator-version 0.2.2-beta --port-forward=false

# Use a custom local port for the console
krknctl operator install --kubeconfig ~/.kube/config --local-port 9090
```

{{% alert title="Note" %}}
`--kind` and `--kubeconfig` are mutually exclusive. The `kind` binary must be present in `PATH`
only when using `--kind`.
{{% /alert %}}

{{% alert title="Tip" %}}
When using `--kind`, the KinD cluster kubeconfig is saved to `~/.krknctl/<cluster-name>.kubeconfig`.
To use it with other tools run: `kind get kubeconfig --name krkn-operator`
{{% /alert %}}

{{% alert title="Tip" %}}
The background port-forward PID is stored in `~/.krknctl/port-forward.pid`. To stop it manually:
```bash
kill $(cat ~/.krknctl/port-forward.pid)
```
Running `krknctl operator uninstall` will stop it automatically.
{{% /alert %}}

##### Supported flags:

| Flag | Default | Description |
|------|---------|-------------|
| `--kind` | `false` | Create a new single-node KinD cluster and deploy the operator onto it |
| `--kubeconfig` | | Path to an existing kubeconfig to deploy the operator on |
| `--cluster-name` | `krkn-operator` | KinD cluster name (only used with `--kind`) |
| `--namespace` | `krkn-operator-system` | Namespace to install the operator into |
| `--operator-version` | `0.3.1-beta` | Chart version to pull from the remote OCI registry |
| `--chart-path` | | Local path to the Helm chart (overrides the remote OCI default) |
| `--port-forward` | `true` | After install, start a background port-forward of the console |
| `--local-port` | `8080` | Local port to use for the console port-forward |

<br/>

- #### `uninstall [flags]`:

Removes the krkn operator. Exactly one of `--kind` or `--kubeconfig` must be provided.
Any background port-forward started by `install` is automatically stopped before the cluster is modified.

- **`--kind`** deletes the entire KinD cluster in one shot — no Helm step needed.
- **`--kubeconfig`** runs `helm uninstall` against the existing cluster. Pass `--delete-namespace`
  to also remove the namespace afterwards.

```bash
# Delete the KinD cluster entirely
krknctl operator uninstall --kind --cluster-name krkn-operator

# Helm-uninstall from an existing cluster
krknctl operator uninstall --kubeconfig ~/.kube/config

# Also remove the namespace after uninstall
krknctl operator uninstall --kubeconfig ~/.kube/config --delete-namespace
```

##### Supported flags:

| Flag | Default | Description |
|------|---------|-------------|
| `--kind` | `false` | Delete the entire KinD cluster |
| `--kubeconfig` | | Path to the kubeconfig of the cluster to uninstall from |
| `--cluster-name` | `krkn-operator` | KinD cluster name to delete (only used with `--kind`) |
| `--namespace` | `krkn-operator-system` | Namespace the operator was installed into |
| `--delete-namespace` | `false` | Also delete the namespace after `helm uninstall` (only with `--kubeconfig`) |

<br/>

- #### `backup <namespace> [flags]`:

Exports operator admin settings—including users, groups, categories, targets, target authentication, OIDC identity provider configuration, provider registrations, provider configuration, cloud credentials, workflow templates, completed scenario/graph run history, and generated reports—from the specified namespace into a timestamped encrypted `.tar.gz.enc` archive. Encryption is required by default; a plaintext `.tar.gz` archive can be created only with `--allow-unencrypted`. This backup contains sensitive information, so treat the archive securely.

Namespace and cluster-specific metadata are normalized so the archive can be restored to another namespace or cluster. Active runs and unrelated runtime state are excluded. Completed, failed, partially failed, and cancelled scenario/graph run history is included. The JWT signing Secret is intentionally excluded.

```bash
# Encrypted backups require a passphrase of at least 15 characters.
export KRKNCTL_BACKUP_PASSPHRASE='your-15-character-or-longer-passphrase'

# Back up from the default namespace
krknctl operator backup krkn-operator-system

# Back up to a specific directory
krknctl operator backup krkn-operator-system --output /tmp/backups

# Back up a KinD-based installation
krknctl operator backup krkn-operator-system --kind --cluster-name krkn-operator

# Back up and upload to S3
krknctl operator backup krkn-operator-system \
  --s3-bucket my-backup-bucket --s3-region us-west-2

# Back up and upload to an HTTPS endpoint
krknctl operator backup krkn-operator-system \
  --upload-url https://storage.example.com/presigned-put-url
```

To explicitly create a plaintext backup instead, remove the passphrase from
the environment and opt in:

```bash
unset KRKNCTL_BACKUP_PASSPHRASE
krknctl operator backup krkn-operator-system \
  --output /tmp/backups \
  --allow-unencrypted
```

##### Supported flags:

| Flag | Default | Description |
|------|---------|-------------|
| `--output` | `.` | Directory to write the backup archive |
| `--kubeconfig` | `~/.kube/config` | Path to kubeconfig |
| `--kind` | `false` | Use the kubeconfig created for a KinD cluster (only used if kind cluster was created through the `krknctl operator install` command) |
| `--cluster-name` | `krkn-operator` | KinD cluster name (only used with `--kind`) |
| `--passphrase` | | Passphrase for the encrypted archive (or set `KRKNCTL_BACKUP_PASSPHRASE`) |
| `--allow-unencrypted` | `false` | Explicitly allow creation of a plaintext archive |
| `--s3-bucket` | | Upload the archive to an S3 bucket (or set `KRKN_BACKUP_S3_BUCKET`) |
| `--s3-prefix` | `krkn-operator/backups` | S3 object key prefix |
| `--s3-region` | `us-east-1` | AWS region for the bucket |
| `--s3-endpoint` | | Custom S3-compatible endpoint URL (must use HTTPS) |
| `--s3-kms-key-id` | | KMS key ID for server-side encryption |
| `--upload-url` | | Upload the archive with HTTPS PUT to this URL (or set `KRKN_BACKUP_UPLOAD_URL`) |

Encryption is required by default. Use `--allow-unencrypted` to explicitly create a plaintext `.tar.gz` archive. Each encrypted archive uses a fresh random salt for PBKDF2 key derivation and a separate random nonce for AES-GCM encryption.

##### S3 upload

When `--s3-bucket` is set, the archive is uploaded to S3 using the AWS SDK default
credential chain (environment variables, shared credentials file, IAM role, IRSA,
or EKS Pod Identity). The upload uses server-side encryption (AES-256 by default,
or KMS when `--s3-kms-key-id` is supplied) and returns a short-lived presigned
download URL. Archives are uploaded with `If-None-Match: *` to prevent silent
overwrites.

| Environment Variable | Description |
|----------------------|-------------|
| `KRKN_BACKUP_S3_BUCKET` | S3 bucket name (alternative to `--s3-bucket`) |
| `KRKN_BACKUP_S3_PREFIX` | Object key prefix (default: `krkn-operator/backups`) |
| `KRKN_BACKUP_S3_REGION` | AWS region (default: `us-east-1`) |
| `KRKN_BACKUP_S3_ENDPOINT` | Custom S3-compatible endpoint URL |
| `KRKN_BACKUP_S3_FORCE_PATH_STYLE` | Use path-style addressing (`true`/`false`) |
| `KRKN_BACKUP_S3_PRESIGN_TTL` | Presigned URL lifetime, e.g. `30m` (max 24h, default 15m) |
| `KRKN_BACKUP_S3_KMS_KEY_ID` | KMS key ID, alias, or ARN for server-side encryption |

##### HTTPS upload

When `--upload-url` is set, the archive is uploaded via HTTPS PUT. The URL must use
the `https` scheme. Presigned query parameters are allowed, but embedded credentials
and URL fragments are rejected. If the same URL will be used for restore, the
destination must also support HTTPS GET.

`KRKN_BACKUP_UPLOAD_URL` can be used instead of `--upload-url`.

<br/>

- #### `restore <archive-path-or-url> <namespace> [flags]`:

Restores supported operator resources from a local `.tar.gz` or `.tar.gz.enc`
archive into the target namespace. The source may also be an HTTPS URL or an
`s3://bucket/key` object reference. Existing resources represented in the archive
are updated, and missing resources are created. Unrelated destination resources
are not deleted.

Source-cluster provider registrations are not copied to the destination. Standalone krknctl does not apply provider settings; it reports a warning instead. The krkn-operator integration migrates compatible provider settings when a matching destination provider is available.

```bash
# Set KRKNCTL_BACKUP_PASSPHRASE to the same passphrase used during backup.
export KRKNCTL_BACKUP_PASSPHRASE='your-15-character-or-longer-passphrase'

# Restore an encrypted archive to a namespace
krknctl operator restore krkn-backup-20261007-143022.tar.gz.enc krkn-operator-system

# Restore a KinD-based installation
krknctl operator restore krkn-backup-20261007-143022.tar.gz.enc krkn-operator-system \
  --kind --cluster-name krkn-operator

# Restore a plaintext archive only when explicitly allowed
krknctl operator restore krkn-backup-20261007-143022.tar.gz krkn-operator-system \
  --allow-unencrypted

# Restore from an HTTPS URL
krknctl operator restore https://storage.example.com/backup.tar.gz.enc \
  krkn-operator-system

# Restore from an S3 object
krknctl operator restore s3://my-backup-bucket/krkn-operator/backups/backup.tar.gz.enc \
  krkn-operator-system
```

{{% alert title="Warning" %}}
Restoring updates or creates the resources contained in the archive. Verify the archive and destination namespace before proceeding.
{{% /alert %}}

##### Supported flags:

| Flag | Default | Description |
|------|---------|-------------|
| `--kubeconfig` | `~/.kube/config` | Path to kubeconfig |
| `--kind` | `false` | Use the kubeconfig created for a KinD cluster |
| `--cluster-name` | `krkn-operator` | KinD cluster name (only used with `--kind`) |
| `--passphrase` | | Passphrase for an encrypted archive (or set `KRKNCTL_BACKUP_PASSPHRASE`) |
| `--allow-unencrypted` | `false` | Explicitly allow restoring a plaintext archive |

If the archive is encrypted (`.tar.gz.enc`), you must provide the same passphrase used during backup. Passphrases must be at least 15 characters. Plaintext archives (`.tar.gz`) are rejected unless `--allow-unencrypted` is supplied. Supplying a passphrase for a plaintext archive is also rejected.

##### Remote restore sources

**HTTPS URLs**: The URL must use the `https` scheme. Downloads reject embedded
credentials, private/loopback destinations, and unsafe redirects. The archive
is downloaded to a temporary file, restored, and cleaned up automatically.

**S3 object references** (`s3://bucket/key`): The bucket and object key come from
the URI. The AWS SDK default credential chain and S3 connection environment
variables provide authentication, region, and any custom HTTPS endpoint. The
object is streamed to a temporary file and restored locally.

<br/>

### Running krknctl on a disconnected environment with a private registry

If you're using krknctl in a disconnected environment, you can mirror the desired krkn-hub images to your private registry and configure krknctl to use that registry as the backend. Krknctl supports this through global flags or environment variables.

#### Private registry global flags

| Flag | Environment Variable | Description |
| -------------  | ------------ | ----------- |
|--private-registry |  KRKNCTL_PRIVATE_REGISTRY |  private registry URI (eg. quay.io, without any protocol schema prefix) |
|--private-registry-insecure | KRKNCTL_PRIVATE_REGISTRY_INSECURE | uses plain HTTP instead of TLS |
|--private-registry-password | KRKNCTL_PRIVATE_REGISTRY_PASSWORD |  private registry password for basic authentication |
|--private-registry-scenarios | KRKNCTL_PRIVATE_REGISTRY_SCENARIOS |  private registry krkn scenarios image repository |
|--private-registry-skip-tls | KRKNCTL_PRIVATE_REGISTRY_SKIP_TLS | skips tls verification on private registry |
|--private-registry-token |  KRKNCTL_PRIVATE_REGISTRY_TOKEN |      private registry identity token for token based authentication|
|--private-registry-username |  KRKNCTL_PRIVATE_REGISTRY_USERNAME |   private registry username for basic authentication |


{{% alert title="Note" %}}
Not all options are available on every platform due to limitations in the container runtime platform SDK:
##### Podman
Token authentication is not supported
##### Docker 
Skip TLS verfication cannot be done by CLI, docker daemon needs to be configured on that purpose please follow the [documentation](https://www.baeldung.com/ops/pull-docker-image-insecure-registry)
{{% /alert %}}


#### Example: Running krknctl on quay.io private registry

{{% alert title="Note" %}}
This example (using both Option A and Option B) will run only on Docker, since token-based authentication is not supported by the Podman SDK.
{{% /alert %}}

I will use for this example an invented private registry on quay.io: `my-quay-user/krkn-hub`

- mirror some krkn-hub scenarios on a private registry on quay.io

##### Option A: Automatic OAuth2 Fallback (Recommended)
`krknctl` automatically detects if the registry requires OAuth2 Bearer token authentication. If you provide your registry username and password, it will automatically handle the token exchange and cache the token for subsequent requests. *(Note: Since this relies on token authentication, this flow is only supported on Docker).*

```bash
krknctl \
  --private-registry quay.io \
  --private-registry-scenarios my-quay-user/krkn-hub \
  --private-registry-username <username> \
  --private-registry-password <password> \
  list available
```

##### Option B: Manual Token Exchange
If you prefer not to supply your registry password directly to `krknctl`, or if you are using a runtime SDK that has basic auth limitations, you can manually fetch the token first:

- Obtain the quay.io token with cURL:

```bash
curl -s -X GET \
  --user 'user:password' \
  "https://quay.io/v2/auth?service=quay.io&scope=repository:my-quay-user/krkn-hub:pull,push" \
  -k | jq -r '.token'
```

- Run `krknctl` with the token directly:

```bash
krknctl \
  --private-registry quay.io \
  --private-registry-scenarios my-quay-user/krkn-hub \
  --private-registry-token <your token obtained in the previous step> \
  list available
```

- your images should be listed on the console

{{% alert title="Note" %}}
To make krknctl commands more concise, it's more convenient to export the corresponding environment variables instead of prepending flags to every command. The relevant variables are:
- KRKNCTL_PRIVATE_REGISTRY
- KRKNCTL_PRIVATE_REGISTRY_SCENARIOS
- KRKNCTL_PRIVATE_REGISTRY_USERNAME
- KRKNCTL_PRIVATE_REGISTRY_PASSWORD
- KRKNCTL_PRIVATE_REGISTRY_TOKEN
{{% /alert %}}
