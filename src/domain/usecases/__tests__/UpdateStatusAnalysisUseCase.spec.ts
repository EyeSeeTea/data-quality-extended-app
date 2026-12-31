import { describe, expect, it } from "vitest";

import { createMetadata } from "$/data/repositories/__tests__/metadataFixtures";
import { QualityAnalysis } from "$/domain/entities/QualityAnalysis";
import { SectionRunParameters } from "$/domain/entities/QualityAnalysisSection";
import {
    createReport,
    anOutliersStepRunWith,
} from "$/domain/entities/__tests__/qualityAnalysisFixtures";
import { UpdateStatusAnalysisUseCase } from "$/domain/usecases/UpdateStatusAnalysisUseCase";
import { InMemoryQualityAnalysisRepository } from "$/domain/repositories/__tests__/InMemoryQualityAnalysisRepository";

let repository: InMemoryQualityAnalysisRepository;

describe("UpdateStatusAnalysisUseCase", () => {
    it("keeps the parameters of each step when the status changes", async () => {
        givenAReportWithOutliersRunWith({
            type: "OUTLIERS",
            algorithm: "MOD_Z_SCORE",
            threshold: "2",
        });

        await changeStatusTo("Completed");

        expect(savedReport().status).toEqual("Completed");
        expect(savedReport().sections[0]?.runParameters).toEqual({
            type: "OUTLIERS",
            algorithm: "MOD_Z_SCORE",
            threshold: "2",
        });
    });
});

/* Every test starts from new doubles */
function givenAReportWithOutliersRunWith(runParameters: SectionRunParameters) {
    const report = createReport({
        sections: [anOutliersStepRunWith(runParameters)],
    });

    repository = new InMemoryQualityAnalysisRepository([report]);
}

async function changeStatusTo(status: "Completed" | "In Progress") {
    const useCase = new UpdateStatusAnalysisUseCase(repository);
    await useCase.execute(["report1"], status, createMetadata()).toPromise();
}

function savedReport(): QualityAnalysis {
    return repository.firstSavedReport();
}
