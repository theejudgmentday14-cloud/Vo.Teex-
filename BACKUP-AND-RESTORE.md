# Vo.Teex Backup & Recovery Plan

This starter is a front-end preview. It has no live database, authentication service, or uploaded member files, so it cannot yet make automatic backups of real member data. This guide protects the website source now and explains what must be enabled before launch.

## 1. Keep more than one copy of the website

1. Keep the original ZIP in a safe folder on your computer or phone.
2. Upload a second copy to a cloud drive you control (for example, Google Drive).
3. Keep the source in a private GitHub repository so earlier versions can be restored if a change breaks the site.
4. Whenever the website is updated, save a new dated ZIP. Do not overwrite the only working copy.

Suggested file names: `Vo.Teex-backup-YYYY-MM-DD.zip`.

## 2. Restore the website from a ZIP

1. Download a known-good backup ZIP.
2. Extract it into a new folder (do not delete the current folder first).
3. Open `Vo.Teex/index.html` to check the preview.
4. Publish the restored files to your hosting provider.
5. Check the home page, profile, avatar preview, and navigation after publishing.

## 3. Before real members join: enable backend backups

When Vo.Teex is connected to Firebase, configure and test:

- Scheduled Firestore exports to a separate Cloud Storage backup bucket.
- Cloud Storage object versioning or retention for uploaded profile photos, avatars, posts, and videos.
- A separate backup location/account with restricted access.
- Daily backups, plus a weekly retention copy; choose retention based on legal and operational needs.
- Monitoring/alerts when a scheduled backup fails.
- A documented restore test at least once before launch and periodically afterward.

A Firestore export does not automatically back up Storage files, hosting configuration, authentication users, or third-party service settings. Plan and test each separately. Never put service-account keys, passwords, or private credentials in this ZIP or a public repository.

## Important status

The current Vo.Teex starter has no automatic cloud backup or one-click restore feature. The steps above are the safe recovery process for the source files today. Automatic database and media backups require the production Firebase/backend project and properly secured server-side configuration.
