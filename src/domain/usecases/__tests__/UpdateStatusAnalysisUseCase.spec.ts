import { anything, capture, instance, mock, when } from "ts-mockito";
import { describe, expect, it } from "vitest";

import { createMetadata } from "$/data/repositories/__tests__/metadataFixtures";
import { Future } from "$/domain/entities/generic/Future";
import { QualityAnalysis } from "$/domain/entities/QualityAnalysis";
import { SectionRunParameters } from "$/domain/entities/QualityAnalysisSection";
import {
    createReport,
    anOutliersStepRunWith,
} from "$/domain/entities/__tests__/qualityAnalysisFixtures";
import { QualityAnalysisRepository } from "$/domain/repositories/QualityAnalysisRepository";
import { UpdateStatusAnalysisUseCase } from "$/domain/usecases/UpdateStatusAnalysisUseCase";

let repository: QualityAnalysisRepository;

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

    repository = mock<QualityAnalysisRepository>();
    when(repository.get(anything())).thenReturn(
        Future.success({
            rows: [report],
            pagination: { page: 1, pageSize: 1, pageCount: 1, total: 1 },
        })
    );
    when(repository.save(anything(), anything())).thenReturn(Future.success(undefined));
}

async function changeStatusTo(status: "Completed" | "In Progress") {
    const useCase = new UpdateStatusAnalysisUseCase(instance(repository));
    await useCase.execute(["report1"], status, createMetadata()).toPromise();
}

function savedReport(): QualityAnalysis {
    const [reports] = capture(repository.save).last();
    return reports[0] as QualityAnalysis;
}
