---
title: VMI Outage Scenario
description: Simulating VM-level disruptions in KubeVirt/OpenShift CNV environments
date: 2017-01-04
weight: 3
scenario_categories: [pod-container]
aliases:
  - /docs/scenarios/kubevirt-vm-outage-scenario/
---

<krkn-hub-scenario id="vmi-outage">

This scenario enables the simulation of VM-level disruptions in clusters where KubeVirt or OpenShift Containerized Network Virtualization (CNV) is installed. It allows users to delete a Virtual Machine Instance (VMI) to simulate a VM crash and test recovery capabilities.

## Table of Contents

- [Purpose](#purpose)
- [Prerequisites](#prerequisites)
- [Parameters](#parameters)
- [Expected Behavior](#expected-behavior)
- [Advanced Use Cases](#advanced-use-cases)
- [Recovery Strategies](#recovery-strategies)
- [Limitations](#limitations)
- [Troubleshooting](#troubleshooting)


## Purpose

The `vmi_outage` scenario deletes a specific KubeVirt Virtual Machine Instance (VMI) to simulate a VM crash or outage. This helps users:

- Test the resilience of applications running inside VMs
- Verify that VM monitoring and recovery mechanisms work as expected
- Validate high availability configurations for VM workloads
- Understand the impact of sudden VM failures on workloads and the overall system

## Prerequisites

Before using this scenario, ensure the following:

1. KubeVirt or OpenShift CNV is installed in your cluster
2. The target VMI exists and is running in the specified namespace
3. Your cluster credentials have sufficient permissions to delete and create VMIs
4. For optional guest reachability MTTR (`wait_for_guest_ping`): the Krkn ServiceAccount needs `pods/exec` `create`, and ICMP (default) needs a namespace that allows `NET_RAW` (not OpenShift restricted-v2)

## Parameters

See the parameter tables in the [How to Run](#how-to-run-vmi-outage-scenarios) section below for the supported parameters and their defaults, which vary slightly by run method (Krkn-hub vs. Krknctl).

## Expected Behavior

When executed, the scenario will:

1. Validate that KubeVirt is installed and the target VMI exists
2. Save the initial state of the VMI
3. Optionally prepare an in-cluster helper probe pod (when `wait_for_guest_ping` is enabled)
4. Delete the VMI
5. Wait for the VMI to become running or hit the timeout
6. Optionally wait until the guest answers ICMP ping (default) or TCP, and record `guest_reachable_time`
7. Attempt to recover the VMI:
   - If the VMI is managed by a VirtualMachine resource with runStrategy: Always, it will automatically recover
   - If automatic recovery doesn't occur, the plugin will manually recreate the VMI using the saved state
8. Validate that the VMI is running again

{{% alert title="Note" %}}If the VM is managed by a VirtualMachine resource with `runStrategy: Always`, KubeVirt will automatically try to recreate the VMI after deletion. In this case, the scenario will wait for this automatic recovery to complete.{{% /alert %}}

{{% alert title="Guest reachability MTTR" %}}KubeVirt `Running` can mean the guest is still at UEFI. Set `wait_for_guest_ping: true` to measure time until the guest answers ICMP ping (default). Leave `guest_ping_pod` empty so Krkn creates an ephemeral helper with `NET_RAW` before chaos. Use `guest_ping_method: tcp` only when `NET_RAW` is unavailable.{{% /alert %}}


## Validating VMI SSH Connection

While the VMI outage is running you can enable kube virt checks to check the ssh connection to a list of VMIs to test if an outage of one VMI effects any others become unready/unconnectable.
See more details on how to enable these checks in [kubevirt checks](../../krkn/health-checks/virt-checks.md)


## Advanced Use Cases

### Testing High Availability VM Configurations

This scenario is particularly useful for testing high availability configurations, such as:

- Clustered applications running across multiple VMs
- VMs with automatic restart policies
- Applications with cross-VM resilience mechanisms


## Recovery Strategies

The plugin implements two recovery strategies:

1. **Automated Recovery**: If the VM is managed by a VirtualMachine resource with `runStrategy: Always`, the plugin will wait for KubeVirt's controller to automatically recreate the VMI.

2. **Manual Recovery**: If automatic recovery doesn't occur within the timeout period, the plugin will attempt to manually recreate the VMI using the saved state from before the deletion.

## Recovery Time Metrics in Krkn Telemetry

Krkn tracks these recovery time metrics for each affected VMI:

1. **vmi_rescheduling_time** - The time (in seconds) that the Kubernetes cluster took to reschedule the VMI after it was deleted. This measures the cluster's scheduling efficiency and includes the time from VMI deletion until the replacement VMI is scheduled on a node.

2. **vmi_readiness_time** - The time (in seconds) the VMI took to become ready after being scheduled. This measures VMI startup time, including container image pulls, VM boot process, and readiness probe success.

3. **guest_reachable_time** - When `wait_for_guest_ping` is enabled, the time (in seconds) from VMI phase=`Running` until the guest first answers ICMP ping (default) or TCP via the in-cluster helper. This is the gap after readiness, not wall-clock from deletion. Omitted when guest ping is disabled.

4. **total_recovery_time** - `vmi_rescheduling_time` + `vmi_readiness_time` + `guest_reachable_time` (guest term only when `wait_for_guest_ping` is enabled).

These metrics appear in the telemetry output under `VMIsStatus.recovered` for successfully recovered VMIs. VMIs that fail to recover within the timeout period appear under `VMIsStatus.unrecovered` without timing data.

**Example telemetry output** (`3.2 + 12.5 + 28.4 = 44.1`):
```json
{
  "recovered": [
    {
      "vmi_name": "virt-launcher-fedora-vm-xyz",
      "namespace": "default",
      "vmi_rescheduling_time": 3.2,
      "vmi_readiness_time": 12.5,
      "guest_reachable_time": 28.4,
      "total_recovery_time": 44.1
    }
  ],
  "unrecovered": []
}
```

## Limitations

- The scenario currently supports deleting a single VMI at a time
- If VM spec changes during the outage window, the manual recovery may not reflect those changes
- The scenario doesn't simulate partial VM failures (e.g., VM freezing) - only complete VM outage

## Troubleshooting

If the scenario fails, check the following:

1. Ensure KubeVirt/CNV is properly installed in your cluster
2. Verify that the target VMI exists and is running
3. Check that your credentials have sufficient permissions to delete and create VMIs
4. Examine the logs for specific error messages

</krkn-hub-scenario>

## How to Run VMI Outage Scenarios

Choose your preferred method to run KubeVirt VM outage scenarios:

{{< tabpane text=true >}}
  {{< tab header="**Krkn**" lang="krkn" >}}
{{< readfile file="_tab-krkn.md" >}}
  {{< /tab >}}
  {{< tab header="**Krkn-hub**" lang="krkn-hub" >}}
{{< readfile file="_tab-krkn-hub.md" >}}
  {{< /tab >}}
  {{< tab header="**Krknctl**" lang="krknctl" >}}
{{< readfile file="_tab-krknctl.md" >}}
  {{< /tab >}}
{{< /tabpane >}}
