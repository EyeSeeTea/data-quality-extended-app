import { describe, expect, it } from "vitest";

import { QualityAnalysisSection } from "$/domain/entities/QualityAnalysisSection";
import { aStep } from "$/domain/entities/__tests__/qualityAnalysisFixtures";
import { selector } from "$/webapp/pages/analysis/__tests__/analysisTestHelpers";
import { DisaggregatesStep } from "$/webapp/pages/analysis/steps/2-disaggregates/DisaggregatesStep";
import { renderPageStep } from "$/webapp/pages/analysis/steps/__tests__/renderPageStep";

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

    renderPageStep(DisaggregatesStep, {
        section,
        title: "Disaggregates",
        disaggregations: options.disaggregations.map(id => ({
            id,
            disaggregationId: id,
            name: id,
            type: "combos",
            combinations: [],
            nursingMidwifery: undefined,
        })),
    });
}

function selectedDisaggregations() {
    return selector("CatCombos").textContent;
}
