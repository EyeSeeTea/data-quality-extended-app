import { anything, capture, instance, mock, verify, when } from "ts-mockito";
import { describe, expect, it } from "vitest";

import { createMetadata } from "$/data/repositories/__tests__/metadataFixtures";
import { Future } from "$/domain/entities/generic/Future";
import { aModule, aStep, createReport } from "$/domain/entities/__tests__/qualityAnalysisFixtures";
import { DataValueRepository } from "$/domain/repositories/DataValueRepository";
import { IssueRepository } from "$/domain/repositories/IssueRepository";
import { ModuleRepository } from "$/domain/repositories/ModuleRepository";
import { QualityAnalysisRepository } from "$/domain/repositories/QualityAnalysisRepository";
import { RunPractitionersValidationUseCase } from "$/domain/usecases/RunPractitionersValidationUseCase";

let analysisRepository: QualityAnalysisRepository;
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

        verify(analysisRepository.save(anything(), anything())).never();
    });
});

/* Every test starts from new doubles */
function givenAReportWithoutDoubleCounts() {
    const report = createReport({
        module: { ...aModule("nhwa"), name: "NHWA Module 1" },
        countriesAnalysis: ["spain"],
        sections: [aStep("practitioners")],
    });

    analysisRepository = mock<QualityAnalysisRepository>();
    when(analysisRepository.getById(anything(), anything())).thenReturn(Future.success(report));
    when(analysisRepository.save(anything(), anything())).thenReturn(Future.success(undefined));

    moduleRepository = mock<ModuleRepository>();
    when(moduleRepository.getByIds(anything())).thenReturn(Future.success([aModule("nhwa")]));

    dataValueRepository = mock<DataValueRepository>();
    when(dataValueRepository.get(anything())).thenReturn(Future.success([]));

    issueRepository = mock<IssueRepository>();
    when(issueRepository.get(anything())).thenReturn(
        Future.success({ rows: [], pagination: { page: 1, pageSize: 10, pageCount: 1, total: 0 } })
    );
}

function givenAReportWhoseValuesCannotBeRead(message: string) {
    givenAReportWithoutDoubleCounts();
    when(dataValueRepository.get(anything())).thenReturn(Future.error(new Error(message)));
}

async function runPractitioners(options: { disaggregations: string[]; threshold: number }) {
    const useCase = new RunPractitionersValidationUseCase(
        instance(analysisRepository),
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
    const [reports] = capture(analysisRepository.save).last();
    return reports[0]?.sections.find(step => step.id === "practitioners");
}
