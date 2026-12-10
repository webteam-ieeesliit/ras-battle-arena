# Database relationships

Shows the main columns only; `schema.sql` is the full definition. GitHub draws the
diagram below automatically.

`||--o{` means "one to many", `||--o|` "one to at most one", `|o--o{` "optional one to many".

## Linked tables

```mermaid
erDiagram
  COMPETITIONS ||--o{ CATEGORIES : has
  COMPETITIONS ||--o{ SCHEDULE_ITEMS : lists
  CATEGORIES ||--o{ TEAMS : "entered by"
  CATEGORIES ||--o{ MATCHES : holds
  TEAMS ||--o{ TEAM_MEMBERS : has
  TEAMS ||--o{ EMAIL_LOG : "emails sent"
  TEAMS |o--o{ MATCHES : "plays as team A"
  TEAMS |o--o{ MATCHES : "plays as team B"
  MATCHES ||--o| RESULTS : "has one"
  TEAMS |o--o{ RESULTS : "wins"
  COMPETITIONS {
    uuid id PK
    text slug UK
    text name
    date event_date
    competition_status status
    timestamptz registration_opens_at
    timestamptz registration_closes_at
    date retention_until
  }
  CATEGORIES {
    uuid id PK
    uuid competition_id FK
    text slug
    text name
    category_form form_type
    boolean active
  }
  SCHEDULE_ITEMS {
    uuid id PK
    uuid competition_id FK
    text title
    date occurs_on
  }
  TEAMS {
    uuid id PK
    uuid category_id FK
    text team_name
    text contact_email
    team_status status
    timestamptz created_at
    timestamptz anonymised_at
  }
  TEAM_MEMBERS {
    uuid id PK
    uuid team_id FK
    text full_name
    int age
    text student_id
  }
  EMAIL_LOG {
    uuid id PK
    uuid team_id FK
    email_kind kind
    email_status status
  }
  MATCHES {
    uuid id PK
    uuid category_id FK
    int round
    int slot
    uuid team_a_id FK
    uuid team_b_id FK
    match_status status
  }
  RESULTS {
    uuid id PK
    uuid match_id FK
    uuid winner_team_id FK
    result_outcome outcome
    boolean published
  }
```

## Standalone tables (no links to the others)

```mermaid
erDiagram
  SPONSORS {
    uuid id PK
    text name
    sponsor_tier tier
    text logo_path
    text website_url
    boolean active
  }
  COMMITTEE_MEMBERS {
    uuid id PK
    text full_name
    text role
    text photo_path
    boolean photo_consent_recorded
    boolean active
  }
  PAGES {
    uuid id PK
    text slug UK
    text title
    text body
    boolean published
  }
  NEWS_POSTS {
    uuid id PK
    text slug UK
    text title
    text body
    timestamptz published_at
  }
  FAQ_ITEMS {
    uuid id PK
    text question
    text answer
    boolean active
  }
  SITE_SETTINGS {
    text key PK
    jsonb value
  }
  ADMIN_USERS {
    text email PK
    admin_role role
    boolean active
  }
  ADMIN_AUDIT_LOG {
    bigint id PK
    text actor_email
    text action
    text entity
    timestamptz created_at
  }
```

## Public views (read-only, built from the tables above)

- `public_bracket`: every match with team names; winners and outcomes only once published.
- `public_leaderboard`: played and won per approved team, from published results only.
