# Backup and restore check results

Run: 2026-12-29T15:54:57.952Z

| Check | Result |
| --- | --- |
| Test database has orders to back up | pass |
| Backup runs | pass |
| Second backup links unchanged photos instead of copying them | pass |
| Backup files can be read only by their owner | pass |
| Old backups are removed past BACKUP_KEEP | pass |
| Backup refuses a folder inside the public photo folder | pass |
| Site creates its tables in the empty database | pass |
| Restore into the empty database | pass |
| Restore refuses to overwrite orders without --replace | pass |
| Restore with --replace | pass |
| Every table matches the original row for row | pass |
| Photos are back | pass |
| A damaged backup is refused before anything changes | pass |
| Owner can sign in on the restored copy | pass |
| Restored photo is served | pass |
| New orders continue the order numbers | pass |
