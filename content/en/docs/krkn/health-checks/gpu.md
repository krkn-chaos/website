---
title: GPU Health Checks
description: Check physical GPU availability before, during, and after chaos
weight: 4
---

GPU health checks currently support physical NVIDIA GPUs in any Krkn scenario. They verify node readiness, NVIDIA GPU resource advertisement, and device visibility with `nvidia-smi -L`.

## Configuration

Add this to `config.yaml` and set `node_selector` to match your GPU nodes:

```yaml
gpu_health_checks:
  run_during: ["pre", "during", "post"]
  post_recovery_timeout: 35
  exit_on_failure: false
  config:
    - name: inference-gpus
      node_selector: "nvidia.com/gpu.product=NVIDIA-L4"
      gpu_ids: all
```

| Field | Behavior |
|---|---|
| `run_during` | `pre`, `during`, `post`, or a list of phases. Set `[]` to disable. |
| `config` | One or more checks, each with a unique `name` and a Kubernetes label selector (`node_selector`). |
| `config[].gpu_ids` | `all` (default) discovers GPUs independently in `pre` and `post`. Use comma-separated physical GPU UUIDs to require the same devices across phases. |
| `interval` | Seconds between `during` samples and `post` retries. Default: `5`. |
| `request_timeout` | Seconds per named check per sample. Default: `10`. |
| `post_recovery_timeout` | Time budget in seconds for each `post` check, including retries. Omit to check once. |
| `exit_on_failure` | `false` reports only. With `true`, a `pre` failure blocks chaos; a `during` or `post` failure fails the run. A `during` failure counts even if the GPU recovers. |
| `only_failures` | Set `true` to omit passing results. |

## GPU access

Krkn queries an existing NVIDIA driver pod. Set `operator_namespace` to limit discovery, or set `access_pods.<node-name>` with `namespace`, `pod_name`, and `container_name` for a running container that can see the node's GPUs. Both settings go under `gpu_health_checks`.

Krkn needs permission to list nodes, list or read pods, and exec into containers.

## Results

Find GPU results in `object_state_checks` in the [telemetry JSON](../telemetry.md), or under **Object State Checks** in the report. Durations are in seconds: a failed `during` duration estimates downtime, while `post` timing starts when the post-check begins.

Excerpt from a device plugin test run (IDs omitted, durations rounded):

```json
{
  "object_state_checks": [
    {
      "kind": "NVIDIA GPU",
      "phase": "during",
      "passed": false,
      "duration": 31.94,
      "message": "Kubernetes does not advertise an allocatable NVIDIA GPU"
    },
    {
      "kind": "NVIDIA GPU",
      "phase": "post",
      "passed": true,
      "duration": 15.50,
      "message": "GPU queryable; recovery confirmed 15.50s after the post-check started"
    }
  ]
}
```
