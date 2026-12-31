import { describe, expect, it } from "vitest";

import {
    QualityAnalysisSection,
    SectionRunParameters,
} from "$/domain/entities/QualityAnalysisSection";
import { aStep } from "$/domain/entities/__tests__/qualityAnalysisFixtures";
import { selector } from "$/webapp/pages/analysis/__tests__/analysisTestHelpers";
import { NursingMidwiferyStep } from "$/webapp/pages/analysis/steps/4-nursingMidwifery/NursingMidwiferyStep";
import { renderPageStep } from "$/webapp/pages/analysis/steps/__tests__/renderPageStep";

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

    renderPageStep(NursingMidwiferyStep, {
        section,
        title: "Nursing and Midwifery",
        disaggregations: options.disaggregations.map(id => ({
            id,
            disaggregationId: id,
            name: id,
            type: "key_occupations",
            combinations: [],
            nursingMidwifery: undefined,
        })),
    });
}

function selectedDisaggregations() {
    return selector("CatCombos").textContent;
}
