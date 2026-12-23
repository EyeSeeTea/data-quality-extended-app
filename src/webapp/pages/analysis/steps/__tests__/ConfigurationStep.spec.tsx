import { screen, waitFor, within } from "@testing-library/react";
import userEvent, { UserEvent } from "@testing-library/user-event";
import { anything, capture, instance, mock, verify, when } from "ts-mockito";
import { describe, expect, it, Mock, vi } from "vitest";

import { CountryD2Repository } from "$/data/repositories/CountryD2Repository";
import { QualityAnalysisD2Repository } from "$/data/repositories/QualityAnalysisD2Repository";
import { createMetadata } from "$/data/repositories/__tests__/metadataFixtures";
import { Future } from "$/domain/entities/generic/Future";
import { MetadataItem } from "$/domain/entities/MetadataItem";
import { QualityAnalysis } from "$/domain/entities/QualityAnalysis";
import {
    aModule,
    anExecutedStep,
    createReport,
} from "$/domain/entities/__tests__/qualityAnalysisFixtures";
import { D2Api } from "$/types/d2-api";
import { getTestCompositionRoot } from "$/CompositionRoot";
import { getReactComponent } from "$/utils/tests";
import { AppContextState } from "$/webapp/contexts/app-context";
import { MetadataItemContext } from "$/webapp/contexts/metadata-item-context";
import { UpdateAnalysisState } from "$/webapp/pages/analysis/AnalysisPage";
import { ConfigurationStep } from "$/webapp/pages/analysis/steps/ConfigurationStep";

describe("ConfigurationStep", () => {
    it("saves the dataset sections chosen by the user", async () => {
        const metadata = givenTheDataSets({ childHealth: ["Immunization", "Nutrition"] });
        const { report, repository, context } = givenAReport({ dataSet: "childHealth" });
        const user = givenAUser();
        await renderConfigurationStep(report, metadata, context);

        await chooseSections(user, ["Immunization", "Nutrition"]);
        await save(user);

        const saved = await savedReport(repository);
        expect(saved.dataSetSections).toEqual(["Immunization", "Nutrition"]);
    });

    it("passes the new configuration to the other steps once it is saved", async () => {
        const metadata = givenTheDataSets({ childHealth: ["Immunization", "Nutrition"] });
        const { report, context } = givenAReport({ dataSet: "childHealth" });
        const user = givenAUser();
        const { updateAnalysis } = await renderConfigurationStep(report, metadata, context);

        await chooseSections(user, ["Nutrition"]);
        await save(user);

        await screen.findByText("Quality Analysis updated");
        expect(sectionsPassedOn(updateAnalysis)).toEqual([["Nutrition"]]);
    });

    it("keeps the previous configuration for the other steps if the save fails", async () => {
        const metadata = givenTheDataSets({ childHealth: ["Immunization", "Nutrition"] });
        const { report, repository, context } = givenAReport({ dataSet: "childHealth" });
        givenTheSaveFails(repository, "Server is down");
        const user = givenAUser();
        const { updateAnalysis } = await renderConfigurationStep(report, metadata, context);

        await chooseSections(user, ["Nutrition"]);
        await save(user);

        await screen.findByText("Server is down");
        expect(sectionsPassedOn(updateAnalysis)).toEqual([]);
    });

    it("shows the sections saved with the report", async () => {
        const metadata = givenTheDataSets({ childHealth: ["Immunization", "Nutrition"] });
        const { report, context } = givenAReport({
            dataSet: "childHealth",
            selected: ["Nutrition"],
        });

        await renderConfigurationStep(report, metadata, context);

        expect(shownSections()).toEqual("Nutrition");
    });

    it("offers no section selection for a dataset without sections", async () => {
        const metadata = givenTheDataSets({ artSummary: [] });
        const { report, context } = givenAReport({ dataSet: "artSummary" });

        await renderConfigurationStep(report, metadata, context);

        expect(querySectionSelector()).toBeNull();
    });

    it("clears the selected sections when the dataset changes", async () => {
        const metadata = givenTheDataSets({
            childHealth: ["Immunization", "Nutrition"],
            reproductiveHealth: ["Family Planning"],
        });
        const { report, repository, context } = givenAReport({
            dataSet: "childHealth",
            selected: ["Immunization"],
        });
        const user = givenAUser();
        await renderConfigurationStep(report, metadata, context);

        await chooseDataSet(user, "reproductiveHealth");
        await save(user);

        const saved = await savedReport(repository);
        expect(saved.module.id).toEqual("reproductiveHealth");
        expect(saved.dataSetSections).toEqual([]);
    });

    it("shows the sections but does not let the user change them once a step has run", async () => {
        const metadata = givenTheDataSets({ childHealth: ["Immunization", "Nutrition"] });
        const { report, context } = givenAReport({
            dataSet: "childHealth",
            selected: ["Nutrition"],
            stepRun: true,
        });
        const user = givenAUser();
        await renderConfigurationStep(report, metadata, context);

        expect(await sectionsOfferedToTheKeyboard(user)).toEqual([]);
        expect(await sectionsOfferedToThePointer(user)).toEqual([]);
        expect(shownSections()).toEqual("Nutrition");
    });
});

function givenAUser(): UserEvent {
    return userEvent.setup();
}

/* Each dataset is named after its id, and each section too */
function givenTheDataSets(sectionsByDataSet: Record<string, string[]>): MetadataItem {
    return {
        ...createMetadata(),
        dataSets: Object.entries(sectionsByDataSet).map(([dataSetId, sectionIds]) => ({
            id: dataSetId,
            name: dataSetId,
            code: dataSetId,
            sections: sectionIds.map(id => ({ id, name: id, dataElements: [] })),
        })),
    };
}

function givenAReport(options: { dataSet: string; selected?: string[]; stepRun?: boolean }) {
    const report = createReport({
        sections: options.stepRun ? [anExecutedStep()] : [],
        module: aModule(options.dataSet),
        dataSetSections: options.selected ?? [],
        countriesAnalysis: ["spain"],
    });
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

async function renderConfigurationStep(
    report: QualityAnalysis,
    metadata: MetadataItem,
    context: Partial<AppContextState>
) {
    const updateAnalysis = vi.fn<UpdateAnalysisState>();
    getReactComponent(
        <MetadataItemContext.Provider value={{ metadataItem: metadata, setMetadataItem: vi.fn() }}>
            <ConfigurationStep
                analysis={report}
                updateAnalysis={updateAnalysis}
                updateCountry={vi.fn()}
            />
        </MetadataItemContext.Provider>,
        context
    );
    await waitForTheCountryToBeSelected();
    return { updateAnalysis };
}

function givenASavedReport(report: QualityAnalysis) {
    const repository = mock(QualityAnalysisD2Repository);
    when(repository.getById(anything(), anything())).thenReturn(Future.success(report));
    when(repository.save(anything(), anything())).thenReturn(Future.success(undefined));
    return repository;
}

function givenTheSaveFails(repository: QualityAnalysisD2Repository, message: string) {
    when(repository.save(anything(), anything())).thenReturn(Future.error(new Error(message)));
}

function sectionsPassedOn(updateAnalysis: Mock<UpdateAnalysisState>) {
    return updateAnalysis.mock.calls.map(
        ([analysis]) => (analysis as QualityAnalysis).dataSetSections
    );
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

async function chooseDataSet(user: UserEvent, name: string) {
    await user.click(selector("Module"));
    await user.click(await screen.findByRole("option", { name }));
}

async function chooseSections(user: UserEvent, names: string[]) {
    await user.click(selector("Dataset sections"));
    for (const name of names) {
        await user.click(await screen.findByRole("option", { name }));
    }
    await user.keyboard("{Escape}");
}

async function sectionsOfferedToTheKeyboard(user: UserEvent) {
    selector("Dataset sections").focus();
    await user.keyboard("{Enter}");
    return offeredOptions();
}

async function sectionsOfferedToThePointer(user: UserEvent) {
    await user.click(selector("Dataset sections"));
    return offeredOptions();
}

function offeredOptions() {
    return screen.queryAllByRole("option").map(option => option.textContent);
}

function shownSections() {
    return selector("Dataset sections").textContent;
}

function querySectionSelector() {
    return screen.queryByText("Dataset sections", { selector: "label" });
}

/* The d2-ui-components dropdown does not link its label to the control */
function selector(labelText: string): HTMLElement {
    const label = screen.getByText(labelText, { selector: "label" });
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
