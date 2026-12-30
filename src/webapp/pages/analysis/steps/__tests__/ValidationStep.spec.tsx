import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { createMetadata } from "$/data/repositories/__tests__/metadataFixtures";
import { QualityAnalysisSection } from "$/domain/entities/QualityAnalysisSection";
import { aStep, createReport } from "$/domain/entities/__tests__/qualityAnalysisFixtures";
import { getReactComponent } from "$/utils/tests";
import { MetadataItemContext } from "$/webapp/contexts/metadata-item-context";
import { selector } from "$/webapp/pages/analysis/__tests__/analysisTestHelpers";
import { ValidationStep } from "$/webapp/pages/analysis/steps/5-validation/ValidationStep";

describe("ValidationStep", () => {
    it("preselects the rule group of the last run", async () => {
        renderValidationStep({ lastRunWith: "immunization", ruleGroups: ["anc", "immunization"] });

        expect(selectedRuleGroup()).toEqual("immunization");
    });

    it("selects no rule group if the one of the last run no longer exists", async () => {
        renderValidationStep({ lastRunWith: "deleted", ruleGroups: ["anc", "immunization"] });

        await run();

        expect(await message("Validation Rule Group is required")).toBeDefined();
        expect(selectedRuleGroup()).toEqual("");
    });
});

/* Each rule group is named after its id */
function renderValidationStep(options: { lastRunWith: string; ruleGroups: string[] }) {
    const section = QualityAnalysisSection.create({
        ...aStep("validation"),
        runParameters: { type: "VALIDATION", validationRuleGroupId: options.lastRunWith },
    });

    getReactComponent(
        <MetadataItemContext.Provider
            value={{ metadataItem: createMetadata(), setMetadataItem: vi.fn() }}
        >
            <ValidationStep
                analysis={createReport({ sections: [section] })}
                section={section}
                title="Validation"
                updateAnalysis={vi.fn()}
                qualityFilters={{ algorithm: "Z_SCORE", threshold: "3" }}
                updateQualityFilters={vi.fn()}
                disaggregations={undefined}
            />
        </MetadataItemContext.Provider>,
        {
            validationRuleGroups: options.ruleGroups.map(id => ({
                id,
                name: id,
                description: undefined,
            })),
        }
    );
}

function message(text: string) {
    return screen.findByText(text);
}

async function run() {
    await userEvent.setup().click(screen.getByRole("button", { name: "Run" }));
}

/* An empty Material-UI select renders a zero-width space */
function selectedRuleGroup() {
    return selector("Validation Rule Group").textContent?.replace("\u200B", "");
}
