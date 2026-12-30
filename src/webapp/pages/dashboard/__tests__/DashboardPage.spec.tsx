import { screen, within } from "@testing-library/react";
import userEvent, { UserEvent } from "@testing-library/user-event";
import OldMuiThemeProvider from "material-ui/styles/MuiThemeProvider";
import { MemoryRouter, Route } from "react-router-dom";
import { anything, capture, instance, mock, when } from "ts-mockito";
import { describe, expect, it, vi } from "vitest";

import { createMetadata } from "$/data/repositories/__tests__/metadataFixtures";
import { Future } from "$/domain/entities/generic/Future";
import { createReport } from "$/domain/entities/__tests__/qualityAnalysisFixtures";
import { createAdminUser, createNonAdminUser } from "$/domain/entities/__tests__/userFixtures";
import { User } from "$/domain/entities/User";
import { SequentialRepository } from "$/domain/repositories/SequentialRepository";
import { QualityIssuesProgramRepository } from "$/domain/repositories/QualityIssuesProgramRepository";
import { QualityAnalysisRepository } from "$/domain/repositories/QualityAnalysisRepository";
import { ModuleRepository } from "$/domain/repositories/ModuleRepository";
import { getTestCompositionRoot } from "$/CompositionRoot";
import { getReactComponent } from "$/utils/tests";
import { MetadataItemContext } from "$/webapp/contexts/metadata-item-context";
import { DashboardPage } from "$/webapp/pages/dashboard/DashboardPage";

let repository: QualityAnalysisRepository;

describe("DashboardPage", () => {
    it("lets an admin run a report again and opens the new one", async () => {
        const { user } = await renderDashboard();

        await chooseReportAction(user, "Run again");

        await waitForMessage("Quality Analysis created");
        expect(currentPath()).toEqual(`/DQ_PROGRAM/analysis/${savedReportId()}`);
    });

    it("shows the error and stays on the dashboard if the new report cannot be saved", async () => {
        const { user } = await renderDashboard({ saveError: "Server is down" });

        await chooseReportAction(user, "Run again");

        await waitForMessage("Server is down");
        expect(currentPath()).toEqual("/DQ_PROGRAM/dashboard");
    });

    it("does not offer to run a report again to a user who is not an admin", async () => {
        const { user } = await renderDashboard({ currentUser: createNonAdminUser() });

        await openReportActions(user);

        expect(offeredActions()).toContain("Open analysis");
        expect(offeredActions()).not.toContain("Run again");
    });
});

async function renderDashboard(options: { saveError?: string; currentUser?: User } = {}) {
    givenASavedReport(options.saveError);

    getReactComponent(
        <MetadataItemContext.Provider
            value={{ metadataItem: createMetadata(), setMetadataItem: vi.fn() }}
        >
            {/* The settings button needs the legacy theme that App provides */}
            <OldMuiThemeProvider>
                <MemoryRouter initialEntries={["/DQ_PROGRAM/dashboard"]}>
                    <Route path="/:qualityIssuesProgramCode/dashboard">
                        <DashboardPage />
                    </Route>
                    <Route
                        render={({ location }) => (
                            <span data-testid="path">{location.pathname}</span>
                        )}
                    />
                </MemoryRouter>
            </OldMuiThemeProvider>
        </MetadataItemContext.Provider>,
        {
            currentUser: options.currentUser ?? createAdminUser(),
            compositionRoot: getTestCompositionRoot({
                qualityAnalysisRepository: instance(repository),
                sequentialRepository: instance(givenANextSequential()),
                moduleRepository: instance(givenNoModules()),
                qualityIssuesProgramRepository: instance(givenNoConfiguredPrograms()),
            }),
        }
    );
    await screen.findByText("TB annual");

    return { user: userEvent.setup() };
}

async function waitForMessage(message: string) {
    await screen.findByText(message);
}

function offeredActions() {
    return screen.getAllByRole("menuitem").map(item => item.textContent);
}

function savedReportId() {
    const [reports] = capture(repository.save).last();
    return reports[0]?.id;
}

function currentPath() {
    return screen.getByTestId("path").textContent;
}

function givenASavedReport(saveError?: string) {
    const report = createReport({ name: "TB annual" });
    repository = mock<QualityAnalysisRepository>();
    when(repository.get(anything())).thenReturn(
        Future.success({
            rows: [report],
            pagination: { page: 1, pageCount: 1, pageSize: 25, total: 1 },
        })
    );
    when(repository.getById(anything(), anything())).thenReturn(Future.success(report));
    when(repository.save(anything(), anything())).thenReturn(
        saveError ? Future.error(new Error(saveError)) : Future.success(undefined)
    );
}

function givenANextSequential() {
    const repository = mock<SequentialRepository>();
    when(repository.get(anything())).thenReturn(Future.success({ value: "2" }));
    return repository;
}

function givenNoModules() {
    const repository = mock<ModuleRepository>();
    when(repository.get(anything())).thenReturn(Future.success([]));
    return repository;
}

function givenNoConfiguredPrograms() {
    const repository = mock<QualityIssuesProgramRepository>();
    when(repository.getAllConfigured()).thenReturn(Future.success([]));
    return repository;
}

async function chooseReportAction(user: UserEvent, action: string) {
    await openReportActions(user);
    await user.click(screen.getByRole("menuitem", { name: action }));
}

async function openReportActions(user: UserEvent) {
    /* d2-ui-components renders each table row with the checkbox role */
    const row = screen.getByRole("checkbox", { name: /TB annual/ });
    await user.click(within(row).getByRole("button"));
}
