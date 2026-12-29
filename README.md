# Chronicle Card

[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-support-yellow?style=flat&logo=buy-me-a-coffee)](https://buymeacoffee.com/kadenthomp36)
[![HACS Default][hacs-badge]][hacs-url]
[![GitHub Release][release-badge]][release-url]
[![License][license-badge]][license-url]

[![Open your Home Assistant instance and open a repository inside the Home Assistant Community Store.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=KadenThomp36&repository=chronicle-card&category=plugin)

A universal, extensible timeline card for [Home Assistant](https://www.home-assistant.io/). Display events from **any source** — calendar entities, REST APIs, Frigate, entity state history, or manually defined events — in a single, interactive timeline.

![Chronicle Card Preview](https://raw.githubusercontent.com/KadenThomp36/chronicle-card/main/images/preview.png)

---

## Features

- **5 built-in source adapters** — Calendar entities, REST/WebSocket APIs, entity state history, HA logbook, static YAML events
- **Vertical & horizontal layouts** — Toggle between a scrollable timeline and a horizontal card ribbon
- **Automatic icon & color inference** — 150+ keyword rules match event titles to MDI icons and colors, no config needed
- **Event grouping** — Clusters rapid events (e.g. 5 motion detections in 2 minutes) into expandable groups
- **Thumbnail support** — Displays event images from cameras, Frigate snapshots, or any URL. Home Assistant paths that need a login are signed for you
- **Severity system** — Critical / Warning / Info / Debug badges with customizable colors, and keyword rules for REST/WebSocket events
- **Custom CSS** — Restyle any part of the card and the detail dialog with `appearance.styles`
- **Native actions** — Tap/hold actions and action buttons use Home Assistant's own action handler (perform-action with confirmation, navigate, url, more-info, toggle, assist)
- **Detail dialog** — Click any event for a rich popup with full description, image, metadata, and actions
- **Visual config editor** — Full GUI editor in the HA dashboard editor, no YAML required
- **Localization** — State labels, attribute values, dates and times come from Home Assistant itself in your profile's language, 12/24h setting and time zone; card strings in English, German, French, Spanish, Italian, Portuguese, Dutch, Swedish, Polish
- **Lightweight** — Live updates come from the state stream Home Assistant already sends the dashboard (no extra subscriptions); polling, template and media results are cached

---

## Installation

### HACS (Recommended)

Chronicle Card is in the **HACS default store**. Click the badge below to open the repository inside your HACS instance, or follow the manual steps:

[![Open your Home Assistant instance and open a repository inside the Home Assistant Community Store.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=KadenThomp36&repository=chronicle-card&category=plugin)

1. Open HACS in your Home Assistant instance
2. Search for **Chronicle Card** and click **Download**
3. Refresh your browser. HACS registers the dashboard resource automatically; if you manage dashboards in YAML mode, add `/hacsfiles/chronicle-card/chronicle-card.js` as a **JavaScript Module** resource yourself

Requires Home Assistant **2024.8** or newer.

### Manual

1. Download `chronicle-card.js` from the [latest release][release-url]
2. Copy it to `/config/www/chronicle-card.js`
3. Add the resource in **Settings > Dashboards > Resources**:
   - URL: `/local/chronicle-card.js`
   - Type: JavaScript Module

---

## Quick Start

Add the card to any dashboard:

```yaml
type: custom:chronicle-card
title: Home Timeline
sources:
  - type: calendar
    entity: calendar.home_events
```

That's it. The card will fetch events from the calendar entity, automatically assign icons and colors based on event titles, and render them in a vertical timeline.

---

## Configuration

### Card Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `type` | string | **Required** | Must be `custom:chronicle-card` |
| `title` | string | `""` | Card title displayed in the header |
| `layout` | string | `vertical` | `vertical` or `horizontal` |
| `show_layout_toggle` | boolean | `true` | Show button to switch layouts |
| `max_events` | number | `50` | Maximum events to display |
| `max_rows` | number | *none* | Maximum rows to display. A single event is one row and a group is one row, however many events it holds. Applied after `max_events` and grouping |
| `days_back` | number | `7` | How far back to look. Whole numbers are calendar days — `0` = today since midnight, `1` = yesterday and today. Decimals are a rolling window (`0.5` = the last 12 hours) |
| `days_forward` | number | `0` | Look ahead for upcoming calendar/static events, same day semantics as `days_back` |
| `time_format` | string | *profile* | `12h` or `24h`. Unset follows your Home Assistant profile (as do date format and time zone) |
| `language` | string | *auto* | Override the card's language (`en`, `de`, `fr`, `es`, `it`, `pt`, `nl`, `sv`, `pl`) |
| `show_header` | boolean | `true` | Show the card header |
| `sources` | list | **Required** | Array of source configurations (see below) |
| `filters` | object | `{}` | Filter configuration |
| `grouping` | object | `{}` | Grouping configuration |
| `appearance` | object | `{}` | Appearance configuration |

### Sources

Each source defines where events come from. You can configure multiple sources and they all merge into a single timeline.

#### Calendar Source

Fetches events from any Home Assistant calendar entity.

```yaml
sources:
  - type: calendar
    entity: calendar.home_events
    name: Home Events              # Optional display name
    default_icon: mdi:calendar     # Fallback icon
    default_color: "#4CAF50"       # Fallback color
    default_severity: info         # Fallback severity

days_forward: 7                    # Card option: also show the coming week
```

All-day events show without a time. Combine `days_forward` with `days_back: 0` for an agenda of today and the days ahead.

#### REST Source

Fetches events from any REST API or Home Assistant WebSocket command.

```yaml
sources:
  # External or internal REST API
  - type: rest
    url: /api/some_integration/events
    name: My Events
    response_path: data.events     # Dot-notation path to the events array
    field_map:                     # Map API fields to Chronicle fields
      id: uid
      title: name
      start: timestamp
      description: details
      mediaUrl: image_url
      category: type
    severity_map:
      "Left Open": warning
    default_severity: info
    poll_interval: 60              # Seconds between fetches (default: 30)

  # Home Assistant WebSocket command
  - type: rest
    name: Frigate Events
    ws_params:
      type: frigate/events/get
      limit: 50
    field_map:
      id: id
      title: label
      start: start_time
      category: label
      entityId: camera
    media_url_template: /api/frigate/notifications/{id}/snapshot.jpg
```

For REST and WebSocket sources, `severity_map` matches case-insensitive substrings in the combined title, category, and label. Chronicle uses a valid severity from the API (including `field_map.severity`) first, then the first matching valid rule in map order, then a valid `default_severity`, then `info`. The supported values are `critical`, `warning`, `info`, and `debug`. Blank patterns and invalid severity values are skipped.

In the visual editor, open the source's **Appearance** section to edit **Severity map**.

#### History Source

Converts entity state changes into timeline events. State labels come from Home Assistant's own formatting — device-class aware and in your language — so a `binary_sensor` with `device_class: door` produces **"Front Door Open"** / **"Front Door Closed"**, and a motion sensor **"Hallway Motion Detected"**, without any configuration. New state changes appear live.

```yaml
sources:
  - type: history
    entities:
      - binary_sensor.front_door
      - lock.front_door_lock
      - alarm_control_panel.home
    name: Security History
    default_severity: warning
```

You can override how state values are displayed using `state_map`:

```yaml
sources:
  - type: history
    entities:
      - binary_sensor.garage_tilt
    name: Garage
    state_map:
      "on": "Garage Opened"
      "off": "Garage Closed"
```

**Per-state colors and icons** — `state_color` and `state_icon` map raw state values to colors/icons, so e.g. an alarm panel can show armed states in green and arming in orange. States not listed fall back to the normal resolution chain (`color`/`icon` → fuzzy inference → defaults):

```yaml
sources:
  - type: history
    entities:
      - alarm_control_panel.home
    entity_config:
      alarm_control_panel.home:
        color: "#ff725d"          # fallback for unlisted states (e.g. disarmed)
        state_color:
          arming: "#ff9800"
          armed_home: "#80ff87"
          armed_away: "#80ff87"
        state_icon:
          armed_away: mdi:shield-lock
```

**Show attribute values** — `show_attributes` adds a line with the listed attributes, formatted by Home Assistant (translated names, units), e.g. "Temperature: 21.5 °C". It uses the historical per-state value when available and is shown in compact mode too:

```yaml
sources:
  - type: history
    entities:
      - climate.living_room
      - light.kitchen
    entity_config:
      climate.living_room:
        show_attributes: [temperature]
      light.kitchen:
        show_attributes: [brightness]
```

**Per-entity overrides** let you customize filtering, naming, and appearance for individual entities within a single source:

```yaml
sources:
  - type: history
    name: Doors & Locks
    entities:
      - binary_sensor.front_door
      - lock.front_door_lock
    entity_config:
      binary_sensor.front_door:
        name: Front Entry
        state_filter:
          - "on"
      lock.front_door_lock:
        state_filter:
          - locked
          - unlocked
        state_map:
          locked: "Secured"
          unlocked: "Opened"
        severity: warning
        icon: mdi:lock-alert
```

Per-entity settings override source-level defaults, which override auto-detected device class defaults. Entities without `entity_config` use smart defaults automatically.

**Image thumbnails** — `image_template` can be a plain URL/path (`/local/door.png`) or a Jinja2 template rendered per event:

```yaml
sources:
  - type: history
    entities:
      - binary_sensor.front_door
    name: Door Activity
    image_template: >-
      {% if state == 'on' %}
        /local/door_open.png
      {% else %}
        /local/door_closed.png
      {% endif %}
```

Template variables: `entity_id`, `state`, `old_state`, `timestamp`, `attributes`, `source_name`. Results are cached, so polling doesn't re-render them. Plain (non-Jinja) strings can use the same `{field}` placeholders as actions, e.g. `/local/snapshots/{entity_id}.jpg`.

**Video clips** — `clip_template` works the same way and plays the clip in the detail dialog, while the thumbnail stays the still image. It accepts a URL/path, a `media-source://` id (e.g. a file in your media folder) or a Jinja2 template. `clip_url_template` is accepted as another name for it, the same as on REST sources. Authenticated HA paths are signed here too. See [Clip playback on iPhone/iPad](#clip-playback-on-iphoneipad) for what happens when a clip can't play.

```yaml
sources:
  - type: history
    entities:
      - binary_sensor.driveway_motion
    image_template: /local/snapshots/driveway_latest.jpg
    clip_template: >-
      media-source://media_source/local/clips/driveway_{{ as_timestamp(timestamp) | timestamp_custom('%Y%m%d_%H%M%S', true) }}.mp4
```

**Paths that need a login** — Home Assistant paths under `/api/` and `/media/` (UniFi Protect thumbnails, Frigate snapshots, files in your media folder) are signed automatically for thumbnails and clips, and `media-source://` ids are resolved. This applies to REST `mediaUrl` / `media_url_template` images as well. `/local/` files, URLs on other servers and URLs that are already signed are used as they are.

```yaml
sources:
  - type: history
    entities:
      - event.front_door_camera_smart_detection
    image_template: >-
      {% if attributes.get('event_id') %}
        /api/unifiprotect/thumbnail/{{ config_entry_id(entity_id) }}/{{ attributes.get('event_id') }}
      {% endif %}
```

> **Note:** `/api/camera_proxy/<camera>` works too, but it always shows the camera's current picture, not the one from the time of the event. For that, use an image saved per event, such as the [snapshots blueprint](#camera-detection-snapshots-blueprint) makes.

**Tap & hold actions** — Use Home Assistant's standard actions on timeline events (available on every source type):

```yaml
sources:
  - type: history
    entities:
      - binary_sensor.front_door
    name: Front Door
    tap_action:
      action: more-info        # Opens HA's native entity dialog
    hold_action:
      action: navigate
      navigation_path: /lovelace/cameras
```

Every Home Assistant action type works — `more-info`, `toggle`, `navigate`, `url`, `perform-action` (with optional `confirmation`), `assist`, `fire-dom-event`, `none` — because the card hands them to HA's own action handler. With no action configured, tap opens the Chronicle detail dialog. String fields support [`{field}` placeholders](#actions).

#### Logbook Source

Displays Home Assistant logbook entries — including automation and script triggers that are **too fast for the history database** to record (e.g. an automation that fires a notification and returns to idle within milliseconds). Entries render as the logbook line, e.g. *"Noise above 30dB triggered by state of binary_sensor.entry_sound"*.

```yaml
sources:
  - type: logbook
    name: Noise Alerts
    entities:
      - automation.noise_above_30db
      - automation.noise_above_50db
```

Logbook sources are poll-based (the logbook has no lightweight push channel) — new entries appear on the next poll (`poll_interval`, default 30s). Per-entity `entity_config` overrides (`name`, `icon`, `color`, `severity`, `title_template`, `description_template`, `show_description`, `image_template`, `clip_template`, `tap_action`, `hold_action`) work the same as for history sources. `image_template` and `clip_template` also work the same as for history: `state` is the logbook entry's state, and `old_state` and `attributes` are empty.

**Custom title and description** — by default an entry's title is its name followed by its message, and the description repeats the message. `title_template` and `description_template` reshape that with `{field}` placeholders, and `show_description: false` drops the description line. This suits entries you write yourself with the [`logbook.log`](https://www.home-assistant.io/integrations/logbook/#adding-custom-entries) action — put a short headline in `name` and the details in `message` (set `entity_id` to one of the source's entities so the entry is picked up):

```yaml
# In an automation
- action: logbook.log
  data:
    entity_id: switch.dishwasher
    name: Dishwasher · Delayed Start
    message: "Program {{ program }} · starts in {{ delay }} h · {{ reason }}"
```

```yaml
# In the card
sources:
  - type: logbook
    entities: [switch.dishwasher, automation.noise_alert]
    title_template: "{name}"          # "Dishwasher · Delayed Start"
    description_template: "{message}" # details underneath
    entity_config:
      automation.noise_alert:
        show_description: false       # title only for this one
```

Logbook placeholders: `{name}` (the entry name, or your `entity_config` name), `{message}`, `{entity_name}` (the entity's friendly name), `{entity_id}`, `{state}`, `{domain}`, and the logbook's `context_*` fields describing the cause (e.g. `{context_name}`, `{context_entity_id}`, `{context_user_id}`). `{title}` and `{description}` insert the default text, and the general placeholders from [Actions](#actions) work too. A placeholder with no value for an entry expands to nothing; a title that would be empty keeps the default. Per-entity settings win over source-level ones. History sources accept the same three options — see [Source Options (History)](#source-options-history). To let long titles and messages wrap instead of being cut off, see `title_lines` / `description_lines` under [Appearance](#appearance).

#### Static Source

Define events directly in YAML. Useful for scheduled reminders or manual entries.

```yaml
sources:
  - type: static
    name: Reminders
    events:
      - title: Change HVAC Filter
        start: "2025-04-01T10:00:00"
        icon: mdi:air-filter
        color: "#FF9800"
        severity: info
        category: maintenance
      - title: Smoke Detector Battery Check
        start: "2025-04-15T09:00:00"
        icon: mdi:smoke-detector
        severity: warning
```

`start`, `end`, `title` and `description` can also be Jinja2 templates. They're rendered by Home Assistant on every refresh, so relative times like `now()` stay current:

```yaml
sources:
  - type: static
    name: Upcoming
    events:
      - title: "Dishwasher done"
        start: "{{ now() + timedelta(hours=3) }}"
      - title: "Next alarm"
        start: "{{ states('sensor.phone_next_alarm') }}"
        description: "{{ state_attr('sensor.phone_next_alarm', 'Package') }}"
```

Dates may be ISO strings (`2025-04-01T10:00:00`, `2025-04-01 10:00:00+01:00`), date-only (`2025-04-01`, an all-day event) or epoch seconds (`as_timestamp(...)`). An event whose start can't be parsed is skipped with a warning in the browser console. To see future events, set `days_forward`.

### Source Options (All Types)

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `type` | string | **Required** | `calendar`, `rest`, `history`, `logbook`, or `static` |
| `name` | string | `""` | Display name for the source |
| `default_icon` | string | *auto* | Fallback icon (e.g. `mdi:calendar`; any icon set HA knows works) |
| `default_color` | string | *auto* | Fallback hex color (e.g. `#4CAF50`) |
| `default_severity` | string | `info` | `critical`, `warning`, `info`, or `debug` |
| `icon_map` | object | `{}` | Keyword-to-icon mapping (see [Icon Resolution](#icon--color-resolution)) |
| `color_map` | object | `{}` | Keyword-to-color mapping |
| `actions` | list | `[]` | Action buttons shown on each event (see [Actions](#actions)) |
| `tap_action` | object | *dialog* | [HA action](https://www.home-assistant.io/dashboards/actions/) on tap. Unset opens the detail dialog |
| `hold_action` | object | — | HA action on hold (500 ms) |

### Source Options (Calendar)

| Option | Type | Description |
|--------|------|-------------|
| `entity` | string | Calendar entity ID (e.g. `calendar.home_events`) |

### Source Options (REST)

| Option | Type | Description |
|--------|------|-------------|
| `url` | string | REST API URL. Internal paths use `hass.callApi`, full URLs use `fetch` |
| `ws_params` | object | WebSocket message params (alternative to `url`). E.g. `{ type: "frigate/events/get" }` |
| `response_path` | string | Dot-notation path to the events array in the response (e.g. `data.events`) |
| `field_map` | object | Map response fields to Chronicle fields. Keys are Chronicle field names, values are source field names |
| `severity_map` | object | Keyword-to-severity rules for REST and WebSocket events (e.g. `{"Left Open": "warning"}`) |
| `media_url_template` | string | URL template with `{field}` placeholders (e.g. `/api/frigate/notifications/{id}/snapshot.jpg`). Home Assistant paths are signed automatically |
| `clip_url_template` | string | Video clip URL template, same `{field}` placeholders. The detail dialog plays the clip in an inline video player instead of the still/gif. For Frigate clip URLs, Safari and iOS play the matching HLS playlist automatically (see [Clip playback on iPhone/iPad](#clip-playback-on-iphoneipad)) |
| `poll_interval` | number | Seconds between fetches (default: 30) |

**Field map keys:** `id`, `title`, `description`, `start`, `end`, `mediaUrl`, `mediaContentId`, `icon`, `color`, `category`, `label`, `severity`, `entityId`, `entityName`

### Source Options (History)

| Option | Type | Description |
|--------|------|-------------|
| `entities` | list | Entity IDs to track state changes for (recommended) |
| `entity` | string | Single entity ID (shorthand — use `entities` for multiple) |
| `state_filter` | list | Source-level default: only log events when the new state matches one of these values |
| `state_map` | object | Source-level default: override state labels (e.g. `{"on": "Opened", "off": "Closed"}`) |
| `state_color` | object | Source-level default: per-state color overrides, keyed by raw state value |
| `state_icon` | object | Source-level default: per-state MDI icon overrides, keyed by raw state value |
| `show_attributes` | list | Source-level default: attributes shown under each event |
| `title_template` | string | Custom event title with `{field}` placeholders: `{name}`, `{entity_name}`, `{new_label}`, `{old_label}`, `{new_state}`, `{old_state}`, `{device_class}`, `{attributes.<name>}`, `{title}` (the default title)… e.g. `"{name} is {new_label}"` |
| `description_template` | string | Custom description, same placeholders (`{description}` is the default, "Off → On") |
| `show_description` | boolean | `false` hides the description line for this source's events (default `true`) |
| `entity_config` | object | Per-entity overrides, keyed by entity ID. See table below |
| `image_template` | string | Thumbnail: a URL/path, or a Jinja2 template rendered per event. Variables: `entity_id`, `state`, `old_state`, `timestamp`, `attributes`, `source_name` |
| `clip_template` | string | Video clip for the detail dialog: a URL/path, `media-source://` id or Jinja2 template (same variables). `clip_url_template` is accepted as an alias |

**Per-Entity Config** (`entity_config.<entity_id>`):

| Option | Type | Description |
|--------|------|-------------|
| `name` | string | Custom display name (overrides friendly name) |
| `state_filter` | list | Only log events matching these states (overrides source-level) |
| `state_map` | object | Override state labels for this entity (overrides source-level) |
| `state_color` | object | Per-state color overrides for this entity (e.g. `{"armed_away": "#80ff87"}`) |
| `state_icon` | object | Per-state MDI icon overrides for this entity |
| `show_attributes` | list | Attributes shown under each event (e.g. `[temperature, brightness]`) |
| `title_template` | string | Title template for this entity (overrides source-level) |
| `description_template` | string | Description template for this entity (overrides source-level) |
| `show_description` | boolean | Show/hide the description line for this entity (overrides source-level) |
| `icon` | string | MDI icon override for this entity |
| `color` | string | Hex color override for this entity |
| `severity` | string | Severity override (`critical`, `warning`, `info`, `debug`) |
| `image_template` | string | Per-entity image template override |
| `clip_template` | string | Per-entity clip template override |
| `tap_action` | object | Per-entity tap action override |
| `hold_action` | object | Per-entity hold action override |

### Source Options (Logbook)

| Option | Type | Description |
|--------|------|-------------|
| `entities` | list | Entity IDs whose logbook entries to show (required) |
| `entity` | string | Single entity ID (shorthand) |
| `title_template` | string | Custom event title with `{field}` placeholders, e.g. `"{name}"`. Default: `{name} {message}` (see [Logbook Source](#logbook-source)) |
| `description_template` | string | Custom description, e.g. `"{message}"` or `"by {context_name}"`. Default: `{message}` |
| `show_description` | boolean | `false` hides the description line (default `true`) |
| `entity_config` | object | Per-entity overrides (`name`, `icon`, `color`, `severity`, `title_template`, `description_template`, `show_description`, `image_template`, `clip_template`, `tap_action`, `hold_action`), keyed by entity ID |
| `image_template` | string | Thumbnail: a URL/path or Jinja2 template, as for history sources |
| `clip_template` | string | Video clip for the detail dialog, as for history sources (alias: `clip_url_template`) |
| `poll_interval` | number | Seconds between fetches (default: 30) |

### Source Options (Static)

| Option | Type | Description |
|--------|------|-------------|
| `events` | list | Array of event objects with `title`, `start`, and optional `description`, `end`, `icon`, `color`, `severity`, `category`. `start`, `end`, `title` and `description` accept Jinja2 templates |

### Filters

Narrow down which events are displayed.

```yaml
filters:
  categories:
    - person
    - vehicle
  severities:
    - critical
    - warning
  sources:
    - Frigate Events
  entities:
    - binary_sensor.front_door
  search: "front door"
```

| Option | Type | Description |
|--------|------|-------------|
| `categories` | list | Show only these categories. Empty = show all |
| `severities` | list | Show only these severity levels. Empty = show all |
| `sources` | list | Show only events from these source names. Empty = show all |
| `entities` | list | Show only events from these entity IDs. Empty = show all |
| `search` | string | Full-text search filter |
| `exclude_categories` / `exclude_severities` / `exclude_sources` / `exclude_entities` | list | Hide matching events (applied after the filters above) |
| `exclude_search` | string | Hide events containing this text |

### Grouping

Cluster rapid events together into expandable groups.

```yaml
grouping:
  enabled: true
  window_seconds: 120
  min_group_size: 3
  group_by: category
  group_name: "{count} {label} events"   # optional — see placeholders below
```

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `enabled` | boolean | `true` | Enable/disable event grouping |
| `window_seconds` | number | `120` | Time window in seconds. Events within this window may be grouped |
| `min_group_size` | number | `3` | Minimum events to form a group |
| `group_by` | string | `category` | `category`, `source`, `entity`, or `none` |
| `group_name` | string | *auto* | Custom summary label. Supports `{count}`, `{label}`, `{source}`, `{entity}` placeholders. Falls back to the auto-generated "N X events" summary when unset. |

#### Per-source grouping override

Each source can declare its own `grouping` block. When set, that source's events are grouped in isolation (events from other sources won't mix into the same group), then merged back into the global timeline by timestamp. Sources without an override fall through to the card-level grouping.

```yaml
sources:
  - type: rest
    name: Frigate
    ws_params:
      type: frigate/events/get
      limit: 30
    grouping:
      window_seconds: 60
      min_group_size: 2
      group_by: category
      group_name: "{count} {label} detections"

  - type: history
    name: Doors
    entities: [binary_sensor.front_door, binary_sensor.back_door]
    grouping:
      group_by: entity
      group_name: "{entity} — {count} events"

grouping:
  # still applies to any source that doesn't have its own grouping block
  window_seconds: 120
  group_by: category
```

The visual editor exposes this as a **Grouping override** section inside each source. Blank fields inherit the card-level config; clearing all of them drops the override.

### Appearance

```yaml
appearance:
  card_height: 400px
  compact: false
  show_images: true
  show_icons: true
  show_severity_badge: true
  show_category: true
  animate_new_events: true
  title_lines: 1
  description_lines: 1
  severity_colors:
    critical: "#D32F2F"
    warning: "#FF9800"
    info: "#2196F3"
    debug: "#9E9E9E"
```

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `card_height` | string | `400px` | Fixed height with scroll (e.g. `400px`), `fill` to stretch to the full dashboard height (Panel layout), or `auto` for no limit. In a sections view, giving the card a height in the layout editor also fills it |
| `compact` | boolean | `false` | Single-line events; hides descriptions and tags (attribute lines stay) |
| `show_description` | boolean | *auto* | Show the secondary line (e.g. "Off → On"). Defaults to on, or off in compact mode |
| `show_images` | boolean | `true` | Show event thumbnails |
| `show_icons` | boolean | `true` | Show category icons |
| `show_severity_badge` | boolean | `true` | Show severity level badges |
| `show_category` | boolean | `true` | Show category/label/entity tags |
| `animate_new_events` | boolean | `true` | Slide-in animation for new events |
| `title_lines` | number | `1` | Lines a long event title may wrap onto before it is cut off with "…" (vertical and horizontal layouts). `1` = single line, `0` = no limit |
| `description_lines` | number | `1` | Same for the description line. Line breaks in the text (e.g. a multi-line logbook message) are kept when it wraps |
| `severity_colors` | object | *(see above)* | Override colors per severity level |
| `styles` | string | *none* | Custom CSS for the card and the detail dialog (see below) |

#### Custom CSS

`appearance.styles` is applied after the card's own styles, so your rule wins when the selectors are equally specific. In the visual editor it is **Custom CSS** under **Appearance**.

```yaml
appearance:
  styles: |
    ha-card { background: rgba(20, 20, 30, 0.8); }
    chronicle-vertical-timeline::part(event-title) { color: var(--primary-color); }
    .dialog { border-radius: 8px; }
```

- **Card frame:** use normal selectors: `ha-card`, `.card-header`, `.title`, `.card-content`.
- **Inside the timeline:** use `::part(...)` on `chronicle-vertical-timeline` or `chronicle-horizontal-timeline`.
- **Detail dialog:** use its class names: `.overlay`, `.dialog`, `.close-btn`, `.header-icon`, `.header-title`, `.header-time`, `.severity-tag`, `.tag`, `.description`, `.details`, `.more-info-btn`, `.meta-table`. The background colors of `.header-icon` and `.severity-tag` need `!important`.

The same CSS goes into the card and the dialog, so a `:host` rule affects both.

| Parts | Layouts |
|-------|---------|
| `timeline`, `timeline-inner`, `event-card`, `event-icon`, `event-title`, `event-time`, `event-thumbnail`, `group-header`, `group-icon`, `group-count`, `group-summary`, `group-time`, `group-children`, `empty-state`, `empty-text` | Both |
| `date-section`, `date-header`, `date-label`, `date-line`, `date-count`, `event-row`, `event-description`, `event-details`, `event-tag`, `severity-badge`, `group-row`, `group-thumbnail`, `group-chevron` | Vertical |
| `event-body`, `scroll-btn`, `scroll-btn-left`, `scroll-btn-right` | Horizontal |

### Actions

Add buttons to events. A button takes any [Home Assistant action](https://www.home-assistant.io/dashboards/actions/) — the same keys as `tap_action`:

```yaml
sources:
  - type: calendar
    entity: calendar.cameras
    actions:
      - label: View Camera
        icon: mdi:cctv
        action: navigate
        navigation_path: /lovelace/cameras

      - label: Dismiss
        icon: mdi:close
        action: perform-action
        perform_action: input_boolean.turn_off
        target:
          entity_id: input_boolean.alert_active
        confirmation:
          text: Dismiss this alert?

      - label: Trigger Alarm
        icon: mdi:alarm-light
        type: fire-event
        eventType: custom_alarm
        eventData:
          zone: front_yard
```

| Option | Type | Description |
|--------|------|-------------|
| `label` | string | Button text |
| `icon` | string | Optional icon |
| `action` + action keys | | Any HA action: `perform-action` (`perform_action`, `data`, `target`), `navigate` (`navigation_path`), `url` (`url_path`), `more-info`, `toggle`, `assist`, … plus optional `confirmation` |

The older button format still works: `type: service` (`service`, `serviceData`, `target`), `type: navigate` (`url`), and `type: fire-event` (`eventType`, `eventData` — fires a DOM event for other cards to catch).

**Placeholders** — every string in an action (tap/hold actions and buttons) expands `{field}` placeholders against the event it belongs to: `{id}` (the raw upstream id for REST sources — e.g. the Frigate event id), `{entity}`, `{title}`, `{source}`, `{start}`, `{end}`, `{media_url}` (without the signature Chronicle adds for display), `{clip_url}`, `{category}`, `{severity}`, plus any scalar metadata key (e.g. `{new_state}` for history events) and dotted paths into object metadata (e.g. `{attributes.temperature}`). Unknown placeholders are left as-is.

```yaml
tap_action:
  action: navigate
  navigation_path: /media-browser/browser/app%2Cmedia-source%3A%2F%2Ffrigate/{id}
```

---

## Icon & Color Resolution

Chronicle automatically assigns icons and colors to events using a multi-level resolution chain:

1. **`icon_map` / `color_map`** — Your custom keyword-to-icon/color mappings
2. **Fuzzy keyword inference** — 150+ built-in rules match event titles, categories, and labels
3. **`default_icon` / `default_color`** — Per-source fallback
4. **Category defaults** — Built-in category-to-icon/color map
5. **Global fallback** — `mdi:calendar-clock` / `#78909C`

The fuzzy matching is case-insensitive and checks the combined text of title + category + label. Examples:

| Keywords in event title | Icon | Color |
|------------------------|------|-------|
| cat, kitten, feline | `mdi:cat` | `#7f41eb` |
| dog, puppy, canine | `mdi:dog` | `#8D6E63` |
| person, visitor, guest | `mdi:walk` | `#FF9800` |
| car, truck, vehicle | `mdi:car` | `#2196F3` |
| package, delivery, mail | `mdi:package-variant-closed` | `#795548` |
| alarm, alert, security | `mdi:alarm-light` | `#F44336` |
| door, gate, entry | `mdi:door` | `#795548` |
| motion, movement | `mdi:motion-sensor` | `#9C27B0` |
| camera, cctv | `mdi:cctv` | `#FF5722` |
| light, lamp, bulb | `mdi:lightbulb` | `#FFC107` |
| temperature, thermostat | `mdi:thermostat` | `#00BCD4` |
| 3d print, bambu | `mdi:printer-3d-nozzle` | `#00ACC1` |

To override, use `icon_map` and `color_map` on a source:

```yaml
sources:
  - type: rest
    url: /api/my/events
    icon_map:
      garage: mdi:garage
      backyard: mdi:tree
    color_map:
      garage: "#795548"
      backyard: "#4CAF50"
```

---

## Examples

### Frigate Camera Events

```yaml
type: custom:chronicle-card
title: Camera Timeline
sources:
  - type: rest
    name: Frigate
    ws_params:
      type: frigate/events/get
      limit: 50
    field_map:
      id: id
      title: label
      start: start_time
      end: end_time
      category: label
      entityId: camera
    media_url_template: /api/frigate/notifications/{id}/snapshot.jpg
    clip_url_template: /api/frigate/notifications/{id}/clip.mp4   # detail dialog plays the clip
    default_severity: info
    actions:
      - label: View Clip
        icon: mdi:filmstrip
        type: navigate
        url: /media-browser/frigate
appearance:
  card_height: 500px
grouping:
  window_seconds: 60
  min_group_size: 2
  group_by: category
```

#### Clip playback on iPhone/iPad

Frigate's `clip.mp4` is generated on the fly and streamed without support for byte-range requests. Android and desktop Chrome play it, but Safari and every iOS browser need range requests for MP4, and that includes the Home Assistant iOS app. Frigate's own docs recommend its HLS playlist on iOS instead. Chronicle does this for you. When a clip URL is a Frigate event clip (`/api/frigate/notifications/{id}/clip.mp4` through the HA integration, or `/api/events/{id}/clip.mp4` on Frigate itself), Safari and iOS play the matching `master.m3u8` playlist. Other browsers keep using `clip.mp4`. You don't need to change your config.

If a clip still can't play (an unsupported codec, a missing recording, a server that doesn't support range requests), the dialog tries the other format. If that fails too, it shows the still image, the message *"This clip can't be played here."* and an **Open clip** link. Your own clip servers need to answer range requests (HTTP 206) for iOS, or serve HLS (`.m3u8`).

### Multi-Source Home Timeline

```yaml
type: custom:chronicle-card
title: Home Timeline
layout: vertical
show_layout_toggle: true
days_back: 3
max_events: 100
time_format: 12h
sources:
  - type: calendar
    entity: calendar.family
    name: Family Calendar
    default_icon: mdi:calendar
    default_color: "#4CAF50"

  - type: rest
    name: Frigate
    ws_params:
      type: frigate/events/get
      limit: 30
    field_map:
      id: id
      title: label
      start: start_time
      category: label
      entityId: camera
    media_url_template: /api/frigate/notifications/{id}/snapshot.jpg

  - type: history
    entities:
      - binary_sensor.front_door
      - binary_sensor.back_door
      - lock.front_door_lock
    name: Door Activity
    default_icon: mdi:door
    default_color: "#795548"
    default_severity: warning

  - type: static
    name: Maintenance
    events:
      - title: Change HVAC Filter
        start: "2025-04-01T10:00:00"
        icon: mdi:air-filter
        severity: info
grouping:
  enabled: true
  window_seconds: 120
  group_by: category
appearance:
  card_height: 500px
  show_images: true
  animate_new_events: true
```

### Compact Security Log

```yaml
type: custom:chronicle-card
title: Security Log
sources:
  - type: history
    entities:
      - alarm_control_panel.home
      - binary_sensor.front_door
      - binary_sensor.garage_door
      - lock.front_door_lock
    name: Security
    default_severity: warning
filters:
  severities:
    - critical
    - warning
appearance:
  compact: true
  card_height: 300px
  show_images: false
```

### Horizontal Camera Ribbon

```yaml
type: custom:chronicle-card
layout: horizontal
show_header: false
sources:
  - type: rest
    name: Cameras
    ws_params:
      type: frigate/events/get
      limit: 20
    field_map:
      id: id
      title: label
      start: start_time
      category: label
    media_url_template: /api/frigate/notifications/{id}/snapshot.jpg
appearance:
  show_severity_badge: false
```

---

## Adding Events from Automations

The simplest way to push events into Chronicle from automations is through a **calendar entity**. Home Assistant's `calendar.create_event` service writes to any local calendar, and the Chronicle calendar adapter picks them up automatically.

```yaml
# Example automation that logs events to the timeline
automation:
  - alias: Log Front Door Activity
    trigger:
      - platform: state
        entity_id: binary_sensor.front_door
        to: "on"
    action:
      - service: calendar.create_event
        target:
          entity_id: calendar.home_timeline
        data:
          summary: "Front door opened"
          description: "Door sensor triggered"
          start_date_time: "{{ now().isoformat() }}"
          end_date_time: "{{ (now() + timedelta(minutes=1)).isoformat() }}"
```

A ready-to-use blueprint is included in this repository.

[![Open your Home Assistant instance and show the blueprint import dialog with a specific blueprint pre-filled.](https://my.home-assistant.io/badges/blueprint_import.svg)](https://my.home-assistant.io/redirect/blueprint_import/?blueprint_url=https%3A%2F%2Fgithub.com%2FKadenThomp36%2Fchronicle-card%2Fblob%2Fmain%2Fblueprints%2Fchronicle_log_event.yaml)

---

## Camera Detection Snapshots (Blueprint)

For cameras that expose AI detections as binary sensors (Reolink, Amcrest, ONVIF, etc.), the **Chronicle Camera Snapshots** blueprint captures a snapshot on each detection and saves it with a timestamp-based filename. Chronicle Card's `image_template` then matches each timeline event to its snapshot automatically.

[![Open your Home Assistant instance and show the blueprint import dialog with a specific blueprint pre-filled.](https://my.home-assistant.io/badges/blueprint_import.svg)](https://my.home-assistant.io/redirect/blueprint_import/?blueprint_url=https%3A%2F%2Fgithub.com%2FKadenThomp36%2Fchronicle-card%2Fblob%2Fmain%2Fblueprints%2Fchronicle_camera_snapshots.yaml)

### Prerequisites

1. **Input Number Helper** — Create via **Settings → Devices & Services → Helpers → Add Helper → Number**. Name it `chronicle_snapshot_retention`, min 1, max 30, step 1, initial 7, unit "days". Or add to `configuration.yaml`:

```yaml
input_number:
  chronicle_snapshot_retention:
    name: Chronicle Snapshot Retention
    icon: mdi:calendar-clock
    min: 1
    max: 30
    step: 1
    initial: 7
    unit_of_measurement: days
```

2. **Shell Command** — Add to `configuration.yaml`:

```yaml
shell_command:
  clean_chronicle_snapshots: "find /config/www/snapshots -type f -name '*_????????_??????.jpg' -mtime +{{ states('input_number.chronicle_snapshot_retention') | int(7) }} -delete"
```

3. **Snapshot directory** — Create `/config/www/snapshots/` if it doesn't exist.

### Card Configuration

Add `image_template` to your history sources to match events to their snapshots:

```yaml
sources:
  - type: history
    name: Person
    entity: binary_sensor.doorbell_person
    state_filter: ["on"]
    default_severity: warning
    default_icon: mdi:human
    image_template: >-
      /local/snapshots/{{ entity_id.split('.')[1] }}_{{ as_timestamp(timestamp) | timestamp_custom('%Y%m%d_%H%M%S', true) }}.jpg
```

Both the blueprint and `image_template` normalize through `as_timestamp` (epoch seconds) then `timestamp_custom` (HA's local timezone), ensuring filenames match regardless of timezone configuration.

### Supported Cameras

Works with any camera integration that creates binary_sensor detection entities: Reolink (person, vehicle, pet, visitor), Amcrest/Dahua, generic ONVIF, and more. Does **not** replace Frigate — Frigate has its own event system with built-in thumbnails (use the REST adapter with `media_url_template` for Frigate).

> **Tip:** Set `days_back` on your Chronicle Card to match the blueprint's retention days so snapshots exist for all visible events.

---

## LLM Vision Integration

If you use the [LLM Vision](https://github.com/valentinfrlch/ha-llmvision) integration to analyze camera frames, save the analysis result alongside a snapshot and surface both in Chronicle.

**1. Save the snapshot in your automation** — call `llmvision.image_analyzer` and write the snapshot to a predictable filename:

```yaml
automation:
  - alias: Analyze Doorbell Frame
    trigger:
      - platform: state
        entity_id: binary_sensor.doorbell_person
        to: "on"
    variables:
      ts: "{{ as_timestamp(now()) | timestamp_custom('%Y%m%d_%H%M%S', true) }}"
      snapshot: "/config/www/snapshots/doorbell_{{ ts }}.jpg"
    action:
      - service: camera.snapshot
        target:
          entity_id: camera.doorbell
        data:
          filename: "{{ snapshot }}"
      - service: llmvision.image_analyzer
        data:
          provider: openai
          image_file: "{{ snapshot }}"
          message: "Describe what you see in one short sentence."
        response_variable: vision
      - service: input_text.set_value
        target:
          entity_id: input_text.doorbell_last_caption
        data:
          value: "{{ vision.response_text }}"
```

**2. Match the snapshot in Chronicle** with `image_template` (same timestamp format as the automation):

```yaml
type: custom:chronicle-card
title: Doorbell
sources:
  - type: history
    name: Doorbell
    entity: binary_sensor.doorbell_person
    state_filter: ["on"]
    image_template: >-
      /local/snapshots/doorbell_{{ as_timestamp(timestamp) | timestamp_custom('%Y%m%d_%H%M%S', true) }}.jpg
```

The LLM caption ends up in `input_text.doorbell_last_caption` and can be surfaced via a separate static or REST source if you want it on the timeline. The Camera Snapshots blueprint above can replace step 1 if you only need the snapshot without analysis.

---

## Supported Languages

| Code | Language |
|------|----------|
| `en` | English |
| `de` | German |
| `fr` | French |
| `es` | Spanish |
| `it` | Italian |
| `pt` | Portuguese |
| `nl` | Dutch |
| `sv` | Swedish |
| `pl` | Polish |

Language is auto-detected from your Home Assistant profile. Override with the `language` option. State labels, attribute names/values, dates ("Today", "5 minutes ago") and times are formatted by Home Assistant and your browser, so they're translated for every language Home Assistant supports, not only the ones above.

---

## Development

```bash
# Install dependencies
npm install

# Build
npm run build

# Watch mode
npm run watch
```

Output is written to `dist/chronicle-card.js`.

---

## License

MIT License. See [LICENSE](LICENSE).

---

## Star History

[![Star History Chart](https://api.star-history.com/svg?repos=KadenThomp36/chronicle-card&type=Date)](https://star-history.com/#KadenThomp36/chronicle-card&Date)

## Support

If you find this card useful, consider buying me a coffee!

[![Buy Me a Coffee](https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png)](https://buymeacoffee.com/kadenthomp36)

[hacs-badge]: https://img.shields.io/badge/HACS-Custom-41BDF5.svg
[hacs-url]: https://github.com/hacs/integration
[release-badge]: https://img.shields.io/github/v/release/KadenThomp36/chronicle-card
[release-url]: https://github.com/KadenThomp36/chronicle-card/releases
[license-badge]: https://img.shields.io/github/license/KadenThomp36/chronicle-card
[license-url]: https://github.com/KadenThomp36/chronicle-card/blob/main/LICENSE
