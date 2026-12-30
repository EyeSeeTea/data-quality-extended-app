## Why

After countries review or correct their data, the admin has to check it again (ticket A1.2, part of the A1 review flow). Today that means creating an empty report and configuring it by hand, and the parameters used to run each step are not saved, so two successive reports may not be comparable without anyone noticing.

## What Changes

- The dashboard offers admins a "Run again" action on a report. It creates a new report with the same configuration (dataset, dates, organisation units and dataset sections), with every step pending, and opens it.
- The original report, its issues and its history are not modified.
- Running a step saves the parameters used with the report: outlier algorithm and threshold, validation rule group, disaggregations and double counts threshold.
- A step shows the saved parameters preselected, including in the new report. The user can change them before running.

"Run again" is read as preparing a new report: the admin runs its steps. See the pending question below.

Out of scope:

- Running the steps automatically (**pending question** for the ticket author).
- Copying issues, manual issues, comments or follow-up marks. Dismissed issues are still inherited as they are today.
- Grouping successive reports, and links that open Data Entry (excluded by the ticket).
- Restricting who can create and configure reports in general (A1.3).

## Capabilities

### New Capabilities

- `report-rerun`: creating a new report from an existing one, and remembering the parameters each step was run with.

### Modified Capabilities

None. `report-dataset-sections` keeps its requirements.

## Impact

- Dashboard actions, every automated step, and persistence of each report.
- The per-report DataStore entry (`data-quality/<report id>`) gets the parameters of each step. No metadata change and no migration: existing reports have none and show today's defaults.
- Depends on the dataset sections change (#99) and is branched from the dependency fixes (#100).
