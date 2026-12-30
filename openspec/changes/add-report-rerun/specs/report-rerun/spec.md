## Purpose

Lets an admin check a report's data again in a new report with the same configuration and step parameters, keeping the earlier findings untouched.

## ADDED Requirements

### Requirement: Create a new report from an existing one
The system SHALL let an admin create a new report from a single existing report, whatever its status, with the same dataset, start date, end date, organisation units and dataset sections.

#### Scenario: Run again
- **WHEN** an admin runs a report again
- **THEN** a new report with the same configuration is created and opened

#### Scenario: State of the new report
- **WHEN** the new report is created
- **THEN** it has its own identifier and issue number prefix, is in progress, has every step pending and has no issues

#### Scenario: Name of the new report
- **WHEN** a report named "TB annual" is run again on 29 December 2026
- **THEN** the new report is named "TB annual (2026-12-29)"

#### Scenario: Run again a report that was run again
- **WHEN** a report named "TB annual (2026-12-29)" is run again on 15 January 2027
- **THEN** the new report is named "TB annual (2027-01-15)"

#### Scenario: Creation fails
- **WHEN** the new report cannot be saved
- **THEN** the user sees an error and stays on the dashboard

### Requirement: Keep the original report
The system MUST NOT modify the original report or its issues when it is run again.

#### Scenario: Earlier findings
- **WHEN** a report has been run again
- **THEN** the original report shows the same configuration, step results and issues as before

### Requirement: Only admins can run a report again
The system SHALL offer the action to admin users only.

#### Scenario: Non-admin user
- **WHEN** a user who is not an admin opens the actions of a report
- **THEN** running it again is not offered

### Requirement: Remember the parameters of each step
The system SHALL save with the report the parameters of the latest successful run of each automated step.

#### Scenario: Step run
- **WHEN** a step is run successfully with chosen parameters
- **THEN** those parameters are saved with the report

#### Scenario: Step fails
- **WHEN** a run fails
- **THEN** the previously saved parameters are kept

#### Scenario: Later changes to the report
- **WHEN** another step is run, the configuration is saved or the status is changed
- **THEN** the saved parameters are kept

### Requirement: Preselect the saved parameters
The system SHALL preselect in each step the parameters saved with the report, including those copied from the original report, and MUST let the user change them before running.

#### Scenario: New report from an existing one
- **WHEN** the user opens a step of the new report
- **THEN** the parameters used in the original report are preselected

#### Scenario: Report without saved parameters
- **WHEN** the report has no saved parameters for a step, including reports created before this change
- **THEN** the step shows the same defaults as before this change

#### Scenario: Saved disaggregations no longer available
- **WHEN** some saved disaggregations are not offered by the step any more
- **THEN** the remaining ones are preselected, or the defaults if none remain

#### Scenario: Saved validation rule group no longer available
- **WHEN** the saved rule group does not exist any more
- **THEN** no rule group is preselected
