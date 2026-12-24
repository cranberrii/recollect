# Recollect

An AI-powered bookmark manager (Next.js web + FastAPI backend + Chrome extension)
deployed to Google Cloud Run. This glossary pins down terms that are easy to
confuse across the codebase and its deployment.

## Language

### Deployment

**Deployer SA**:
The service account `github-deployer` that GitHub Actions impersonates (keylessly,
via Workload Identity Federation) to build images and deploy Cloud Run services.
It holds deploy permissions only — never runs application code.
_Avoid_: CI service account, backend SA.

**Runtime SA**:
The service account a Cloud Run service *runs as* while serving requests — the
backend runs as `recollect-backend` (which can read Secret Manager); the web
service runs as the project's default compute SA. Distinct from the Deployer SA.
_Avoid_: backend SA (ambiguous), app service account.

### Knowledge graph

**Knowledge Graph**:
The view of one user's bookmarks as nodes, joined by similarity links and
arranged by topic. It never includes another user's bookmarks.
_Avoid_: mind map, network.

**Similarity link**:
An undirected connection between two bookmarks whose content is alike. It says
nothing about whether one page actually links to the other.
_Avoid_: hyperlink, relationship.

**Topic**:
The one broad subject a bookmark belongs to, picked from a fixed list shared by
all users. Every bookmark has exactly one; "Other" is the fallback.
_Avoid_: theme, cluster, category.

**Category**:
A free-form descriptive label on a bookmark, private to one user. A bookmark
usually has several, and most categories describe only one bookmark. Distinct
from a Topic.
_Avoid_: tag, topic.
