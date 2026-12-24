## Why

Large datasets (the TUB annual form has about 96 sections) make outlier results too broad to review by topic. WHO wants to generate reports per section or theme (ticket A1.1, the first step of the A1 review process).

## What Changes

- The report configuration lets the user select sections of the report's dataset.
- Outlier detection is limited to the data elements of the selected sections.
- Validation and the other steps keep running on the whole dataset.
- The selection is saved with the report, and locked once a step has been run.
- Reports without a saved selection, including existing ones, analyse the whole dataset.

Out of scope:

- Restricting who can create and configure reports (A1.3, with the rest of the access work).
- The validation rule group: it is already chosen in the Validation step.
- Grouping successive reports, and pre-filled links to Data Entry.
- Period types other than yearly (#89).

## Capabilities

### New Capabilities

- `report-dataset-sections`: selecting the dataset sections a report covers, and how that selection affects outlier detection.

### Modified Capabilities

None. The repository has no specs yet.

## Impact

- Configuration form, outlier execution, and persistence of each report.
- The per-report DataStore entry (`data-quality/<report id>`) gets a new property. No metadata change and no migration.
- DHIS2 API: `GET /api/outlierDetection` is called with `dx` instead of `ds` when sections are selected. Dataset sections are read from `/api/dataSets`.
- Depends on release 2.1.0 being merged into `development` (#96).
