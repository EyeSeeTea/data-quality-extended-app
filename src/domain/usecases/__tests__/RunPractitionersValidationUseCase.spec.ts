import { anything, instance, mock, when } from "ts-mockito";
import { describe, expect, it } from "vitest";

import { createMetadata } from "$/data/repositories/__tests__/metadataFixtures";
import { Future } from "$/domain/entities/generic/Future";
import { aModule, aStep, createReport } from "$/domain/entities/__tests__/qualityAnalysisFixtures";
import { DataValueRepository } from "$/domain/repositories/DataValueRepository";
import { IssueRepository } from "$/domain/repositories/IssueRepository";
import { ModuleRepository } from "$/domain/repositories/ModuleRepository";
import { RunPractitionersValidationUseCase } from "$/domain/usecases/RunPractitionersValidationUseCase";
import { InMemoryQualityAnalysisRepository } from "$/domain/repositories/__tests__/InMemoryQualityAnalysisRepository";
import { mockIssueRepositoryWithoutIssues } from "$/domain/repositories/__tests__/issueRepositoryDoubles";

let analysisRepository: InMemoryQualityAnalysisRepository;
let moduleRepository: ModuleRepository;
let dataValueRepository: DataValueRepository;
let issueRepository: IssueRepository;

describe("RunPractitionersValidationUseCase", () => {
    it("records the disaggregations and threshold of a successful run in its step", async () => {
        givenAReportWithoutDoubleCounts();

        await runPractitioners({ disaggregations: ["sex", "age"], threshold: 3 });

        expect(savedPractitionersStep()?.runParameters).toEqual({
            type: "DOUBLE_COUNTS_AND_MISSING_GP",
            disaggregationIds: ["sex", "age"],
            threshold: "3",
        });
    });

    it("records nothing when the run fails", async () => {
        givenAReportWhoseValuesCannotBeRead("Server error");

        await expect(runPractitioners({ disaggregations: ["sex"], threshold: 3 })).rejects.toThrow(
            "Server error"
        );

        expect(analysisRepository.savedReports()).toEqual([]);
    });
});

/* Every test starts from new doubles */
function givenAReportWithoutDoubleCounts() {
    const report = createReport({
        module: { ...aModule("nhwa"), name: "NHWA Module 1" },
        countriesAnalysis: ["spain"],
        sections: [aStep("practitioners")],
    });

    analysisRepository = new InMemoryQualityAnalysisRepository([report]);

    moduleRepository = mock<ModuleRepository>();
    when(moduleRepository.getByIds(anything())).thenReturn(Future.success([aModule("nhwa")]));

    dataValueRepository = mock<DataValueRepository>();
    when(dataValueRepository.get(anything())).thenReturn(Future.success([]));

    issueRepository = mockIssueRepositoryWithoutIssues();
}

function givenAReportWhoseValuesCannotBeRead(message: string) {
    givenAReportWithoutDoubleCounts();
    when(dataValueRepository.get(anything())).thenReturn(Future.error(new Error(message)));
}

async function runPractitioners(options: { disaggregations: string[]; threshold: number }) {
    const useCase = new RunPractitionersValidationUseCase(
        analysisRepository,
        instance(moduleRepository),
        instance(dataValueRepository),
        instance(issueRepository)
    );

    await useCase
        .execute({
            analysisId: "report1",
            dissagregationsIds: options.disaggregations,
            threshold: options.threshold,
            sectionId: "practitioners",
            metadata: createMetadata(),
        })
        .toPromise();
}

function savedPractitionersStep() {
    return analysisRepository.firstSavedReport().sections.find(step => step.id === "practitioners");
}
