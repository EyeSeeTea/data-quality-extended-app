import { anything, capture, instance, mock, verify, when } from "ts-mockito";
import { describe, expect, it } from "vitest";

import { createMetadata } from "$/data/repositories/__tests__/metadataFixtures";
import { Future } from "$/domain/entities/generic/Future";
import { aModule, aStep, createReport } from "$/domain/entities/__tests__/qualityAnalysisFixtures";
import { DataValueRepository } from "$/domain/repositories/DataValueRepository";
import { IssueRepository } from "$/domain/repositories/IssueRepository";
import { ModuleRepository } from "$/domain/repositories/ModuleRepository";
import { QualityAnalysisRepository } from "$/domain/repositories/QualityAnalysisRepository";
import { ValidateMidwiferyAndPersonnelUseCase } from "$/domain/usecases/ValidateMidwiferyAndPersonnelUseCase";

let analysisRepository: QualityAnalysisRepository;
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

        verify(analysisRepository.save(anything(), anything())).never();
    });
});

/* Every test starts from new doubles */
function givenAReportWithoutExcessOfMidwives() {
    const report = createReport({
        countriesAnalysis: ["spain"],
        sections: [aStep("nursing")],
    });

    analysisRepository = mock<QualityAnalysisRepository>();
    when(analysisRepository.getById(anything(), anything())).thenReturn(Future.success(report));
    when(analysisRepository.save(anything(), anything())).thenReturn(Future.success(undefined));

    moduleRepository = mock<ModuleRepository>();
    when(moduleRepository.getByIds(anything())).thenReturn(
        Future.success([aModule("childHealth")])
    );

    dataValueRepository = mock<DataValueRepository>();
    when(dataValueRepository.get(anything())).thenReturn(Future.success([]));

    issueRepository = mock<IssueRepository>();
    when(issueRepository.get(anything())).thenReturn(
        Future.success({ rows: [], pagination: { page: 1, pageSize: 10, pageCount: 1, total: 0 } })
    );
}

function givenAReportWhoseValuesCannotBeRead(message: string) {
    givenAReportWithoutExcessOfMidwives();
    when(dataValueRepository.get(anything())).thenReturn(Future.error(new Error(message)));
}

async function runNursing(options: { disaggregations: string[] }) {
    const useCase = new ValidateMidwiferyAndPersonnelUseCase(
        instance(analysisRepository),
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
    const [reports] = capture(analysisRepository.save).last();
    return reports[0]?.sections.find(step => step.id === "nursing");
}
