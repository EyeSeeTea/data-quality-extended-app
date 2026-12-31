import { describe, expect, it, vi } from "vitest";

import { createMetadata } from "$/data/repositories/__tests__/metadataFixtures";
import {
    QualityAnalysisSection,
    SectionRunParameters,
} from "$/domain/entities/QualityAnalysisSection";
import { aStep, createReport } from "$/domain/entities/__tests__/qualityAnalysisFixtures";
import { getReactComponent } from "$/utils/tests";
import { MetadataItemContext } from "$/webapp/contexts/metadata-item-context";
import { selector } from "$/webapp/pages/analysis/__tests__/analysisTestHelpers";
import { NursingMidwiferyStep } from "$/webapp/pages/analysis/steps/4-nursingMidwifery/NursingMidwiferyStep";

describe("NursingMidwiferyStep", () => {
    it("preselects the disaggregations of the last run", () => {
        renderNursingStep({ lastRunWith: ["sex"], disaggregations: ["age", "sex"] });

        expect(selectedDisaggregations()).toEqual("sex");
    });

    it("preselects every disaggregation if none of the last run remain", () => {
        renderNursingStep({ lastRunWith: ["deleted"], disaggregations: ["age", "sex"] });

        expect(selectedDisaggregations()).toEqual("age, sex");
    });

    it("preselects every disaggregation without a previous run", () => {
        renderNursingStep({ lastRunWith: undefined, disaggregations: ["age", "sex"] });

        expect(selectedDisaggregations()).toEqual("age, sex");
    });
});

/* Each disaggregation is named after its id */
function renderNursingStep(options: {
    lastRunWith: string[] | undefined;
    disaggregations: string[];
}) {
    const runParameters: SectionRunParameters | undefined = options.lastRunWith && {
        type: "MISSING_NURSES",
        disaggregationIds: options.lastRunWith,
    };
    const section = QualityAnalysisSection.create({ ...aStep("nursing"), runParameters });

    getReactComponent(
        <MetadataItemContext.Provider
            value={{ metadataItem: createMetadata(), setMetadataItem: vi.fn() }}
        >
            <NursingMidwiferyStep
                analysis={createReport({ sections: [section] })}
                section={section}
                title="Nursing and Midwifery"
                updateAnalysis={vi.fn()}
                qualityFilters={{ algorithm: "Z_SCORE", threshold: "3" }}
                updateQualityFilters={vi.fn()}
                disaggregations={options.disaggregations.map(id => ({
                    id,
                    disaggregationId: id,
                    name: id,
                    type: "key_occupations",
                    combinations: [],
                    nursingMidwifery: undefined,
                }))}
            />
        </MetadataItemContext.Provider>
    );
}

function selectedDisaggregations() {
    return selector("CatCombos").textContent;
}
