---
title: File Management
description: Upload and manage reusable configuration files
weight: 5
operator_docs_version: v1.2.0
operator_docs_page_key: usage/file-management
---

# File Management

Create and manage text-based configuration files for scenario executions and Chaos Studio workflows.

<div class="krkn-video">
  <iframe src="https://www.youtube.com/embed/aGVXXTsKt5U" title="File Management Walkthrough" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>
<p class="krkn-operator-docs-video-caption">This walkthrough is retained with v1.2.0 documentation and may show an earlier interface.</p>
</div>

---

## Adding Files

Create a file by pasting its contents into the text input box. The console does not upload files from your device.

| Constraint | Detail |
|------------|--------|
| **Formats** | JSON, YAML (text only) |
| **Input method** | Copy-paste into the text box |
| **Metadata** | Name, description, file type, categories |
| **Visibility** | Everyone or assigned to specific groups |

### File Type

An optional label describing what the file is used for — for example `alerts`, `metrics`, or `kubeconfig`. Types are free-form: the field suggests types already used in your file library, and you can create a new type by typing it and selecting **Create**.

The value is normalized the same way the backend stores it:

- Lowercased
- Unsupported characters replaced with dashes
- Truncated to 63 characters

When the stored value will differ from what you typed, the helper text below the field shows the value that is saved (for example, `Saved as "my-alerts"`).

Leaving the field empty leaves the file untyped. You can set or change the type at any time with the **Edit** action; an untouched type is preserved as-is on save.

Files the platform generates for a special purpose get a derived type automatically: Chaos Studio **workflow** files show as `workflow` (purple) and **resiliency score** PromQL files show as `resiliency` (green). A type you set yourself always takes precedence and displays in cyan — so every purposeful file shows a type in the File Type column, whether you labeled it or the console did.

### Categories

Assign one or more categories to record what a file is used for. Categories are the same ones used to group [scenario runs](../job-categories-resiliency-score-report/) — create and manage them from the **Categories** navigation item.

- The Files table shows a **Categories** column with each category's color
- **Filter by category** narrows the table, and the search box also matches category names
- When editing a file, the form is initialized with all of its categories — including ones not visible to you. Saving keeps those categories attached; only newly added ones are checked against the categories you can see

{{% notice info %}}
If the category list cannot be loaded, the categories field is left out of the request so the file's existing associations are preserved instead of being cleared.
{{% /notice %}}

---

## Managing Files

The Files table lists every file visible to you:

- **Sorting** — click the **File Name** or **File Type** headers to sort. Files without a type sort last in both directions; the default order is name ascending
- **Filtering** — filter by access (visibility) or by category
- **Search** — matches file names, descriptions, and category names

---

## Where Files Are Used

When a scenario parameter expects a file (for example `ALERTS_PATH` or `METRICS_PATH`), you choose from the files managed here via a dropdown — the operator takes care of mounting the file and pointing the scenario at it. See [File Parameters in Run Scenarios](../run-scenarios/#file-parameters) and [Chaos Studio node configuration](../chaos-studio/).

{{% notice info %}}
Managed files are only needed to **replace** a scenario's built-in defaults. Every file-type parameter defaults to a file that already ships inside the krkn scenario image at the declared path — you do not need to upload that default here for a scenario to run.
{{% /notice %}}

| Context | Purpose |
|---------|---------|
| [Run Scenarios](../run-scenarios/) | Select a managed file for file-type parameters during parameter setup |
| [Chaos Studio](../chaos-studio/) | Select managed files for file-type parameters on individual nodes |
| [Chaos Studio](../chaos-studio/) — Resiliency Score | Mount as PromQL query file for resiliency score calculation |
