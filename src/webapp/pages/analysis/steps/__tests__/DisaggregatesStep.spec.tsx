import { describe, expect, it, vi } from "vitest";

import { createMetadata } from "$/data/repositories/__tests__/metadataFixtures";
import { QualityAnalysisSection } from "$/domain/entities/QualityAnalysisSection";
import { aStep, createReport } from "$/domain/entities/__tests__/qualityAnalysisFixtures";
import { getReactComponent } from "$/utils/tests";
import { MetadataItemContext } from "$/webapp/contexts/metadata-item-context";
import { selector } from "$/webapp/pages/analysis/__tests__/analysisTestHelpers";
import { DisaggregatesStep } from "$/webapp/pages/analysis/steps/2-disaggregates/DisaggregatesStep";

describe("DisaggregatesStep", () => {
    it("preselects the disaggregations of the last run", () => {
        renderDisaggregatesStep({ lastRunWith: ["sex"], disaggregations: ["age", "sex"] });

        expect(selectedDisaggregations()).toEqual("sex");
    });

    it("preselects every disaggregation if none of the last run remain", () => {
        renderDisaggregatesStep({ lastRunWith: ["deleted"], disaggregations: ["age", "sex"] });

        expect(selectedDisaggregations()).toEqual("age, sex");
    });

    it("preselects every disaggregation without a previous run", () => {
        renderDisaggregatesStep({ lastRunWith: undefined, disaggregations: ["age", "sex"] });

        expect(selectedDisaggregations()).toEqual("age, sex");
    });
});

/* Each disaggregation is named after its id */
function renderDisaggregatesStep(options: {
    lastRunWith: string[] | undefined;
    disaggregations: string[];
}) {
    const section = QualityAnalysisSection.create({
        ...aStep("disaggregates"),
        runParameters: options.lastRunWith
            ? { type: "DISAGGREGATES", disaggregationIds: options.lastRunWith }
            : undefined,
    });

    getReactComponent(
        <MetadataItemContext.Provider
            value={{ metadataItem: createMetadata(), setMetadataItem: vi.fn() }}
        >
            <DisaggregatesStep
                analysis={createReport({ sections: [section] })}
                section={section}
                title="Disaggregates"
                updateAnalysis={vi.fn()}
                qualityFilters={{ algorithm: "Z_SCORE", threshold: "3" }}
                updateQualityFilters={vi.fn()}
                disaggregations={options.disaggregations.map(id => ({
                    id,
                    disaggregationId: id,
                    name: id,
                    type: "combos",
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
