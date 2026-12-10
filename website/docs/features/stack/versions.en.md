# Stack Version

<span class="route">/stack/version</span>
<span class="role role-admin">admin</span>
<span class="role role-devops">devops</span>

A compatibility matrix that shows which tool-version combinations have been
validated. `/stack/versions` renders the same screen.

![Tool-version compatibility matrix](../../assets/screens/stack-versions-light.png#only-light)
![Tool-version compatibility matrix](../../assets/screens/stack-versions-dark.png#only-dark)

## Table

The columns are fixed at seven: **GitLab · Argo CD · Prometheus · Grafana ·
OpenTelemetry · K8s · Status**. A matrix whose ID contains `gitlab-argocd` gets
a `Recommended` badge. You can narrow the list with `Search stacks or tools...`.

!!! warning "Only matrices that include GitLab are shown"
    The table draws only matrices whose name contains `gitlab`. Matrices based
    on GitHub or Gitea **do not appear on this screen**, even if they are
    registered. See the full list on the
    [Stack Version Management](#stack-version-management) screen.

## Validate Current Stack

!!! warning "This button does not work right now"
    The button calls the API with the string `current` in place of the stack
    ID, and the server interprets that as the mode that inspects a stored
    stack. But the validation use case is assembled **without a stack
    repository**, so the call returns a 400 with
    `"persisted validate mode requires a stack repository"`.

    For the same reason, **every call** to
    `POST /api/v1/stacks/{stackId}/validate` in stored-stack mode fails. The
    client-side checks used by the install wizard are not affected.

## Stack Version Management

<span class="route">/admin/stack-versions</span>
<span class="role role-admin">admin</span>

The admin screen for compatibility matrices and upgrade bundles. In the sidebar it
sits inside the "DevSecOps Stack" group, but its path is under `/admin/`.

On the left is the matrix list (name, a `verified` / `untested` /
`unsupported` badge, ID, and `K8s <range> · N tools`). The detail view on the
right shows the Kubernetes version range, a tools table (Name · Helm · App ·
Arch · Min K8s · Tier), and a cluster compatibility table (Cluster · Node
Architectures · Compatibility). Each cluster has a **Refresh Discovery** button
that re-reads its node architectures
(`POST /api/v1/admin/clusters/{id}/refresh-discovery`).

The search and status filter bar appears **only when there are more than 5
matrices**.

A matrix that comes from the [version catalog](#version-catalog) carries a
`Catalog` badge in the list and the detail view, and the detail view shows the
file to change (`catalog/compatibility/<id>.yaml`) instead of the **Edit** and
**Delete** buttons. Every matrix that ships with Nullus comes from the catalog.

!!! warning "New matrix, Edit, and Delete return 404"
    The three buttons call `/api/v1/admin/compatibility/matrices`, but the
    function that registers those routes is **never called** on the server.
    Even if it were, the management option is missing, so it would do nothing.
    Even once the routes are wired, editing or deleting a catalog matrix is
    refused with `409 COMPATIBILITY_MATRIX_READ_ONLY`.

    To add or change a matrix, open a pull request against the
    [version catalog](#version-catalog).

## Version Catalog

The source of truth for compatibility matrices is the repository's
[`catalog/`](https://github.com/cloud-nullus/nullus/tree/main/catalog) directory.
Each matrix is one file, `catalog/compatibility/<id>.yaml`, and
`catalog/versions.yaml` lists the chart and app versions Nullus installs (the
install baseline).

The API embeds the catalog in its binary and **brings the matrices in the
database in line with the catalog when it starts.**

- Matrices in the catalog are inserted or updated, and matrices removed from the
  catalog are deleted. A matrix whose content is unchanged is left alone.
- Matrices created on that installation (`local`) are never touched. If a
  `local` matrix uses the same ID, that catalog matrix is not inserted and a
  warning is logged.
- If the sync fails, the database is left as it was and only a warning
  (`compatibility catalog sync failed`) is logged. The deploy gate keeps judging
  with the matrices already in the database.

To change a catalog matrix, open a pull request that edits
`catalog/compatibility/<id>.yaml`. It takes effect when a Nullus version that
includes the pull request starts. The file format and the checks are described in
the repository's
[`catalog/README.md`](https://github.com/cloud-nullus/nullus/blob/main/catalog/README.md).

## Upgrade Bundles

<span class="route">/admin/stack-versions?tab=upgrade-bundles</span>
<span class="role role-admin">admin</span>

The second tab of the same screen, **Upgrade Bundles**. It registers and manages
the **verified upgrade paths** (source chart version → target chart version) that
the **Version Upgrade** tab in Stack List offers as candidates. Bundles belong to
the whole platform, not to an organization. Argo CD is the only tool that can be
upgraded today.

The table shows tool · path (source → target, with app versions) · risk · backup ·
fixed CVEs · status · registration date, and each status gets the action buttons
it can move to.

| Status | Meaning | Can move to |
|------|----|-------------|
| **Draft** | Hidden from candidates | **Mark verified** (rehearsal confirmation required) · **Revoke** |
| **Verified** | Offered as a candidate on every stack running the source version | **Deprecate** · **Revoke** |
| **Deprecated** | No longer offered | **Mark verified** (rehearsal confirmation required) · **Revoke** |
| **Revoked** | Withdrawn | — (cannot be undone) |

Register with **New bundle**. Picking a tool fills in the Helm release name, chart
name and chart repository; then enter the source and target chart versions and app
versions, risk level, expected disruption, release notes, fixed CVEs, supported
architectures, and **Require a backup from the last 24 hours before running**. With
**Register as** set to **Verified**, you must tick **I rehearsed this path on a real
cluster** — otherwise the server refuses (`UPGRADE_BUNDLE_REHEARSAL_REQUIRED`). That
is what keeps an unrehearsed path from ever becoming runnable.

!!! note "What the server checks"
    Whether the tool is supported, whether the source and target chart versions parse
    and the target is higher, whether the chart repository is `https` · `http` · `oci`,
    and whether CVEs look like `CVE-YYYY-NNNN`. A bundle with the same ID or the same
    path (tool · source · target) is a 409. The target app version is what the health
    check compares with the server image tag after the upgrade — a wrong value rolls
    the upgrade back.

Registration and status changes are written to the audit log
(`register_upgrade_bundle` · `change_upgrade_bundle_status`). The rehearsal procedure
and what a bundle means are in the design document `Nullus_OSS_업그레이드_설계.md` §12.

## APIs it calls

| Action | Endpoint |
|------|-----------|
| Matrix list | `GET /api/v1/stacks/compatibility` |
| Validate stack | `POST /api/v1/stacks/{stackId}/validate` |
| Refresh node discovery | `POST /api/v1/admin/clusters/{id}/refresh-discovery` |
| Bundle list · register | `GET` · `POST /api/v1/admin/upgrade-bundles` |
| Change bundle status | `PATCH /api/v1/admin/upgrade-bundles/{id}/status` |
