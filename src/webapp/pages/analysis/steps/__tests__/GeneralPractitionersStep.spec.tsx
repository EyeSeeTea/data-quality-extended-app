import { waitFor } from "@testing-library/react";
import { anything, instance, mock, when } from "ts-mockito";
import { describe, expect, it, vi } from "vitest";

import { createMetadata } from "$/data/repositories/__tests__/metadataFixtures";
import { Future } from "$/domain/entities/generic/Future";
import {
    QualityAnalysisSection,
    SectionRunParameters,
} from "$/domain/entities/QualityAnalysisSection";
import { aModule, aStep, createReport } from "$/domain/entities/__tests__/qualityAnalysisFixtures";
import { ModuleRepository } from "$/domain/repositories/ModuleRepository";
import { getReactComponent, getTestContext } from "$/utils/tests";
import { MetadataItemContext } from "$/webapp/contexts/metadata-item-context";
import { selector } from "$/webapp/pages/analysis/__tests__/analysisTestHelpers";
import { GeneralPractitionersStep } from "$/webapp/pages/analysis/steps/3-general-practitioners/GeneralPractitionersStep";

describe("GeneralPractitionersStep", () => {
    it("preselects the disaggregations and threshold of the last run", async () => {
        renderPractitionersStep({
            lastRun: { disaggregationIds: ["sex"], threshold: "3" },
            disaggregations: ["Age", "Sex"],
        });

        expect(await selectedDisaggregations()).toEqual("Sex");
        expect(selectedThreshold()).toEqual("+/- 3%");
    });

    it("preselects every disaggregation if none of the last run remain", async () => {
        renderPractitionersStep({
            lastRun: { disaggregationIds: ["deleted"], threshold: "3" },
            disaggregations: ["Age", "Sex"],
        });

        expect(await selectedDisaggregations()).toEqual("Age, Sex");
    });

    it("preselects every disaggregation and a 1% threshold without a previous run", async () => {
        renderPractitionersStep({ lastRun: undefined, disaggregations: ["Age", "Sex"] });

        expect(await selectedDisaggregations()).toEqual("Age, Sex");
        expect(selectedThreshold()).toEqual("+/- 1%");
    });
});

/* The id of each disaggregation is its name in lower case */
function renderPractitionersStep(options: {
    lastRun: { disaggregationIds: string[]; threshold: string } | undefined;
    disaggregations: string[];
}) {
    const runParameters: SectionRunParameters | undefined = options.lastRun && {
        type: "DOUBLE_COUNTS_AND_MISSING_GP",
        ...options.lastRun,
    };
    const section = QualityAnalysisSection.create({ ...aStep("practitioners"), runParameters });

    getReactComponent(
        <MetadataItemContext.Provider
            value={{ metadataItem: createMetadata(), setMetadataItem: vi.fn() }}
        >
            <GeneralPractitionersStep
                analysis={createReport({ sections: [section] })}
                section={section}
                title="General Practitioners"
                updateAnalysis={vi.fn()}
                qualityFilters={{ algorithm: "Z_SCORE", threshold: "3" }}
                updateQualityFilters={vi.fn()}
                disaggregations={undefined}
            />
        </MetadataItemContext.Provider>,
        getTestContext({ moduleRepository: aDataSetDisaggregatedBy(options.disaggregations) })
    );
}

/* The step lists the disaggregations named in the data elements of the dataset */
function aDataSetDisaggregatedBy(names: string[]): ModuleRepository {
    const dataElements = names.map((name, index) => ({
        id: name,
        code: name,
        name: `${index + 1} - Practitioners - ${name}`,
        originalName: name,
        isNumber: true,
        disaggregation: { id: name.toLowerCase(), name: name, options: [] },
    }));

    const repository = mock<ModuleRepository>();
    when(repository.getByIds(anything())).thenReturn(
        Future.success([{ ...aModule("childHealth"), dataElements }])
    );
    return instance(repository);
}

/* The disaggregations are loaded after the first render */
async function selectedDisaggregations() {
    await waitFor(() => expect(selector("Disaggregations").textContent).not.toMatch(/^\u200B?$/));
    return selector("Disaggregations").textContent;
}

function selectedThreshold() {
    return selector("Double Counts Threshold").textContent;
}
