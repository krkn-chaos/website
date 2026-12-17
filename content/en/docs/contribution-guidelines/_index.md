---
title: Contribution Guidelines
type: "docs/scenarios"
description: How to contribute and get started
weight: 15
---

# How to contribute

We're excited to have you consider contributing to our chaos! Contributions are always appreciated. 

# Krkn 

## Contributing to Krkn

If you would like to contribute to Krkn, but are not sure exactly what to work on, you can find a number of open issues that are awaiting contributions in
[issues.](https://github.com/krkn-chaos/krkn/issues?q=is%3Aissue%20state%3Aopen%20label%3A%22good%20first%20issue%22)

Please start by discussing potential solutions and your proposed approach for the issue you plan to work on. We encourage you to gather feedback from maintainers and contributors and require that the issue be approved and assigned to you before opening a pull request with a solution.

## Pull Request Requirements 

To ensure that your PR is accepted and reviewed, it must meet the following criteria.
1. your PR must be linked to an APPROVED and existing github issue. You can do this by adding `Fixes #<issue-number>` in the description (the issue MUST be linked in the description)
2. The person who opens the PR must be the person assigned to the linked issue. Note: PRs without a linked issue, or PRs opened by a contributor who is not assigned to the linked issue, will receive an automated warning comment and will not be routed to maintainers for review.

### Steps to contribute 

1. Open an issue or comment on an existing issue expressing your interest in working on it, and wait for a maintainer to approve (shown by the triage/accepted label) and assign you to the issue
2. If you have been assigned to the issue, work on your changes, open a PR, and link the issue by adding "Fixes #<issue-number>" in the description
3. Wait for maintainers to review it, and please be patient as there are many issues/PRs that need to be approved/reviewed!! 

## Adding New Scenarios and Configurations

### New Scenarios 

We are always looking for new scenarios to make krkn better and more usable for our chaos community. If you have any ideas, please first open an issue to explain the new scenario you are wanting to add. We will review and respond with ideas of how to get started. 

If adding a new scenario or tweaking the main config, be sure to add in updates into the CI to be sure the CI is up to date.
Please read [this file](../developers-guide/) for more information on updates.
For details on how to write and contribute scenario tests to the krkn CI, see the [test contributing guide](https://github.com/krkn-chaos/krkn/blob/main/CI/tests_v2/CONTRIBUTING_TESTS.md).

#### Scenario Plugin Development

If you're gearing up to develop new scenarios, take a moment to review our
[Scenario Plugin API Documentation](../developers-guide/scenario_plugin_api.md).
It's the perfect starting point to tap into your chaotic creativity!

### New Configuration to Scenarios 

If you are currently using a scenario but want more configuration options, please open a [github issue](https://github.com/krkn-chaos/krkn/issues) describing your use case and what fields and functionality you would like to see added. We will review the suggestion and give pointers on how to add the functionality. If you feel inclined, you can start working on the feature and we'll help if you get stuck along the way. 


## Work in Progress PR's
If you are working on a contribution in any capacity and would like to get a new set of eyes on your work, go ahead and open a PR with '[WIP]' at the start of the title in your PR and tag the [maintainers](https://github.com/krkn-chaos/krkn/blob/main/MAINTAINERS.md) for review. We will review your changes and give you suggestions to keep you moving! 

## Office Hours
If you have any questions that you think could be better discussed on a meeting we have monthly office hours [zoom link](https://zoom-lfx.platform.linuxfoundation.org/meetings/krkn?view=month). Please add items to agenda before so we can best prepare to help you.


## Good PR Checklist 
Here's a quick checklist for a good PR, more details below:
- One feature/change per PR
- One commit per PR [squash your commits](git-pointers.md#squash-commits)
- PR rebased on main ([git rebase](git-pointers.md#rebase-with-upstream), not git pull)
- Good descriptive commit message, with link to issue in the description
- No changes to code not directly related to your PR
- Includes functional/integration test (more applicable to krkn-lib)
- Includes link to documentation PR (documentation hosted in https://github.com/krkn-chaos/website)

## Helpful Documents
Refer to the docs below to be able to test your own images with any changes and be able to contribute them to the repository
- [Krkn Project Governance](https://github.com/krkn-chaos/community/blob/main/GOVERNANCE.md) for the contributor ladder, Maintainer Council responsibilities, and project decision-making
- [Getting Started](/docs/getting-started/getting-started-krkn.md)
- [Contribute - Git Pointers](/docs/contribution-guidelines/git-pointers.md)
- [Testing Your Krkn-hub Changes](/docs/developers-guide/testing-changes.md)
- [Contributing Scenario Tests](https://github.com/krkn-chaos/krkn/blob/main/CI/tests_v2/CONTRIBUTING_TESTS.md) — how to write and contribute chaos scenario tests to the krkn CI

## Questions?

Reach out to us on slack if you ever have any questions or want to know how to get started. You can join the kubernetes Slack [here](https://communityinviter.com/apps/kubernetes/community) and can join our [Krkn channel](https://kubernetes.slack.com/archives/C05SFMHRWK1)
