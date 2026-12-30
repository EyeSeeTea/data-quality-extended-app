import { anything, capture, instance, mock, when } from "ts-mockito";
import { describe, expect, it } from "vitest";

import { createMetadata } from "$/data/repositories/__tests__/metadataFixtures";
import { Future } from "$/domain/entities/generic/Future";
import { QualityAnalysis } from "$/domain/entities/QualityAnalysis";
import {
    anExecutedStep,
    createReport,
    anOutliersStepRunWith,
} from "$/domain/entities/__tests__/qualityAnalysisFixtures";
import { QualityAnalysisRepository } from "$/domain/repositories/QualityAnalysisRepository";
import { SaveConfigAnalysisUseCase } from "$/domain/usecases/SaveConfigAnalysisUseCase";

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
    const repository = mock<QualityAnalysisRepository>();
    when(repository.getById(anything(), anything())).thenReturn(Future.success(report));
    when(repository.save(anything(), anything())).thenReturn(Future.success(undefined));
    const useCase = new SaveConfigAnalysisUseCase(instance(repository));

    return { useCase, repository };
}

function whenSaving(useCase: SaveConfigAnalysisUseCase, qualityAnalysis: QualityAnalysis) {
    return useCase.execute({ qualityAnalysis, metadata: createMetadata() }).toPromise();
}

function savedReport(repository: QualityAnalysisRepository): QualityAnalysis {
    const [reports] = capture(repository.save).last();
    return reports[0] as QualityAnalysis;
}
