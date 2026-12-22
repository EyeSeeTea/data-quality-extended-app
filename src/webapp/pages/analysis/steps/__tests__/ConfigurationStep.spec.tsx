import { screen, waitFor, within } from "@testing-library/react";
import userEvent, { UserEvent } from "@testing-library/user-event";
import { anything, capture, instance, mock, verify, when } from "ts-mockito";
import { describe, expect, it, vi } from "vitest";

import { CountryD2Repository } from "$/data/repositories/CountryD2Repository";
import { QualityAnalysisD2Repository } from "$/data/repositories/QualityAnalysisD2Repository";
import { createMetadata } from "$/data/repositories/__tests__/metadataFixtures";
import { Future } from "$/domain/entities/generic/Future";
import { QualityAnalysis } from "$/domain/entities/QualityAnalysis";
import { D2Api } from "$/types/d2-api";
import { getTestCompositionRoot } from "$/CompositionRoot";
import { getReactComponent } from "$/utils/tests";
import { AppContextState } from "$/webapp/contexts/app-context";
import { MetadataItemContext } from "$/webapp/contexts/metadata-item-context";
import { ConfigurationStep } from "$/webapp/pages/analysis/steps/ConfigurationStep";

describe("ConfigurationStep", () => {
    it("saves the dataset sections chosen by the user", async () => {
        const { report, repository, context } = givenAReportWithoutSections();
        const user = userEvent.setup();
        await renderConfigurationStep(report, context);

        await chooseSections(user, ["Immunization", "Nutrition"]);
        await save(user);

        const saved = await savedReport(repository);
        expect(saved.dataSetSections).toEqual(["immunization", "nutrition"]);
    });
});

function givenAReportWithoutSections() {
    const report = createReport();
    const repository = givenASavedReport(report);
    const context = {
        compositionRoot: getTestCompositionRoot({
            qualityAnalysisRepository: instance(repository),
            countryRepository: instance(givenTheCountryOfTheReport()),
        }),
        api: instance(givenAnApiWithoutOrganisationUnitFilters()),
    };

    return { report, repository, context };
}

async function renderConfigurationStep(report: QualityAnalysis, context: Partial<AppContextState>) {
    getReactComponent(
        <MetadataItemContext.Provider
            value={{ metadataItem: createMetadata(), setMetadataItem: vi.fn() }}
        >
            <ConfigurationStep analysis={report} updateAnalysis={vi.fn()} updateCountry={vi.fn()} />
        </MetadataItemContext.Provider>,
        context
    );
    await waitForTheCountryToBeSelected();
}

function givenASavedReport(report: QualityAnalysis) {
    const repository = mock(QualityAnalysisD2Repository);
    when(repository.getById(anything(), anything())).thenReturn(Future.success(report));
    when(repository.save(anything(), anything())).thenReturn(Future.success(undefined));
    return repository;
}

function givenTheCountryOfTheReport() {
    const repository = mock(CountryD2Repository);
    when(repository.getByIds(anything())).thenReturn(
        Future.success([{ id: "spain", name: "Spain", path: "/spain", writeAccess: true }])
    );
    return repository;
}

/* The organisation unit selector of d2-ui-components calls the API without a repository */
function givenAnApiWithoutOrganisationUnitFilters() {
    const request = mock<ListRequest>();
    when(request.getData()).thenResolve({ objects: [] });

    const model = mock<ListModel>();
    when(model.get(anything())).thenReturn(instance(request));

    const models = mock<D2Api["models"]>();
    when(models.organisationUnitLevels).thenReturn(instance(model) as never);
    when(models.organisationUnitGroups).thenReturn(instance(model) as never);

    const api = mock(D2Api);
    when(api.models).thenReturn(instance(models));
    return api;
}

/* Only what the selector uses: the d2-api model types are too complex to double */
type ListRequest = { getData(): Promise<{ objects: never[] }> };
type ListModel = { get(options: object): ListRequest };

async function waitForTheCountryToBeSelected() {
    await waitFor(() =>
        expect(screen.queryByText("Select at least one organisation unit")).toBeNull()
    );
}

async function chooseSections(user: UserEvent, names: string[]) {
    await user.click(sectionSelector());
    for (const name of names) {
        await user.click(await screen.findByRole("option", { name }));
    }
    await user.keyboard("{Escape}");
}

/* The d2-ui-components dropdown does not link its label to the control */
function sectionSelector(): HTMLElement {
    const label = screen.getByText("Dataset sections", { selector: "label" });
    return within(label.parentElement as HTMLElement).getByRole("button");
}

async function save(user: UserEvent) {
    await user.click(screen.getByRole("button", { name: "Save Config Analysis" }));
}

async function savedReport(repository: QualityAnalysisD2Repository): Promise<QualityAnalysis> {
    await waitFor(() => verify(repository.save(anything(), anything())).once());
    const [reports] = capture(repository.save).last();
    return reports[0] as QualityAnalysis;
}

function createReport(): QualityAnalysis {
    return QualityAnalysis.build({
        id: "report1",
        name: "Report",
        module: {
            id: "childHealth",
            name: "Child Health",
            code: "CH",
            dataElements: [],
            disaggregations: [],
        },
        startDate: "2025",
        endDate: "2025",
        status: "In Progress",
        lastModification: "",
        countriesAnalysis: ["spain"],
        dataSetSections: [],
        sections: [],
        sequential: { value: "DQ-1" },
    }).get();
}
