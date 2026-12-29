# Chronicle Card v1.16.0 — Signed Thumbnails, Custom CSS and Severity Rules

Thumbnails from Home Assistant paths that need a login now load, and there are three new options: custom CSS, a row limit, and keyword rules for severity. Existing configs look the same as before.

## Bug Fixes

- **Thumbnails under `/api/` and `/media/` load (#43).** An `image_template` that pointed at a path like `/api/unifiprotect/thumbnail/…` showed a broken image, because the browser can't send your login with an image request. The card now signs these paths, as it already did for clips. `image_template` also accepts `media-source://` ids, and REST `mediaUrl` / `media_url_template` images are signed too. Thanks @simbaja for the report and the suggested fix.
  - Signed URLs are reused between refreshes and renewed well before they expire, so a dashboard that stays open keeps its images. They are also renewed after Home Assistant restarts.
  - `/local/` files, URLs on other servers and URLs that are already signed are left alone.
  - `/api/camera_proxy/<camera>` now works in `image_template`. It shows the camera's current picture, not the one from the time of the event.
- **Clips and images with `#`, `?` or `%` in the file name** no longer break when they are signed.

## New Features

- **Custom CSS (#42).** `appearance.styles` takes CSS for the card and the detail dialog. Elements inside the timeline have named parts for `::part(...)`. The [README](https://github.com/KadenThomp36/chronicle-card#custom-css) lists them all. Thanks @simbaja.

  ```yaml
  appearance:
    styles: |
      ha-card { background: rgba(20, 20, 30, 0.8); }
      chronicle-vertical-timeline::part(event-title) { color: var(--primary-color); }
      .dialog { border-radius: 8px; }
  ```

- **Row limit (#42).** `max_rows` limits how many rows the timeline shows. A group counts as one row, however many events it holds. Thanks @simbaja.
- **Severity by keyword for REST and WebSocket sources (#41).** `severity_map` sets the severity of events whose title, category or label contains some text. A valid severity from the API comes first, then the first matching rule, then `default_severity`. Thanks @djamelinfo.

  ```yaml
  sources:
    - type: rest
      url: /api/some_integration/events
      severity_map:
        "Left Open": warning
      default_severity: info
  ```

## Visual editor

- **Max rows** is with the general options, **Custom CSS** is under Appearance, and **Severity map** is under Appearance in REST sources.

## Other changes

- An unknown severity value from an API now falls back to `severity_map`, `default_severity` or `info`, instead of showing up as an untranslated badge.
