import { anything, instance, mock, when } from "ts-mockito";
import { describe, expect, it } from "vitest";

import { createMetadata } from "$/data/repositories/__tests__/metadataFixtures";
import { Future } from "$/domain/entities/generic/Future";
import { aModule, aStep, createReport } from "$/domain/entities/__tests__/qualityAnalysisFixtures";
import { DataValueRepository } from "$/domain/repositories/DataValueRepository";
import { IssueRepository } from "$/domain/repositories/IssueRepository";
import { ModuleRepository } from "$/domain/repositories/ModuleRepository";
import { ValidateMidwiferyAndPersonnelUseCase } from "$/domain/usecases/ValidateMidwiferyAndPersonnelUseCase";
import { InMemoryQualityAnalysisRepository } from "$/domain/repositories/__tests__/InMemoryQualityAnalysisRepository";
import { mockIssueRepositoryWithoutIssues } from "$/domain/repositories/__tests__/issueRepositoryDoubles";

let analysisRepository: InMemoryQualityAnalysisRepository;
let moduleRepository: ModuleRepository;
let dataValueRepository: DataValueRepository;
let issueRepository: IssueRepository;

describe("ValidateMidwiferyAndPersonnelUseCase", () => {
    it("records the disaggregations of a successful run in its step", async () => {
        givenAReportWithoutExcessOfMidwives();

        await runNursing({ disaggregations: ["sex", "age"] });

        expect(savedNursingStep()?.runParameters).toEqual({
            type: "MISSING_NURSES",
            disaggregationIds: ["sex", "age"],
        });
    });

    it("records nothing when the run fails", async () => {
        givenAReportWhoseValuesCannotBeRead("Server error");

        await expect(runNursing({ disaggregations: ["sex"] })).rejects.toThrow("Server error");

        expect(analysisRepository.savedReports()).toEqual([]);
    });
});

/* Every test starts from new doubles */
function givenAReportWithoutExcessOfMidwives() {
    const report = createReport({
        countriesAnalysis: ["spain"],
        sections: [aStep("nursing")],
    });

    analysisRepository = new InMemoryQualityAnalysisRepository([report]);

    moduleRepository = mock<ModuleRepository>();
    when(moduleRepository.getByIds(anything())).thenReturn(
        Future.success([aModule("childHealth")])
    );

    dataValueRepository = mock<DataValueRepository>();
    when(dataValueRepository.get(anything())).thenReturn(Future.success([]));

    issueRepository = mockIssueRepositoryWithoutIssues();
}

function givenAReportWhoseValuesCannotBeRead(message: string) {
    givenAReportWithoutExcessOfMidwives();
    when(dataValueRepository.get(anything())).thenReturn(Future.error(new Error(message)));
}

async function runNursing(options: { disaggregations: string[] }) {
    const useCase = new ValidateMidwiferyAndPersonnelUseCase(
        analysisRepository,
        instance(issueRepository),
        instance(dataValueRepository),
        instance(moduleRepository)
    );

    await useCase
        .execute({
            analysisId: "report1",
            disaggregationsIds: options.disaggregations,
            sectionId: "nursing",
            metadata: createMetadata(),
            sectionDisaggregations: [],
        })
        .toPromise();
}

function savedNursingStep() {
    return analysisRepository.firstSavedReport().sections.find(step => step.id === "nursing");
}
