## Purpose

Lets a data quality report cover only some sections of its dataset, so that outliers can be reviewed by section or theme.

## ADDED Requirements

### Requirement: Select dataset sections in the report configuration
The system SHALL let the user select any number of sections of the report's dataset in the report configuration.

#### Scenario: Dataset with sections
- **WHEN** the user opens the configuration of a report whose dataset has sections
- **THEN** the sections of that dataset can be selected

#### Scenario: Dataset without sections
- **WHEN** the report's dataset has no sections
- **THEN** no section selection is offered and the report covers the whole dataset

#### Scenario: Dataset changed
- **WHEN** the user changes the dataset of a report that has sections selected
- **THEN** the selection is cleared

### Requirement: Persist the selection with the report
The system SHALL save the selected sections with the report and MUST keep the rest of the information already saved for it.

#### Scenario: Reopen a report
- **WHEN** the user saves a selection and opens the report again
- **THEN** the same sections are selected

#### Scenario: A step updates its status
- **WHEN** a step is run on a report with a saved selection
- **THEN** both the selection and the status of every step are kept

### Requirement: Limit outliers to the selected sections
The system SHALL detect outliers only on the data elements of the selected sections, and on the whole dataset when no section is selected.

#### Scenario: Some sections selected
- **WHEN** the user runs Outliers with some sections selected
- **THEN** issues are created only for data elements of those sections

#### Scenario: Sections with data elements that are not numeric
- **WHEN** the selected sections also contain text or yes/no data elements
- **THEN** only their numeric data elements are analysed and the run does not fail

#### Scenario: No selection
- **WHEN** the user runs Outliers on a report with no saved sections, including reports created before this change
- **THEN** the whole dataset is analysed

#### Scenario: Selected sections have no numeric data elements
- **WHEN** none of the selected sections exists or has numeric data elements
- **THEN** the run fails with an error and the whole dataset is not analysed

#### Scenario: Large selection
- **WHEN** the selected sections contain hundreds of data elements
- **THEN** all of them are analysed, without duplicated issues

### Requirement: Other steps are not affected
The system SHALL run Validation and the other automated steps on the whole dataset regardless of the selection.

#### Scenario: Validation with sections selected
- **WHEN** the user runs Validation on a report with sections selected
- **THEN** the results are the same as with no selection

### Requirement: Lock the selection after a step has run
The system MUST NOT allow the selection to change once any step of the report has been run.

#### Scenario: Step already run
- **WHEN** the user opens the configuration of a report with a step already run
- **THEN** the selection is shown but cannot be changed
