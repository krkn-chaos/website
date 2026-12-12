---
title: Health Checks
description: Health Checks to analyze down times of applications
weight: 2
---

### Health Checks

Health checks provide real-time visibility into the impact of chaos scenarios on application availability and performance. They run continuously in the background throughout the chaos run, detecting outages, measuring downtime duration, and recording results in telemetry.

Krkn supports multiple health check types through a plugin-based architecture. Health checks are configured in the ```config.yaml``` under the `health_checks` key.

### Health Check Types

- **[HTTP Health Checks](#sample-health-check-config)** — monitors HTTP/HTTPS endpoints (documented on this page)
- **[Prometheus Alert Health Checks](health-checks/prometheus-alerts.md)** — evaluates PromQL expressions from an alert profile before, during, and after chaos
- **[KubeVirt Health Checks](health-checks/virt-checks.md)** — monitors KubeVirt VMI SSH connectivity
- **[Object State Health Checks](health-checks/object-state.md)** — monitors Kubernetes resource conditions such as Pod readiness and Deployment availability
- **[Health Check Plugins](../developers-guide/health-check-plugins.md)** — extend the system with your own health check logic

The `http_health_check` plugin periodically checks the provided URLs based on the defined interval and records the results in Telemetry. The telemetry data includes:

- Success response ```200``` when the application is running normally.
- Failure response other than 200 if the application experiences downtime or errors.

This helps users quickly identify application health issues and take necessary actions.

### Prometheus health checks

For the complete Prometheus alert health-check reference, see [Prometheus Alert Health Checks](health-checks/prometheus-alerts.md).

Prometheus health checks use the alert profile configured under `performance_monitoring.alert_profile`. They are configured in the same `performance_monitoring` section as the Prometheus connection settings:

```yaml
performance_monitoring:
  prometheus_url: "http://prometheus.example.com"
  prometheus_bearer_token: ""
  enable_alerts: true
  alert_profile: config/alerts.yaml
  run_during: ["pre", "during", "post"]
  exit_on_failure: true
  only_failures: false
```

Each alert profile entry contains an expression, description, and severity:

```yaml
- expr: sum(rate(apiserver_request_total{code=~"5.."}[5m])) > 0
  description: Kubernetes API server returned errors
  severity: critical
```

The query behavior depends on `run_during`:

- `pre`: each expression is queried once before chaos starts.
- `during`: expressions are not polled on an interval. After chaos completes and `wait_duration` elapses, each expression is queried once over the complete chaos and wait window.
- `post`: each expression is queried once after chaos completes.
- A list such as `["pre", "during", "post"]` enables multiple phases.

`critical` and `error` alerts are blocking when `exit_on_failure` is enabled. `warning` and `info` alerts are recorded but do not fail the job. With `only_failures: true`, passing alert evaluations are omitted from telemetry and reports. Otherwise, every evaluation is recorded with its status and phase.

The alert evaluations are available in telemetry under `alerts` and are displayed in the PDF and HTML reports. The configured resiliency alert file is also shown with per-scenario failed SLO details.

#### Sample health check config
```yaml
health_checks:
  interval: <time_in_seconds>                       # Defines the frequency of health checks, default value is 2 seconds
  config:                                           # List of application endpoints to check
    - url: "https://example.com/health"
      bearer_token: "hfjauljl..."                   # Bearer token for authentication if any
      auth:                                         
      exit_on_failure: True                         # If value is True exits when health check failed for application, values can be True/False
      verify_url: True                              # SSL Verification of URL, default to true
    - url: "https://another-service.com/status"
      bearer_token:
      auth: ("admin","secretpassword")              # Provide authentication credentials (username , password) in tuple format if any, ex:("admin","secretpassword")
      exit_on_failure: False
      verify_url: False  
    - url: http://general-service.com
      bearer_token:
      auth:
      exit_on_failure:  
      verify_url: False  
```
#### Sample health check telemetry
```json
"health_checks": [
            {
                "url": "https://example.com/health",
                "status": False,
                "status_code": "503",
                "start_timestamp": "2025-02-25 11:51:33",
                "end_timestamp": "2025-02-25 11:51:40",
                "duration": "0:00:07"
            },
            {
                "url": "https://another-service.com/status",
                "status": True,
                "status_code": 200,
                "start_timestamp": "2025-02-25 22:18:19",
                "end_timestamp": "22025-02-25 22:22:46",
                "duration": "0:04:27"
            },
            {
                "url": "http://general-service.com",
                "status": True,
                "status_code": 200,
                "start_timestamp": "2025-02-25 22:18:19",
                "end_timestamp": "22025-02-25 22:22:46",
                "duration": "0:04:27"
            }
        ],
```

### Multiple Health Check URLs with krkn-hub

In Krkn-Hub, `HEALTH_CHECK_URL` accepts either one URL or a comma-separated list of URLs. Before
the scenario starts, Krkn-Hub splits the value and writes one entry under `health_checks.config`
for each URL, so a single run can monitor several applications without editing `config.yaml` by
hand.

```bash
export HEALTH_CHECK_URL="http://app-a/health,http://app-b/ready"
```

Each URL becomes its own entry, and every entry receives the same values from the other health
check variables:

```yaml
health_checks:
  config:
    - url: "http://app-a/health"
      bearer_token: "token123"
      auth: ""
      exit_on_failure: True
      verify_url: False
    - url: "http://app-b/ready"
      bearer_token: "token123"
      auth: ""
      exit_on_failure: True
      verify_url: False
```

The shared settings are:

| Variable | Purpose |
|----------|---------|
| `HEALTH_CHECK_BEARER_TOKEN` | Bearer token sent with every health check request. |
| `HEALTH_CHECK_AUTH` | Username and password tuple for basic authentication. |
| `HEALTH_CHECK_EXIT_ON_FAILURE` | Exit the run when a health check fails. |
| `HEALTH_CHECK_VERIFY` | SSL verification of the URL, rendered as `verify_url`. |

To produce the configuration shown above:

```bash
export HEALTH_CHECK_URL="http://app-a/health,http://app-b/ready"
export HEALTH_CHECK_BEARER_TOKEN="token123"
export HEALTH_CHECK_AUTH=""
export HEALTH_CHECK_EXIT_ON_FAILURE=True
export HEALTH_CHECK_VERIFY=False
```

This only changes how Krkn-Hub builds the `config` list. The health check engine behaves exactly as
it does for a hand-written YAML list.

Spaces around each URL are trimmed and empty items are ignored, so extra commas are harmless:

```bash
export HEALTH_CHECK_URL="http://app-a/health, http://app-b/ready,,"
```

The example above produces the same two entries, with `http://app-a/health` and
`http://app-b/ready` stripped of surrounding whitespace.

Supplying a single URL works exactly as it did before, and leaving `HEALTH_CHECK_URL` unset or
empty renders the same single empty entry as previous versions.

Commas are the delimiter, so a URL that contains a literal comma cannot be expressed through
`HEALTH_CHECK_URL`. For such an endpoint, write the `health_checks.config` list directly in the
Krkn config file instead.

**Note:** the comma-separated format applies only to the `HEALTH_CHECK_URL` environment variable
used by Krkn-Hub. A `url` field inside a YAML `health_checks.config` list still accepts one URL per
entry.

### Advanced Features

- **[Health Check Run Timing (`run_during`)](health-checks/run-during.md)** — control when health checks execute (pre, during, post chaos)
- **[Exit on Failure](health-checks/run-during.md#exit-codes)** — control chaos execution based on health check results
- **[Telemetry Integration](telemetry.md)** — track health metrics and downtime

### Quick Reference

#### Run Timing Options

A health check config takes one `run_during` key. The options below are alternatives, so choose one of them. A list runs the check at each phase you name.

```yaml
# Before chaos only
health_checks:
    run_during: "pre"
```

```yaml
# During chaos only (default)
health_checks:
    run_during: "during"
```

```yaml
# After chaos only
health_checks:
    run_during: "post"
```

```yaml
# Before and after chaos, not during
health_checks:
    run_during: ["pre", "post"]
```

```yaml
# Before, during, and after chaos
health_checks:
    run_during: ["pre", "during", "post"]
```

#### Health Check Types in Config

```yaml
# HTTP endpoints
health_checks:
    interval: 5
    run_during: "during"
    config:
        - url: "http://my-app/health"

# VMI SSH connectivity
kubevirt_checks:
    interval: 10
    run_during: "during"
    namespace: "vms"

# Kubernetes object conditions
object_state_checks:
    interval: 5
    run_during: "during"
    config:
        - name: "etcd-ready"
          kind: "Pod"
          object_name: "etcd-.*"
          namespace: "kube-system"
          condition: {type: "Ready", status: "True"}
```

### See Also

- [Health Check Run Timing (`run_during`)](health-checks/run-during.md) — control when health checks execute during chaos
- [Kube Virt Checks](health-checks/virt-checks.md) — monitor KubeVirt VMI SSH connectivity during chaos
- [Object State Health Checks](health-checks/object-state.md) — monitor Kubernetes resource conditions during chaos
- [Prometheus Alert Health Checks](health-checks/prometheus-alerts.md) — evaluate PromQL alert profiles during chaos
- [Health Check Plugins](../developers-guide/health-check-plugins.md) — create a custom health check plugin
