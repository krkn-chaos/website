---
title: Backup and Restore
description: Back up and restore Krkn Operator configuration state
weight: 8
operator_docs_version: v1.2.0
operator_docs_page_key: administration/backup-restore
---

# Backup and Restore <a href="/docs/krkn-operator/versions/v1.2.0/#permission-model"><span class="krkn-badge krkn-badge--admin">Admin</span></a>

The Krkn Operator includes a built-in backup and restore feature accessible from the web console. Backups contain portable operator configuration for:

- **Users and groups**
- **Job categories**
- **Cluster targets and target authentication**
- **OIDC identity provider configuration**
- **Cloud credentials**
- **Saved workflow templates**
- **Private registries**
- **Elasticsearch configuration**
- **Completed scenario and graph run history** (succeeded, failed, partially failed, and cancelled)
- **Generated reports**
- **Provider registrations** (included for inventory; not applied on restore)

The backup also includes the operator-managed secrets required for these settings.

This feature is not a complete Kubernetes or cluster backup. It does not include active runs, runtime registration objects, ACM integration data, uploaded files, file metadata, or the JWT signing key.

---

## Encryption

Backup archives are encrypted by default using AES-256-GCM with a passphrase-derived key (PBKDF2, 600,000 iterations, SHA-256). Passphrases must be at least 15 characters.

When creating a backup through the console, the **Encrypt backup** checkbox is enabled by default. Enter a passphrase to generate an encrypted `.tar.gz.enc` archive. To create a plaintext `.tar.gz` archive, uncheck **Encrypt backup**.

When restoring an encrypted archive, enter the same passphrase used during backup. Plaintext archives require the **Allow unencrypted restore** checkbox to be enabled.

---

## Creating a Backup

1. Navigate to the **Backup & Restore** card in the console.
2. Enter a passphrase (at least 15 characters), or uncheck **Encrypt backup** for a plaintext archive.
3. Click **Download Backup**.
4. The operator creates the archive and either streams it as a download or uploads it to configured remote storage.

{{% notice warning %}}
**Security:** Backup archives contain sensitive configuration data, including target connection details, cloud credentials, and operator-managed secrets. Store backups securely and restrict access to authorized administrators.
{{% /notice %}}

### Remote storage (S3)

When S3 backup storage is configured for the operator, archives are uploaded to S3 and a short-lived presigned download URL is returned. The console can also fall back to a local download if the S3 upload fails.

S3 configuration is cluster configuration. Running `export` in your local shell
does not configure the operator pod.

For Helm installations, create a values file such as `backup-values.yaml`:

```yaml
backup:
  s3:
    # Required. Setting a non-empty bucket enables operator-managed S3 storage.
    bucket: krkn-backups
    # Optional for AWS. The default is us-east-1.
    region: us-west-2
    # Optional object-key prefix. The chart default is krkn-operator/backups.
    prefix: krkn-operator/backups
    # Optional settings for S3-compatible services such as MinIO.
    # endpoint: https://s3.example.com
    # forcePathStyle: true
    # presignTTL: 15m
    # kmsKeyID: arn:aws:kms:us-west-2:123456789012:key/example
```

Apply the values when installing or upgrading the chart:

```bash
helm upgrade --install krkn-operator \
  oci://quay.io/krkn-chaos/charts/krkn-operator \
  --version <VERSION> \
  --namespace krkn-operator-system \
  --create-namespace \
  -f backup-values.yaml
```

The chart maps these values to the operator environment:

| Helm value | Operator environment variable | Description |
|------------|-------------------------------|-------------|
| `backup.s3.bucket` | `KRKN_BACKUP_S3_BUCKET` | S3 bucket name; setting this enables S3 storage |
| `backup.s3.prefix` | `KRKN_BACKUP_S3_PREFIX` | Object-key prefix |
| `backup.s3.region` | `KRKN_BACKUP_S3_REGION` | AWS region |
| `backup.s3.endpoint` | `KRKN_BACKUP_S3_ENDPOINT` | HTTPS endpoint for an S3-compatible service |
| `backup.s3.forcePathStyle` | `KRKN_BACKUP_S3_FORCE_PATH_STYLE` | Use path-style addressing when required by the S3-compatible service |
| `backup.s3.presignTTL` | `KRKN_BACKUP_S3_PRESIGN_TTL` | Presigned URL lifetime; the default is 15 minutes and the maximum is 24 hours |
| `backup.s3.kmsKeyID` | `KRKN_BACKUP_S3_KMS_KEY_ID` | Optional AWS KMS key ID for server-side encryption |

The operator uses the AWS SDK default credential chain. Configure access through
the platform's workload identity, IAM role, or another supported credential
provider for the operator's service account. Do not place long-lived AWS
credentials in the console or a committed values file.

### Custom HTTPS upload destinations

The **Remote backup upload URL** field is a separate, per-backup option. It is
not the S3 bucket setting above. It accepts an HTTPS `PUT` destination, such as a
presigned upload URL. The destination host must be allowlisted by the operator.

For Helm, configure the allowlist through `operator.extraEnv`:

```yaml
operator:
  extraEnv:
    - name: KRKN_BACKUP_UPLOAD_ALLOWED_HOSTS
      value: "uploads.example.com,storage.example.com"
```

The value is a comma-separated list of hostnames. Use hostnames only—do not
include `https://`, a path, credentials, or query parameters. The operator
rejects non-HTTPS URLs and hosts that are not on this list. A destination that
will later be used for remote restore must also allow `GET` requests.

---

## Restoring from a Backup

### Upload restore

1. Open the **Backup & Restore** card in the console.
2. Click **Upload & Restore**.
3. Select a previously downloaded `.tar.gz` or `.tar.gz.enc` backup archive.
4. If the archive is encrypted, enter the passphrase. For plaintext archives, enable **Allow unencrypted restore**.
5. Confirm the restore and monitor progress from the same page.

Only one restore can run at a time. The maximum upload size is 128 MB.

### Restore from URL

The operator also supports restoring from a remote HTTPS URL. The console sends the URL to the operator, which downloads the archive, validates it, and runs the restore. Downloads reject embedded credentials, private/loopback destinations, and unsafe redirects.

Allowed restore hosts must be configured via the `KRKN_BACKUP_RESTORE_ALLOWED_HOSTS` environment variable on the operator deployment.

### Restore behavior

The restore runs asynchronously. Existing resources are updated with the corresponding configuration from the backup, while resources that do not exist are created. Resources absent from the backup are not deleted.

Source-cluster provider registrations are included in the archive for inventory purposes but are not applied during restore. The operator migrates compatible provider settings when a matching destination provider is available.

After the restore completes, the operator refreshes the connectivity status of restored target clusters.

{{% notice warning %}}
Restoring a backup changes the current operator configuration. Before restoring an older archive, create a backup of the current state.
{{% /notice %}}

---

## Restore Status

Restore status is available from the same page and can be:

- **In progress**
- **Completed**
- **Failed**

Restore job status is held in memory and is not persisted across operator restarts.

---

## CLI Backup and Restore

Backup and restore are also available through `krknctl`. See the [krknctl backup and restore documentation](/docs/krknctl/usage/#backup-namespace-flags) for CLI usage, including S3 upload, HTTPS upload, and remote restore sources.
