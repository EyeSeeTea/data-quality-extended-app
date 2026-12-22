## Context

- `QualityAnalysis.sections` already means the steps of a report (Outliers, Validation...). Dataset sections need a different name.
- The DataStore entry of a report stores `{ sections }` with the status of each step, and every save overwrites the whole entry.
- Outliers calls `/api/outlierDetection` with `ds`. When `ds` and `dx` are both sent, `ds` wins.
- `hasExecutedSections` already locks the configuration.

## Goals / Non-Goals

**Goals:**
- Filter outliers by dataset section without metadata changes.

**Non-Goals:**
- See "Out of scope" in proposal.md.

## Decisions

- **Name the new property `dataSetSections`**, a list of section ids. An empty list means the whole dataset, so existing reports need no migration.
- **Store it in the report's DataStore entry**, not in a new tracked entity attribute, which would require updating the metadata of every program. Read the entry before saving it, so that other properties are kept.
- **Save section ids, not data element ids**, and resolve them when Outliers runs, so that changes in the dataset are picked up.
- **Send `dx` without `ds`** when there is a selection. Filtering the results of a whole-dataset call was rejected: it asks the server for much more than needed, and the result limit would apply before filtering.
- **Split `dx` into groups** (100 ids) to keep the URL short. #84 removed an earlier split because it sent the ids together with `ds`, which duplicated results; without `ds` the groups do not overlap.

## Risks / Trade-offs

- [The server's result limit would apply to each group, not to the whole run] → Compare a split and a single request on a dataset with many results.
- [Very large datasets cannot be reproduced locally] → Test with TUB on cont-dev before closing.
- [A selected section is later removed from the dataset] → It is ignored; if none is left, the run fails instead of analysing everything.
