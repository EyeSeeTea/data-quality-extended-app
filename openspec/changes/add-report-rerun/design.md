## Context

A report is a tracked entity (configuration in its attributes) plus a DataStore entry `data-quality/<report id>` with the status of each step and the selected dataset sections. Step parameters only live in component state. Every automated step use case records its result through `UCAnalysis.updateAnalysis`. See proposal.md for the motivation.

## Goals / Non-Goals

**Goals:**
- Reuse the existing report creation and persistence.
- Old reports keep working without migration.

**Non-Goals:**
- Orchestrating step runs from outside their step screens.
- Recording which report a copy came from, or a history of parameters per run.
- Server-side permission checks.

## Decisions

**Parameters belong to the step.** `QualityAnalysisSection` gets an optional `runParameters`, saved next to `status` in the DataStore entry. Copying a report then copies them with no extra structure. `SectionRunParameters` is a union discriminated by the step type, with one variant for each type that saves parameters (`OUTLIERS`: algorithm and threshold; `VALIDATION`: rule group; the steps with disaggregations: their ids, and the threshold for General Practitioners), so each entry says what it belongs to. Alternatives: a separate map on the report, rejected because it duplicates the step ids; one object with every field optional, rejected because it does not say which step uses each field; a section class per step type, rejected because a section does not know its type, which comes from the workflow settings.

**Saved on success, in the same write as the status.** Each run use case passes its parameters to `UCAnalysis.updateAnalysis`. A failed run writes nothing.

**The copy is a domain rule.** `QualityAnalysis.copy` takes a new id, a new sequential and the date; it keeps configuration and step parameters, and resets status, step statuses, issues and last modification. A new `RerunQualityAnalysisUseCase` reads the source report, copies it, generates the sequential and saves. Alternative: extend `CreateQualityAnalysisUseCase`, rejected because that one builds from program defaults.

**Name.** The source name with a ` (YYYY-MM-DD)` suffix, replacing an existing one so it does not grow.

**Admin only in the dashboard.** The action is hidden with `currentUser.isAdmin()`, as the settings button is. Creation in general is restricted in A1.3.

**Preselection stays in the webapp.** Each step initialises its controls from `section.runParameters`, intersected with the options it offers. Outlier algorithm and threshold are held by `AnalysisPage`, so it initialises them from the Outliers step once the report is loaded.

## Risks / Trade-offs

- [The copy uses the same configuration but the dataset, sections or rules may have changed since] → Unavailable values are ignored on screen; deleted dataset sections keep the known limitation of A1.1.
- [Reports run before this change have no parameters] → The admin chooses them by hand on the first copy.
- [Reviewers' comments and manual issues are not in the new report] → Stated in the proposal; the original stays available.

## Open Questions

- **For the ticket author:** should "Run again" also run the steps automatically? Assumed not. It would be a later change on top of this one, using the saved parameters.
- What did the 13 hour estimate include?
