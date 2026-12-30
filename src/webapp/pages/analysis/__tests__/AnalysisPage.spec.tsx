import { screen } from "@testing-library/react";
import userEvent, { UserEvent } from "@testing-library/user-event";
import { MemoryRouter, Route } from "react-router-dom";
import { anything, instance, mock, when } from "ts-mockito";
import { describe, expect, it, vi } from "vitest";

import { createMetadata } from "$/data/repositories/__tests__/metadataFixtures";
import { DataQualityWorkflowSettings } from "$/domain/entities/DataQualityWorkflowSettings";
import { Future } from "$/domain/entities/generic/Future";
import { SectionRunParameters } from "$/domain/entities/QualityAnalysisSection";
import {
    createReport,
    anOutliersStepRunWith,
} from "$/domain/entities/__tests__/qualityAnalysisFixtures";
import { CountryRepository } from "$/domain/repositories/CountryRepository";
import { DataQualityWorkflowSettingsRepository } from "$/domain/repositories/DataQualityWorkflowSettingsRepository";
import { QualityAnalysisRepository } from "$/domain/repositories/QualityAnalysisRepository";
import { getTestCompositionRoot } from "$/CompositionRoot";
import { getReactComponent } from "$/utils/tests";
import { MetadataItemContext } from "$/webapp/contexts/metadata-item-context";
import { AnalysisPage } from "$/webapp/pages/analysis/AnalysisPage";
import {
    givenAnApiWithoutOrganisationUnitFilters,
    selector,
} from "$/webapp/pages/analysis/__tests__/analysisTestHelpers";

let repository: QualityAnalysisRepository;
let countryRepository: CountryRepository;
let workflowSettingsRepository: DataQualityWorkflowSettingsRepository;

describe("AnalysisPage", () => {
    it("preselects the algorithm and threshold of the last run of Outliers", async () => {
        givenAReport({
            outliersRunWith: { type: "OUTLIERS", algorithm: "MOD_Z_SCORE", threshold: "2" },
        });

        await openOutliersStep();

        expect(selectedOption("Algorithm")).toEqual("Modified Z-score");
        expect(selectedOption("Threshold")).toEqual("2.0");
    });

    it("preselects the default algorithm and threshold if Outliers has no saved ones", async () => {
        givenAReport({ outliersRunWith: undefined });

        await openOutliersStep();

        expect(selectedOption("Algorithm")).toEqual("Z-score");
        expect(selectedOption("Threshold")).toEqual("3.0");
    });

    it("preselects the default instead of a saved value that is not offered", async () => {
        givenAReport({
            outliersRunWith: { type: "OUTLIERS", algorithm: "REMOVED", threshold: "9" },
        });

        await openOutliersStep();

        expect(selectedOption("Algorithm")).toEqual("Z-score");
        expect(selectedOption("Threshold")).toEqual("3.0");
    });

    it("keeps the choice of the user when the report is updated", async () => {
        givenAReport({
            outliersRunWith: { type: "OUTLIERS", algorithm: "MOD_Z_SCORE", threshold: "2" },
        });
        const user = await openOutliersStep();

        await chooseAlgorithm(user, "Minmax values");
        await saveTheConfiguration(user);
        await openStep(user, "Outliers");

        expect(selectedOption("Algorithm")).toEqual("Minmax values");
        expect(selectedOption("Threshold")).toEqual("2.0");
    });
});

/* Every test starts from new doubles */
function givenAReport(options: { outliersRunWith: SectionRunParameters | undefined }) {
    const report = createReport({
        countriesAnalysis: ["spain"],
        sections: [anOutliersStepRunWith(options.outliersRunWith, "pending")],
    });

    repository = mock<QualityAnalysisRepository>();
    when(repository.getById(anything(), anything())).thenReturn(Future.success(report));
    when(repository.save(anything(), anything())).thenReturn(Future.success(undefined));

    countryRepository = mock<CountryRepository>();
    when(countryRepository.getByIds(anything())).thenReturn(
        Future.success([{ id: "spain", name: "Spain", path: "/spain", writeAccess: true }])
    );

    workflowSettingsRepository = mock<DataQualityWorkflowSettingsRepository>();
    when(workflowSettingsRepository.get(anything())).thenReturn(
        Future.success(
            DataQualityWorkflowSettings.create({
                steps: [{ type: "OUTLIERS", sectionId: "outliers", name: "Outliers", order: 1 }],
            })
        )
    );
}

async function openOutliersStep() {
    const metadata = createMetadata();

    getReactComponent(
        <MetadataItemContext.Provider value={{ metadataItem: metadata, setMetadataItem: vi.fn() }}>
            <MemoryRouter initialEntries={["/DQ_PROGRAM/analysis/report1"]}>
                <Route path="/:qualityIssuesProgramCode/analysis/:id">
                    <AnalysisPage name="Analysis" />
                </Route>
            </MemoryRouter>
        </MetadataItemContext.Provider>,
        {
            compositionRoot: getTestCompositionRoot({
                qualityAnalysisRepository: instance(repository),
                countryRepository: instance(countryRepository),
                dataQualityWorkflowSettingsRepository: instance(workflowSettingsRepository),
            }),
            api: instance(givenAnApiWithoutOrganisationUnitFilters()),
        }
    );

    const user = userEvent.setup();
    await openStep(user, "Outliers");
    return user;
}

async function openStep(user: UserEvent, name: string) {
    await user.click(await screen.findByText(name));
    await screen.findByRole("button", { name: "Run" });
}

function selectedOption(label: string) {
    return selector(label).textContent;
}

async function chooseAlgorithm(user: UserEvent, name: string) {
    await user.click(selector("Algorithm"));
    await user.click(await screen.findByRole("option", { name }));
}

async function saveTheConfiguration(user: UserEvent) {
    await user.click(screen.getByText("Configuration"));
    await user.click(await screen.findByRole("button", { name: "Save Config Analysis" }));
    await screen.findByText("Quality Analysis updated");
}
