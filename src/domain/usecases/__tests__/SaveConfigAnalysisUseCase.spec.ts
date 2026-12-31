import { describe, expect, it } from "vitest";

import { createMetadata } from "$/data/repositories/__tests__/metadataFixtures";
import { QualityAnalysis } from "$/domain/entities/QualityAnalysis";
import {
    anExecutedStep,
    createReport,
    anOutliersStepRunWith,
} from "$/domain/entities/__tests__/qualityAnalysisFixtures";
import { SaveConfigAnalysisUseCase } from "$/domain/usecases/SaveConfigAnalysisUseCase";
import { InMemoryQualityAnalysisRepository } from "$/domain/repositories/__tests__/InMemoryQualityAnalysisRepository";

describe("SaveConfigAnalysisUseCase", () => {
    it("keeps the saved dataset sections once a step has run", async () => {
        const stored = createReport({
            sections: [anExecutedStep()],
            dataSetSections: ["immunization"],
        });
        const { useCase, repository } = givenASavedReport(stored);

        await whenSaving(useCase, createReport({ dataSetSections: ["nutrition"] }));

        expect(savedReport(repository).dataSetSections).toEqual(["immunization"]);
    });

    it("keeps the step parameters of a copied report when its configuration is saved", async () => {
        const copy = createReport({
            sections: [
                anOutliersStepRunWith(
                    { type: "OUTLIERS", algorithm: "MOD_Z_SCORE", threshold: "2" },
                    "pending"
                ),
            ],
        });
        const { useCase, repository } = givenASavedReport(copy);

        await whenSaving(useCase, createReport({ ...copy, countriesAnalysis: ["spain"] }));

        expect(savedReport(repository).sections[0]?.runParameters).toEqual({
            type: "OUTLIERS",
            algorithm: "MOD_Z_SCORE",
            threshold: "2",
        });
    });
});

function givenASavedReport(report: QualityAnalysis) {
    const repository = new InMemoryQualityAnalysisRepository([report]);
    const useCase = new SaveConfigAnalysisUseCase(repository);

    return { useCase, repository };
}

function whenSaving(useCase: SaveConfigAnalysisUseCase, qualityAnalysis: QualityAnalysis) {
    return useCase.execute({ qualityAnalysis, metadata: createMetadata() }).toPromise();
}

function savedReport(repository: InMemoryQualityAnalysisRepository): QualityAnalysis {
    return repository.firstSavedReport();
}
